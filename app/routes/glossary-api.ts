import { env } from "cloudflare:workers";

import type { Route } from "./+types/glossary-api";
import { loadTextEdits } from "../data/content-edits.server";
import { listGlossary } from "../data/glossary.server";
import { withVessels } from "../vessels3d/words";

/** Բառարանը բոլոր էջերի համար (մեկ անգամ է բեռնվում, պահվում է քեշում)։ */
export async function loader(_: Route.LoaderArgs) {
  const [words, edits] = await Promise.all([listGlossary(env.DB), loadTextEdits(env.DB, "vessel:")]);
  const terms = withVessels(words, edits);
  return Response.json({ terms }, { headers: { "cache-control": "public, max-age=300" } });
}

// Ինչ է անում այս ֆայլը. /api/glossary՝ բառարանը, սպասքի բառերը՝ նկարով. կարդում է glossary-layer.tsx-ը։
