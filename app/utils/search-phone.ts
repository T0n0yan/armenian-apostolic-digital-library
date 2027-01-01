import { redirect } from "react-router";

import { normalizeTelegramSearchText } from "../../shared/telegram-search";
import { buildSearchVocabulary, type SearchVocabulary } from "../../shared/search-correction";
import { translateQuery } from "../../shared/search-foreign";
import type { SearchLoaderData } from "../routes/search";
import { loadLibrary, searchLibrary } from "./library-search";
import { readDate, searchCorrection } from "./search-help";
import { rootSearchState } from "./search-state";
import { searchValidation } from "./search-validation";

// Հեռախոսի բառարանը՝ վերնագրերի ցուցակից, մեկ անգամ ամեն տարբերակի համար։
let phoneVocabularyCache: { version: string; vocabulary: SearchVocabulary } | null = null;
function phoneVocabulary(index: { version: string; index: { categories: Record<string, [string, string]>; items: Array<[string, string, string, ...unknown[]]> } }) {
  if (phoneVocabularyCache?.version !== index.version) {
    phoneVocabularyCache = { version: index.version, vocabulary: buildSearchVocabulary([...Object.values(index.index.categories).map(([name]) => name), ...index.index.items.map((item) => item[2])]) };
  }
  return phoneVocabularyCache.vocabulary;
}

/**
 * Գրադարանը որոնվում է հեռախոսում՝ վերնագրեր և տեքստեր միասին (library-search.ts), առանց հարցման։
 * null՝ պատասխանում է սերվերը (պահվածներ, տեքստերը չբեռնվեցին կամ ոչինչ չգտնվեց)։
 */
export async function searchOnPhone(href: string): Promise<SearchLoaderData | null> {
  const url = new URL(href);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const categoryId = (url.searchParams.get("category") ?? "").slice(0, 80);
  if (url.searchParams.get("scope") === "saved") return null;
  const [from, to] = ["from", "to"].map((name) => readDate(url.searchParams.get(name)));
  if (!query || searchValidation(query, true)) return null;
  const library = await loadLibrary();
  if (!library) return null;
  const materials = searchLibrary(library, query, { categoryId, from, to });
  const { redirectTo, correction } = searchCorrection(url, materials, phoneVocabulary(library.loaded));
  if (redirectTo) throw redirect(redirectTo);
  if (materials.length === 0) return null;
  const root = rootSearchState();
  return {
    categories: root.categories as SearchLoaderData["categories"],
    filters: { query, categoryId, scope: "library", dateFrom: from, dateTo: to },
    hasCriteria: true,
    materials,
    personalMaterials: [],
    total: materials.length,
    nextCursor: null,
    savedMaterialIds: [],
    canSave: root.signedIn,
    highlightQuery: normalizeTelegramSearchText(translateQuery(query)),
    correctedQuery: "",
    askedQuery: url.searchParams.get("asked")?.slice(0, 120) ?? "",
    didYouMean: correction?.corrected ?? "",
    similarWords: correction?.similar ?? [],
    navigationCacheKey: `${url.pathname}${url.search}`,
    navigationCacheScope: "phone",
    onPhone: true,
  };
}

// Ինչ է անում այս ֆայլը. /search էջի տվյալները՝ պատրաստված հեռախոսում. կանչում է routes/search.tsx-ի clientLoader-ը։
