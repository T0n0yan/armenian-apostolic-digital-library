import { env } from "cloudflare:workers";

import type { Route } from "./+types/psalm-audio-api";
import { getPublicMaterialDetail } from "../data/material-detail.server";
import { findPsalmByNumber, findPsalmNeighbors } from "../data/psalm-neighbors.server";
import { mediaSources } from "../utils/media-playback";
import { materialPath } from "../utils/material-path";

/**
 * Սաղմոսի ձայնագրությունը ըստ համարի (/api/psalm-audio/24). սաղմոսները իրար հետևից նվագելու համար
 * (`utils/psalm-chain.ts`)։ Նույն նվագարկիչը փոխում է միայն ֆայլը, որ iPhone-ում և կողպված էկրանով էլ աշխատի։
 */
export async function loader({ params }: Route.LoaderArgs) {
  const number = Number(params.number);
  const notFound = () => Response.json({ ok: false }, { status: 404, headers: { "cache-control": "public, max-age=60" } });
  if (!Number.isInteger(number) || number < 1 || number > 151) return notFound();
  const id = await findPsalmByNumber(env.DB, number);
  const material = id ? await getPublicMaterialDetail(env.DB, id) : null;
  if (!material) return notFound();
  const audio = material.media.find((asset) => (asset.kind === "audio" || asset.kind === "voice") && asset.url);
  const neighbors = await findPsalmNeighbors(env.DB, material.categorySlug, material.id);
  return Response.json({
    ok: true,
    number,
    path: materialPath(material.id, "category_psalms", { psalm: number }),
    sources: audio?.url ? mediaSources(audio.url, audio.fallbackUrl, 0) : [],
    next: neighbors?.next?.number ?? null,
    previous: neighbors?.previous?.number ?? null,
  }, { headers: { "cache-control": "public, max-age=300" } });
}
