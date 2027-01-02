// Ամբողջ գրադարանի որոնումը հեռախոսում. վերնագրերի ցուցակին (local-search.ts) ավելանում են տեքստերը
// (/api/search-texts, մեկ անգամ ամեն տարբերակի համար), և շարժիչը (library-find.ts) նայում է բոլորը միասին։
import type { SearchMaterial } from "../data/search-materials";
import { OWN_TITLES } from "../../shared/own-titles";
import { resolveContentCategoryId, type BridgeSearchHit } from "../../shared/telegram-bridge-contract";
import { buildLibraryFind, findInLibrary, type LibraryFind, type LibraryHit } from "./library-find";
import { fetchKept, loadSearchIndex, searchTitles, toMaterial, type Loaded, type SearchIndex, type SearchIndexItem } from "./local-search";
import { yerevanDay } from "./liturgy";
import { contentVersionNow } from "./search-state";

/** [նյութի id, ամբողջ տեքստը] */
export type SearchTexts = { version: string; texts: Array<[string, string]> };
export type Library = { version: string; loaded: Loaded; find: LibraryFind; items: Map<string, SearchIndexItem>; texts: Map<string, string> };

let ready: Library | null = null;
let loading: { version: string; promise: Promise<Library | null> } | null = null;

// Օրվա ընթերցումները շատ են և նույն բառերն են կրկնում. մյուս նյութերից մի քիչ հետ են։
const DAILY_BOOST = 0.6;
const MAX_RESULTS = 100;

export function buildLibrary(loaded: Loaded, texts: SearchTexts["texts"], today = yerevanDay()): Library {
  const bodies = new Map(texts);
  const { categories, items } = loaded.index;
  const find = buildLibraryFind(items.map(([id, , title, categoryId, number, date]) => {
    const section = categories[categoryId]?.[0] ?? "";
    const kind = resolveContentCategoryId(categoryId, section);
    const names = kind === "category_psalms" && number ? [`Սաղմոս ${number}`] : kind === "category_daily_readings" && date?.slice(0, 10) === today ? ["Այսօրվա ընթերցում"] : OWN_TITLES[id]?.names ?? [];
    return { id, title, names, section, body: bodies.get(id) ?? "", boost: kind === "category_daily_readings" ? DAILY_BOOST : 1 };
  }));
  return { version: loaded.version, loaded, find, items: new Map(items.map((item) => [item[0], item])), texts: bodies };
}

/** Պատրաստի գրադարանը՝ հիշողությունից, հեռախոսի պահոցից կամ ցանցից. null՝ չհաջողվեց։ */
export function loadLibrary(version = contentVersionNow()): Promise<Library | null> {
  if (!version) return Promise.resolve(null);
  if (ready?.version === version) return Promise.resolve(ready);
  if (loading?.version === version) return loading.promise;
  const promise = Promise.all([loadSearchIndex(version), fetchKept<SearchTexts>(`/api/search-texts?v=${encodeURIComponent(version)}`)])
    .then(([loaded, data]) => (loaded && data?.texts ? (ready = buildLibrary(loaded, data.texts)) : null))
    .catch(() => null)
    .finally(() => { if (loading?.promise === promise) loading = null; });
  loading = { version, promise };
  return promise;
}

const SNIPPET_BEFORE = 60, SNIPPET_AFTER = 180;

function snippet(text: string, hit: LibraryHit): BridgeSearchHit | undefined {
  if (!hit.mark) return undefined;
  const [start, end] = [hit.mark[0], Math.min(hit.mark[1], hit.mark[0] + 160)];
  let from = Math.max(0, start - SNIPPET_BEFORE);
  if (from) from = text.indexOf(" ", from) + 1 || from;
  if (from > start) from = start;
  const piece = text.slice(from, end + SNIPPET_AFTER).replace(/\s/gu, " ");
  return { source: "content", blockId: null, start: Math.min(start, 8_000), length: end - start, snippet: piece, snippetStart: from, snippetMatchStart: start - from, snippetMatchLength: end - start };
}

const CATEGORY = { title: "exact-primary", exact: "exact-token", part: "content", near: "fuzzy" } as const;

function result(index: SearchIndex, library: Library, hit: LibraryHit, latin: boolean): SearchMaterial {
  const item = library.items.get(hit.id)!;
  const text = library.texts.get(hit.id) ?? "";
  // Լատինատառով գտնվածը «ճշգրիտ» չի համարվում, որ հարցումը բացվի հայերենով (search-help.ts)
  const category = latin ? "transliteration" : CATEGORY[hit.kind];
  const material = toMaterial(index, item, category);
  return {
    ...material,
    matchReasons: category === "fuzzy" || category === "transliteration" ? ["telegram", category] : ["telegram"],
    searchHit: snippet(text, hit),
    score: hit.score,
    titleMarks: hit.titleMarks,
    found: { path: item[1], words: hit.mark ? text.slice(...hit.mark) : "", named: hit.kind === "title" },
  };
}

export type LibraryFilter = { categoryId?: string; from?: string; to?: string };

/** Գտնված նյութերը՝ լավագույնը առաջ. միայն թիվը («50») սաղմոսի կամ գրառման համար է։ */
export function searchLibrary(library: Library, query: string, { categoryId = "", from = "", to = "" }: LibraryFilter = {}): SearchMaterial[] {
  const inDates = (item: SearchIndexItem) => { const day = (item[5] ?? "").slice(0, 10); return (!from || day >= from) && (!to || day <= to); };
  if (/^\s*\d+\s*$/u.test(query)) return searchTitles(library.loaded, query, categoryId).filter((item) => inDates(library.items.get(item.id)!));
  const hits = findInLibrary(library.find, query, (id) => { const item = library.items.get(id)!; return (!categoryId || item[3] === categoryId) && inDates(item); });
  const latin = !/\p{Script=Armenian}/u.test(query);
  const found = hits.map((hit) => result(library.loaded.index, library, hit, latin));
  // «Սաղմոս», «սաղմոսներ»՝ բոլոր սաղմոսները իրենց համարներով
  if (/^\s*սաղմոս\p{L}*\s*$/iu.test(query)) {
    found.sort((left, right) => (left.numberValue ?? 999) - (right.numberValue ?? 999));
    for (const item of found) if (item.numberValue) item.score = 1;
  }
  return found.slice(0, MAX_RESULTS);
}

// Ինչ է անում այս ֆայլը. գրադարանի որոնումը հեռախոսում՝ տվյալների բեռնումը (loadLibrary) և արդյունքների քարտերը (searchLibrary)։
// Կանչում են search-phone.ts-ը (/search էջը) և search-suggestions.tsx-ը (նախապես բեռնելու համար)։
