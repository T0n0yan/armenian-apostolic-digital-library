// Կայքի ընդհանուր որոնման մեկ ցուցակը. գրադարանի, Կարգերի, սրբավայրերի և անձնական նշումների արդյունքները
// դառնում են նույն տեսակի տողեր (FindRow) և դասավորվում են ըստ ուժի։
import { resolveContentCategoryId, type ContentCategoryId } from "../../shared/telegram-bridge-contract";
import type { SearchMaterial } from "../data/search-materials";
import { formatArmenianDate } from "./armenian-date";
import { TITLE, type FindHit, type FindResult, type TextMark } from "./church-find-core";
import { materialPath } from "./material-path";
import { PLACE_KINDS, type PlaceKind } from "./places";
import { psalmNumber } from "./psalm-number";

export const CHURCH_GROUP = "Կարգեր և վարքեր";
export const PLACES_GROUP = "Սրբավայրեր";
export const NOTES_GROUP = "Իմ նշումները";

export type RowIcon =
  | { type: "section"; id: ContentCategoryId | null }
  | { type: "number"; value: number }
  | { type: "place"; icon: string | null; cover: string | null }
  | { type: "church" | "calendar" | "note" };

export type FindRow = {
  key: string; href: string;
  /** Զտիչի կոճակի անունը. նույն խմբի տողերը երևում են միասին։ */
  group: string;
  /** Վերնագրի վերևի փոքր տողը։ */
  section: string;
  title: string; titleMarks: TextMark[];
  text: string; textMarks: TextMark[];
  icon: RowIcon;
  /** Ինչ բառ վառել բացված էջում։ */
  find: string;
  /** Նյութի id-ն (գրադարանի արդյունքի համար)։ */
  id?: string;
  /** 1՝ բոլոր բառերը վերնագրում են, փոքրը՝ թույլ համընկնում։ */
  score: number;
};

export type FoundPlace = { id: string; name: string; kind: PlaceKind; region: string; icon: string | null; cover: string | null };

/** Գրադարանի նյութը՝ հեռախոսի որոնումից կամ սերվերից (այնտեղ ուժը հայտնի չէ, հերթն է ասում)։ */
export function materialRow(material: SearchMaterial, place: number, query: string): FindRow {
  const id = resolveContentCategoryId(material.categorySlug, material.categoryName);
  // Համարը երբեմն միայն ձայնագրության անվան մեջ է («Սաղմոս 47»)
  const number = id === "category_psalms" ? material.numberValue ?? psalmNumber(material) : null;
  const hit = material.searchHit;
  const note = material.matchReasons?.includes("personal-note") ? material.personalNote ?? "" : "";
  const titleMarks = material.titleMarks ?? [];
  const start = (hit?.snippetStart ? 1 : 0) + (hit?.snippetMatchStart ?? 0);
  const snippet = hit?.source === "content" && !titleMarks.length ? `${hit.snippetStart ? "…" : ""}${hit.snippet}` : "";
  return {
    key: material.id, id: material.id, href: material.found?.path ?? materialPath(material.id, material.categoryName, { title: material.title, psalm: number }),
    group: note ? NOTES_GROUP : material.categoryName || "Գրադարան",
    section: note ? "Իմ նշումից" : [number ? `Սաղմոս ${number}` : material.categoryName].filter(Boolean).join(" · "),
    title: material.title, titleMarks,
    text: note || snippet, textMarks: !note && snippet && hit?.snippetMatchLength ? [[start, start + hit.snippetMatchLength]] : [],
    icon: note ? { type: "note" } : number ? { type: "number", value: number } : { type: "section", id },
    find: material.found?.words || query,
    score: material.score === undefined ? Math.max(0.3, (note ? 0.5 : 0.8) - place * 0.01)
      // Կարճ հարցումը («մեծ պահք») տեքստի մեջ չի կարող վերնագրից առաջ լինել, երկար մեջբերումը՝ կարող է
      : titleMarks.length || material.scoreCategory === "exact-primary" || query.trim().split(/\s+/u).length > 2 ? material.score : Math.min(material.score, WHOLE_TITLE),
  };
}

