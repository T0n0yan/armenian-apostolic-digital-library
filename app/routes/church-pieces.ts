import { env } from "cloudflare:workers";

import type { Route } from "./+types/church-pieces";
import { requireOwner, requireSameOrigin } from "../auth/admin.server";
import { readPieces } from "../church3d/pieces";
import { CHURCH_TYPES } from "../church3d/types";
import { getPieces, savePieces } from "../data/church-pieces.server";

const known = (id: unknown): id is string => CHURCH_TYPES.some((church) => church.id === id);

/** Խաչքարերի պահված դասավորությունը բոլորի համար (`null`՝ սկզբնականը)։ */
export async function loader({ request }: Route.LoaderArgs) {
  const church = new URL(request.url).searchParams.get("church");
  if (!known(church)) return Response.json({ pieces: null }, { status: 404 });
  return Response.json({ pieces: await getPieces(env.DB, church) }, { headers: { "cache-control": "public, max-age=60" } });
}

/** Պահելը՝ միայն գլխավոր ադմինը։ */
export async function action({ request }: Route.ActionArgs) {
  requireSameOrigin(request);
  const admin = await requireOwner(request, env.DB);
  const body = await request.json().catch(() => null) as { church?: unknown; pieces?: unknown } | null;
  const pieces = body?.pieces === null ? null : readPieces(body?.pieces);
  if (!known(body?.church) || (body.pieces !== null && !pieces)) return Response.json({ error: "Դասավորությունը սխալ է" }, { status: 400 });
  await savePieces(env.DB, body.church, pieces, admin.email);
  return Response.json({ ok: true });
}

// Ինչ է անում այս ֆայլը. 3D մոդելի շուրջի խաչքարերի API-ն (/api/church-pieces). կարդում է դիտիչը, պահում է տիրոջ խմբագրիչը։
