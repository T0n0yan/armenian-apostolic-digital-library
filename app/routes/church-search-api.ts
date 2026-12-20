import { env } from "cloudflare:workers";

import type { Route } from "./+types/church-search-api";
import { churchIndex } from "../data/church-index.server";
import { buildFindIndex, type FindIndex } from "../utils/church-find-core";
import { findInChurch } from "../utils/church-find";
import type { EtiquetteHit } from "../utils/etiquette-search";
import { yerevanDay } from "../utils/liturgy";

// Ինդեքսը՝ մեկ րոպե հիշողության մեջ (նույն շարժիչը, ինչ բրաուզերում)
let cached: { at: number; day: string; index: FindIndex } | null = null;

/** «Կարգեր և վարքեր»-ի որոնում կայքի ընդհանուր որոնման էջի համար (/search)։ ?q=…&limit=6 */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit")) || 20));
  if (!query) return Response.json({ hits: [] });
  const day = yerevanDay();
  if (!cached || cached.day !== day || Date.now() - cached.at > 60_000) {
    const { docs, feasts } = await churchIndex(env.DB, day);
    cached = { at: Date.now(), day, index: buildFindIndex(docs, feasts.filter((feast) => feast.day >= day)) };
  }
  const result = findInChurch(cached.index, query);
  const list = result.intent?.type === "situation" ? [result.intent.hit, ...result.hits] : result.hits;
  const hits: EtiquetteHit[] = list.slice(0, limit).map((hit) => ({
    href: hit.doc.href, title: hit.doc.title, topic: hit.doc.section, text: hit.snippet, rank: hit.score,
    titleMark: hit.titleMarks[0], textMark: hit.snippetMarks[0], find: hit.find,
  }));
  return Response.json({ hits }, { headers: { "cache-control": "private, max-age=60" } });
}
