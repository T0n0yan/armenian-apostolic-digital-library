import { env } from "cloudflare:workers";

import type { Route } from "./+types/church-search-api";
import { buildSearchVocabulary, correctSearchQuery, type SearchVocabulary } from "../../shared/search-correction";
import { listGuides } from "../data/guides.server";
import { remember } from "../data/memory-cache.server";
import { listQuestions, recordMiss } from "../data/questions.server";
import { churchSearchTexts, searchEtiquette } from "../utils/etiquette-search";

// «Գուցե նկատի ունեիք…»-ի բառարանը՝ բաժնի բոլոր տեքստերից։ Կառուցվում է միայն երբ ոչինչ չգտնվեց,
// և պահվում է հիշողության մեջ, քանի դեռ ուղեցույցները չեն փոխվել (նույն օբյեկտն է cache-ից)։
let vocabulary: { source: unknown; value: SearchVocabulary } | null = null;

/** «Կարգեր և վարքեր»-ի որոնում (վարք, ուղեցույցներ, ՀՏՀ)։ ?q=…&limit=6&record=1 (record՝ ոչինչ չգտնելիս պահել բառը, անանուն) */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit")) || 20));
  if (!query) return Response.json({ hits: [] });
  const guides = await remember(env.DB, "church-guides", 60_000, () => listGuides(env.DB));
  const questions = await remember(env.DB, "church-questions", 60_000, () => listQuestions(env.DB));
  let hits = searchEtiquette(query, limit, guides, questions);
  let corrected: string | null = null;
  let similar: string[] = [];
  if (!hits.length) {
    // Տառասխալ կամ լատինատառ (mom → մոմ, qarasunq → քառասունք)՝ ամենամոտ բառերը բաժնի տեքստերից
    if (vocabulary?.source !== guides) vocabulary = { source: guides, value: buildSearchVocabulary(churchSearchTexts(guides, questions)) };
    const correction = correctSearchQuery(query, vocabulary.value);
    // Վստահ ուղղում, իսկ եթե չկա՝ ամենամոտ բառը (գլխաշր → գլխաշորով)
    const guess = correction.corrected ?? correction.similar[0];
    if (guess) {
      hits = searchEtiquette(guess, limit, guides, questions);
      if (hits.length) corrected = guess;
    }
    if (!hits.length) similar = correction.similar.filter((word) => searchEtiquette(word, 1, guides, questions).length).slice(0, 4);
  }
  if (!hits.length && url.searchParams.get("record") === "1") await recordMiss(env.DB, query, "church").catch(() => null);
  return Response.json({ hits, corrected, similar }, { headers: { "cache-control": "private, max-age=60" } });
}
