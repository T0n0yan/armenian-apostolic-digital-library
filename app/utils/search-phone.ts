import { buildSearchVocabulary, type SearchVocabulary } from "../../shared/search-correction";
import type { Library } from "./library-search";
import { searchCorrection } from "./search-help";
import type { SearchMaterial } from "../data/search-materials";

// Հեռախոսի բառարանը՝ վերնագրերի ցուցակից, մեկ անգամ ամեն տարբերակի համար։
let kept: { version: string; vocabulary: SearchVocabulary } | null = null;
function vocabularyOf({ version, loaded: { index } }: Library) {
  if (kept?.version !== version) kept = { version, vocabulary: buildSearchVocabulary([...Object.values(index.categories).map(([name]) => name), ...index.items.map((item) => item[2])]) };
  return kept.vocabulary;
}

/** `armenian`՝ լատինատառ կամ ուրիշ լեզվով գրածը հայերեն («saxmos» → «սաղմոս»), `words`՝ նման բառեր առաջարկելու համար։ */
export function correctOnPhone(library: Library, query: string, materials: SearchMaterial[]) {
  const url = new URL("/search", window.location.origin);
  url.searchParams.set("q", query);
  const { redirectTo, correction } = searchCorrection(url, materials, vocabularyOf(library));
  const armenian = redirectTo ? new URL(redirectTo, url).searchParams.get("q") ?? "" : "";
  const words = [correction?.corrected, ...(correction?.similar ?? [])].filter((word): word is string => Boolean(word) && word !== query);
  return { armenian, words: [...new Set(words)].slice(0, 5) };
}

// Ինչ է անում այս ֆայլը. ուղղումներ և նման բառեր հեռախոսի որոնման համար. կանչում է components/search/use-site-find.ts-ը։
