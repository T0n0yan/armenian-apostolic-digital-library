import { listGuides } from "../data/guides.server";
import { readyEtiquetteTopics } from "../data/etiquette";
import { SITUATIONS } from "../data/situations";
import { listPublicPlaceSummaries } from "../data/places.server";
import { env } from "cloudflare:workers";

import { INTRO_TOPICS, listCloudLibraryCategories } from "../data/cloud-library.server";
import { remember } from "../data/memory-cache.server";
import { createMaterialId, resolveContentCategoryId } from "../../shared/telegram-bridge-contract";
import { psalmNumber } from "../utils/psalm-number";
import { materialPath, sectionPath } from "../utils/material-path";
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
      `SELECT materials.chat_id, materials.message_id, topics.title AS category_name,
         materials.title, materials.content_type,
         (SELECT MIN(first.message_id) FROM library_materials AS first
           WHERE first.topic_key = topics.id AND first.sync_state = 'ready' AND first.deleted_at IS NULL) AS first_message_id,
         (SELECT COUNT(*) FROM library_media AS media WHERE media.chat_id = materials.chat_id
           AND media.message_id = materials.message_id AND media.status = 'ready') AS media_count,
         substr(COALESCE(materials.content_text, materials.caption_text, ''), 1, 400) AS head,
         (SELECT media.title FROM library_media AS media WHERE media.chat_id = materials.chat_id
            AND media.message_id = materials.message_id AND media.kind IN ('audio', 'voice') LIMIT 1) AS media_title,
         COALESCE(materials.edited_at, materials.published_at) AS changed_at
       FROM library_materials AS materials
       INNER JOIN library_topics AS topics ON topics.id = materials.topic_key
       WHERE materials.sync_state = 'ready' AND materials.deleted_at IS NULL
         AND topics.is_general = 0 AND topics.status != 'hidden'
       ORDER BY materials.message_id`,
    ).all<{ chat_id: string; message_id: number; category_name: string; title: string; content_type: string; first_message_id: number; media_count: number; head: string; media_title: string | null; changed_at: string | null }>();
    const entry = (path: string, changed?: string | null, priority = "0.6") =>
      `<url><loc>${escape(`${SITE_URL}${path}`)}</loc>${changed ? `<lastmod>${changed.slice(0, 10)}</lastmod>` : ""}<priority>${priority}</priority></url>`;
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      entry("/", null, "1.0"),
      ...categories.map((category) => entry(sectionPath(category), null, "0.8")),
      // Ներածությունները բաժնի մաս են, ինչպես որոնման ինդեքսում․ հին էջերը շարունակում են բացվել։
      ...results.filter((row) => !(row.message_id === row.first_message_id && row.content_type === "text" && row.media_count === 0
        && INTRO_TOPICS.has(resolveContentCategoryId(null, row.category_name) ?? ""))).map((row) => {
        const psalm = resolveContentCategoryId(null, row.category_name) === "category_psalms"
          ? psalmNumber({ title: row.title, excerpt: row.head, preview: { mediaTitle: row.media_title } })
          : null;
        return entry(materialPath(createMaterialId(row.chat_id, row.message_id), row.category_name, { title: row.title, psalm }), row.changed_at);
      }),
      entry("/places", null, "0.7"),
      // Միայն բովանդակություն ունեցող սրբավայրերը. դատարկները noindex են (place.tsx)։
      ...(await listPublicPlaceSummaries(env.DB)).filter(placeHasContent).map((place) => entry(`/places/${place.id}`, place.updatedAt)),
      entry("/church", null, "0.7"),
      entry("/church/etiquette", null, "0.6"),
      entry("/church/when", null, "0.6"),
      ...SITUATIONS.filter((item) => !item.home).map((item) => entry(`/church/when/${item.id}`, null, "0.6")),
      ...readyEtiquetteTopics().map((topic) => entry(`/church/etiquette/${topic.slug}`, null, "0.6")),
      ...(await listGuides(env.DB)).filter((guide) => guide.kind === "guide").flatMap((guide) => [
        entry(`/church/${guide.slug}`, guide.updatedAt, "0.6"),
        ...guide.body.blocks.filter((block) => block.more).map((block) => entry(`/church/${guide.slug}/${block.id}`, guide.updatedAt, "0.5")),
      ]),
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

// Ինչ է անում այս ֆայլը. /sitemap.xml՝ որոնիչների համար կայքի բոլոր հասցեները։
