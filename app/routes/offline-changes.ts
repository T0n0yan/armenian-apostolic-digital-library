import { env } from "cloudflare:workers";
import { contentVersion } from "../data/content-version.server";
import { remember } from "../data/memory-cache.server";
import { isSectionIntro, MATERIAL_PATH_COLUMNS, materialRowPath, materialSectionPath, type MaterialPathRow } from "../data/material-paths.server";

/** Որքա՞ն հետ է նայում. ավելի հին պահված էջերը հեռախոսը ամբողջությամբ թարմացնում է։ */
const WINDOW_MS = 45 * 24 * 60 * 60_000;

/**
 * /api/offline-changes — վերջին 45 օրում փոխված էջերը՝ { հասցե: երբ }։ Հեռախոսի service worker-ը
 * (public/sw.js) այն հարցնում է միայն այն ժամանակ, երբ բովանդակության տարբերակը փոխվել է, և նորից
 * բեռնում է միայն փոխված էջերը. մնացածը բացվում են հեռախոսից։ Բոլորի համար նույնն է, անձնական չէ։
 */
export async function loader() {
  const version = await contentVersion(env.DB);
  const body = await remember(env.DB, `offline-changes:${version}`, 10 * 60_000, async () => {
    const from = new Date(Date.now() - WINDOW_MS).toISOString();
    const { results } = await env.DB.prepare(
      `SELECT ${MATERIAL_PATH_COLUMNS}, materials.updated_at
       FROM library_materials AS materials
       INNER JOIN library_topics AS topics ON topics.id = materials.topic_key
       WHERE materials.updated_at >= ?`,
    ).bind(from).all<MaterialPathRow & { updated_at: string }>();
    const changes: Record<string, number> = {};
    const note = (path: string | null, at: number) => {
      if (path && Number.isFinite(at) && !(changes[path] >= at)) changes[path] = at;
    };
    for (const row of results) {
      const at = Date.parse(row.updated_at);
      // Նյութը փոխվել, ավելացել կամ ջնջվել է. նրա էջը և բաժնի ցանկը։
      if (!isSectionIntro(row)) note(materialRowPath(row), at);
      note(materialSectionPath(row), at);
    }
    return { version, from: Date.parse(from), changes };
  });
  return Response.json(body, { headers: { "Cache-Control": "no-store", "X-Content-Version": version } });
}

// Ինչ է անում այս ֆայլը. ասում է հեռախոսին, թե որ էջերն են փոխվել, որ միայն դրանք նորից բեռնվեն։
