import { env } from "cloudflare:workers";

import type { Route } from "./+types/search-notes";
import { getOptionalTelegramUser } from "../auth/telegram-user.server";
import { searchSavedMaterialNotes } from "../data/saved-materials.server";
import { savedToSearchMaterial } from "../data/search-notes.server";
import { resolveSearchQuery } from "../data/search-query.server";

/** GET /api/search-notes?q=… — մուտք գործածի պահված նյութերի նշումները, որոնցում կա որոնվածը (անձնական, չի պահվում cache-ում)։ */
export async function loader({ request }: Route.LoaderArgs) {
  const headers = { "cache-control": "private, no-store" };
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 120);
  const user = query ? await getOptionalTelegramUser(request) : null;
  if (!user) return Response.json({ materials: [] }, { headers });
  const found = await searchSavedMaterialNotes(env.DB, user.id, await resolveSearchQuery(env.DB, query), request.signal);
  return Response.json({ materials: found.map(savedToSearchMaterial) }, { headers });
}

// Ինչ է անում այս ֆայլը. «Իմ նշումներից» արդյունքները, երբ գրադարանը որոնվում է հեռախոսում. կանչում է hooks/use-saved-notes.ts-ը։
