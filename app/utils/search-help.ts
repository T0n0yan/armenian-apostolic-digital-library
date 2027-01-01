import { correctSearchQuery, type SearchCorrection, type SearchVocabulary } from "../../shared/search-correction";
import { translateQuery } from "../../shared/search-foreign";
import type { SearchMaterial } from "../data/search-materials";

/** ՏՏՏՏ-ԱԱ-ՕՕ կամ դատարկ (զտիչի ամսաթիվը հասցեից)։ */
export function readDate(value: string | null) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

const EXACT_MATCHES = new Set(["exact-token", "exact-primary", "message-id"]);

/**
 * «Գուցե նկատի ունեիք…». լատինատառ կամ սխալ գրված որոնման համար՝ ուղղված բառը։
 * Լատինատառը կամ ոչինչ չգտած որոնումը ինքնաբերաբար բացվում է ուղղվածով (?asked=-ում՝ ինչ գրել էր
 * մարդը), մնացած դեպքերում ուղղումը միայն առաջարկվում է։ ?exact=1՝ որոնել ճիշտ գրածը։
 * Անվստահ նմանությունը երբեք չի փոխում մարդու գրածը («մկրտություն» ≠ «փորձություն»)՝ միայն «Նման բառեր»։
 */
export function searchCorrection(url: URL, materials: SearchMaterial[], vocabulary: SearchVocabulary | null): { redirectTo: string | null; correction: SearchCorrection | null } {
  const query = (url.searchParams.get("q") ?? "").trim();
  if (!vocabulary || !query || url.searchParams.has("exact") || url.searchParams.has("asked") || url.searchParams.has("cursor") || url.searchParams.get("scope") === "saved") return { redirectTo: null, correction: null };
  const goTo = (corrected: string) => {
    const next = new URL(url);
    next.searchParams.set("q", corrected);
    next.searchParams.set("asked", query);
    return `${next.pathname}${next.search}`;
  };
  // Այլ լեզվով բառը («psalm», «молитва»)՝ միշտ հայերենով։ Ռուսատառը դառնում է լատինատառ։
  const translated = translateQuery(query);
  if (translated !== query && /\p{Script=Armenian}/u.test(translated)) return { redirectTo: goTo(translated), correction: null };
  if (materials.some((item) => EXACT_MATCHES.has(item.scoreCategory ?? ""))) return { redirectTo: null, correction: null };
  const correction = correctSearchQuery(translated, vocabulary);
  if (correction.corrected && (correction.latin || materials.length === 0)) return { redirectTo: goTo(correction.corrected), correction };
  return { redirectTo: null, correction };
}

// Ինչ է անում այս ֆայլը. որոշում է՝ որոնումը բացե՞լ ուղղված բառով, թե միայն առաջարկել. կանչում են /search-ի loader-ը և search-phone.ts-ը։