function churchRow(hit: FindHit, terms: number): FindRow {
  // Ամբողջ վերնագիրը հենց հարցումն է («Մկրտություն»)՝ նույն առավելությունը, ինչ գրադարանի նյութինը
  const whole = hit.titleMarks.length > 0 && hit.titleMarks[0][0] === 0 && hit.titleMarks.at(-1)![1] === hit.doc.title.length && hit.titleMarks.length === terms;
  return {
    key: hit.doc.href, href: hit.doc.href, group: CHURCH_GROUP, section: hit.doc.section,
    title: hit.doc.title, titleMarks: hit.titleMarks,
    text: hit.titleMarks.length ? "" : hit.snippet, textMarks: hit.titleMarks.length ? [] : hit.snippetMarks,
    icon: { type: "church" }, find: hit.find ?? "", score: hit.score / (TITLE * Math.max(1, terms)) + (whole ? 1.6 : 0),
  };
}

const placeRow = (place: FoundPlace, position: number): FindRow => ({
  key: `place-${place.id}`, href: `/places/${place.id}`, group: PLACES_GROUP,
  section: [PLACE_KINDS[place.kind], place.region].filter(Boolean).join(" · "), title: place.name, titleMarks: [], text: "", textMarks: [],
  icon: { type: "place", icon: place.icon, cover: place.cover }, find: "", score: 0.9 - position * 0.05,
});

/** Ամբողջ վերնագրով գտնվածի ուժը և ամենաթույլը, որը դեռ ցույց ենք տալիս։ */
const WHOLE_TITLE = 1, WEAKEST = 0.15;

export type SiteFound = { best: FindRow | null; rows: FindRow[]; groups: string[] };

/**
 * Մեկ ցուցակ՝ ուժեղը առաջ։ `best`՝ մեծ քարտը. տոնի օրը, «Ի՞նչ անել, երբ…» իրավիճակը կամ այն արդյունքը, որը մյուսներից
 * պարզ առաջ է. երբ շատերն են հավասար («աղոթք»), մեծ քարտ չկա։
 */
export function mergeFound(query: string, found: { materials: SearchMaterial[]; church: FindResult | null; places: FoundPlace[]; notes: FindRow[] }): SiteFound {
  const { church } = found;
  const intent = church?.intent ?? null;
  const library = found.materials.map((material, place) => materialRow(material, place, query));
  const noted = new Set(found.notes.map((note) => note.key));
  const all = [
    ...library.filter((row) => !noted.has(row.key)),
    ...(intent?.type === "situation" ? [churchRow(intent.hit, church!.terms)] : []),
    ...(church?.hits ?? []).map((hit) => churchRow(hit, church!.terms)),
    ...found.places.map(placeRow),
    // Նույն նյութը և՛ տեքստով, և՛ նշումով գտնվեց՝ մեկ տող, նշումով, ուժեղի տեղում
    ...found.notes.map((note) => ({ ...note, score: Math.max(note.score, library.find((row) => row.key === note.key)?.score ?? 0) })),
  ].sort((left, right) => right.score - left.score);
  const weakest = Math.max(WEAKEST, Math.min(all[0]?.score ?? 0, 1) * 0.35);
  // Նույն հարցը կարող է լինել և՛ ուղեցույցում, և՛ ՀՏՀ-ում. ցույց ենք տալիս մեկ անգամ
  const seen = new Set<string>();
  const rows = all.filter((row) => {
    if (row.score < weakest || (row.group === CHURCH_GROUP && seen.has(row.title))) return false;
    if (row.group === CHURCH_GROUP) seen.add(row.title);
    return true;
  });
  let best: FindRow | null = null;
  if (intent?.type === "feast") {
    const { day, title } = intent.feast;
    best = { key: "feast", href: `/church/calendar#${day}`, group: CHURCH_GROUP, section: "Տոնացույց", title, titleMarks: [], text: formatArmenianDate(day) ?? "", textMarks: [], icon: { type: "calendar" }, find: "", score: 2 };
  } else if (rows[0] && rows[0].score >= 0.6 && (!rows[1] || rows[0].score >= rows[1].score * 1.08)) best = rows.shift()!;
  const groups = [...new Set([...(best && best.key !== "feast" ? [best] : []), ...rows].map((row) => row.group))];
  return { best, rows, groups };
}

// Ինչ է անում այս ֆայլը. միավորում և դասավորում է ամբողջ կայքի որոնման արդյունքները. կանչում է components/search/use-site-find.ts-ը։
