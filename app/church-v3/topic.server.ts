import { getGuide } from "../data/guides.server";
import { loadTextEdits } from "../data/content-edits.server";
import { SITUATIONS } from "../data/situations";
import { applyTextEdits } from "../utils/content-edits";
import { parseGuideMore } from "../utils/guide-more";
import { isGuideSlug } from "../utils/guides";
import type { Topic } from "./types";

/** Թեմայի տեքստը՝ նույն տեղից, ինչ այսօրվա էջը (/church/:section/:block)։ Սևագիրը կամ տեքստ չունեցողը՝ null։ */
export async function loadTopic(db: D1Database, path: string): Promise<Topic | null> {
  const [, section, block] = path.match(/^\/church\/([\w-]+)\/([\w-]+)$/) ?? [];
  if (!section || !isGuideSlug(section)) return null;
  const guide = await getGuide(db, section);
  if (guide?.kind !== "guide" || guide.status === "draft") return null;
  const found = guide.body.blocks.find((item) => item.id === block);
  if (!found?.more) return null;
  const edits = await loadTextEdits(db, "situation:");
  return {
    when: found.when || null,
    text: found.text,
    more: parseGuideMore(found.more),
    situations: applyTextEdits(SITUATIONS, edits, "situation:", (item) => item.id).filter((item) => item.home?.startsWith(`${path}#`)),
  };
}

// Ինչ է անում այս ֆայլը. v3-ի ընթերցման էջի համար բազայից բերում է մեկ թեմայի տեքստը։
