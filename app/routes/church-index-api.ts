import { env } from "cloudflare:workers";

import type { Route } from "./+types/church-index-api";
import { churchIndex } from "../data/church-index.server";
import { recordMiss } from "../data/questions.server";
import { yerevanDay } from "../utils/liturgy";

/** «Կարգեր և վարքեր»-ի որոնման ինդեքսը (բրաուզերը որոնում է ինքը, app/utils/church-find.ts)։ */
export async function loader() {
  const data = await churchIndex(env.DB, yerevanDay());
  return Response.json(data, { headers: { "cache-control": "public, max-age=600" } });
}

/** Ոչինչ չգտած որոնում. պահվում է միայն բառը, օրը և աղբյուրը (անանուն, search_misses)։ */
export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData().catch(() => null);
  const query = String(form?.get("q") ?? "").trim().slice(0, 120);
  if (query) await recordMiss(env.DB, query, "church").catch(() => null);
  return new Response(null, { status: 204 });
}
