import { env } from "cloudflare:workers";

import type { Route } from "./+types/church-index-api";
import { churchIndex } from "../data/church-index.server";
import { recordMiss } from "../data/search-misses.server";
import { yerevanDay } from "../utils/liturgy";
import { rateKey, withinRateLimit, type RateLimiter } from "../utils/rate-limit";

/** «Կարգեր և վարքեր»-ի որոնման ինդեքսը (բրաուզերը որոնում է ինքը, app/utils/church-find.ts)։ */
export async function loader() {
  const data = await churchIndex(env.DB, yerevanDay());
  return Response.json(data, { headers: { "cache-control": "public, max-age=600" } });
}

/** Ոչինչ չգտած որոնում. պահվում է միայն բառը (անանուն), բազա է գնում կեսգիշերին։ Ուրիշ կայքից կամ անընդհատ ուղարկվածը չի ընդունվում։ */
export async function action({ request }: Route.ActionArgs) {
  const origin = request.headers.get("origin");
  if (request.method !== "POST" || origin !== new URL(request.url).origin) return new Response(null, { status: 403 });
  if (!(await withinRateLimit((env as { ASK_RATE_LIMIT?: RateLimiter }).ASK_RATE_LIMIT, rateKey(request, "miss")))) return new Response(null, { status: 204 });
  const form = await request.formData().catch(() => null);
  const query = String(form?.get("q") ?? "").trim().slice(0, 120);
  if (query) await recordMiss(query, form?.get("where") === "site" ? "library" : "church");
  return new Response(null, { status: 204 });
}

// Ինչ է անում այս ֆայլը. /api/church-index՝ որոնման ինդեքսը (GET) և չգտնված բառը (POST). կանչում են components/church/search-results.tsx-ը և components/search/use-site-find.ts-ը։
