import { churchSitemapPaths } from "../data/church-sitemap.server";
import { listPublicPlaceSummaries } from "../data/places.server";
import { env } from "cloudflare:workers";

import { listCloudLibraryCategories } from "../data/cloud-library.server";
import { isSectionIntro, MATERIAL_PATH_COLUMNS, materialRowPath, type MaterialPathRow } from "../data/material-paths.server";
import { remember } from "../data/memory-cache.server";
import { sectionPath } from "../utils/material-path";
import { SITE_URL } from "../utils/seo";
import { placeHasContent } from "../utils/places";

function escape(value: string) {
  return value.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");
}

/** /sitemap.xml — every public page for search engines: home, sections and all materials. */
export async function loader() {
  const xml = await remember(env.DB, "sitemap", 3_600_000, async () => {
    const categories = (await listCloudLibraryCategories(env.DB)).filter((category) => !category.isGeneral && category.status !== "hidden");
    const { results } = await env.DB.prepare(
      `SELECT ${MATERIAL_PATH_COLUMNS},
         COALESCE(materials.edited_at, materials.published_at) AS changed_at
       FROM library_materials AS materials
       INNER JOIN library_topics AS topics ON topics.id = materials.topic_key
       WHERE materials.sync_state = 'ready' AND materials.deleted_at IS NULL
         AND topics.is_general = 0 AND topics.status != 'hidden'
       ORDER BY materials.message_id`,
    ).all<MaterialPathRow & { changed_at: string | null }>();
    // Նույն էջը մեկ անգամ՝ վերջին փոփոխության օրով (սաղմոսը կարող է երկու գրառում լինել՝ ձայն և տեքստ)։
    const pages = new Map<string, string | null>();
    for (const row of results) if (!isSectionIntro(row)) {
      const path = materialRowPath(row), before = pages.get(path) ?? "";
      pages.set(path, (row.changed_at ?? "") > before ? row.changed_at : before || null);
    }
    const entry = (path: string, changed?: string | null, priority = "0.6") =>
      `<url><loc>${escape(`${SITE_URL}${path}`)}</loc>${changed ? `<lastmod>${changed.slice(0, 10)}</lastmod>` : ""}<priority>${priority}</priority></url>`;
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      entry("/", null, "1.0"),
      ...categories.map((category) => entry(sectionPath(category), null, "0.8")),
      // Ներածությունները բաժնի մաս են, ինչպես որոնման ինդեքսում․ հին էջերը շարունակում են բացվել։
      ...[...pages].map(([path, changed]) => entry(path, changed)),
      entry("/places", null, "0.7"),
      // Միայն բովանդակություն ունեցող սրբավայրերը. դատարկները noindex են (place.tsx)։
      ...(await listPublicPlaceSummaries(env.DB)).filter(placeHasContent).map((place) => entry(`/places/${place.id}`, place.updatedAt)),
      ...(await churchSitemapPaths(env.DB)).map((item) => entry(item.path, item.changed, item.priority)),
      entry("/mer-masin", null, "0.3"),
      entry("/kap", null, "0.3"),
      entry("/ognutyun", null, "0.4"),
      entry("/liturgy", null, "0.6"),
      entry("/privacy", null, "0.2"),
      "</urlset>",
    ].join("\n");
  });
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

// Ինչ է անում այս ֆայլը. /sitemap.xml՝ որոնիչների համար կայքի բոլոր հասցեները (Կարգերինը՝ church-sitemap.server.ts)։
