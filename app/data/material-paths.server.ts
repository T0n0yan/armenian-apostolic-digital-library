import { createMaterialId, resolveContentCategoryId } from "../../shared/telegram-bridge-contract";
import { INTRO_TOPICS } from "./cloud-library.server";
import { psalmNumber } from "../utils/psalm-number";
import { materialPath, SECTION_SLUGS } from "../utils/material-path";

/**
 * Նյութի հասցեն հաշվելու համար պետք եղած սյուները (կայքի քարտեզն ու «ի՞նչ է փոխվել» հարցումը)։
 * `materials`-ը library_materials-ն է, `topics`-ը՝ library_topics-ը։
 */
export const MATERIAL_PATH_COLUMNS = `materials.chat_id, materials.message_id, topics.title AS category_name,
  materials.title, materials.content_type,
  (SELECT MIN(first.message_id) FROM library_materials AS first
    WHERE first.topic_key = topics.id AND first.sync_state = 'ready' AND first.deleted_at IS NULL) AS first_message_id,
  (SELECT COUNT(*) FROM library_media AS media WHERE media.chat_id = materials.chat_id
    AND media.message_id = materials.message_id AND media.status = 'ready') AS media_count,
  substr(COALESCE(materials.content_text, materials.caption_text, ''), 1, 400) AS head,
  (SELECT media.title FROM library_media AS media WHERE media.chat_id = materials.chat_id
     AND media.message_id = materials.message_id AND media.kind IN ('audio', 'voice') LIMIT 1) AS media_title`;

export type MaterialPathRow = {
  chat_id: string; message_id: number; category_name: string; title: string; content_type: string;
  first_message_id: number | null; media_count: number; head: string; media_title: string | null;
};

/** Բաժնի ներածությունը (առաջին տեքստային գրառումը) բաժնի էջի մասն է, առանձին էջ չունի։ */
export function isSectionIntro(row: MaterialPathRow) {
  return row.message_id === row.first_message_id && row.content_type === "text" && row.media_count === 0
    && INTRO_TOPICS.has(resolveContentCategoryId(null, row.category_name) ?? "");
}

/** Նյութի էջի հասցեն («/psalms/22», «/pray/71»)։ */
export function materialRowPath(row: MaterialPathRow) {
  const psalm = resolveContentCategoryId(null, row.category_name) === "category_psalms"
    ? psalmNumber({ title: row.title, excerpt: row.head, preview: { mediaTitle: row.media_title } })
    : null;
  return materialPath(createMaterialId(row.chat_id, row.message_id), row.category_name, { title: row.title, psalm });
}

/** Բաժնի էջը («/psalms»), որի ցանկում է նյութը։ */
export function materialSectionPath(row: MaterialPathRow) {
  const id = resolveContentCategoryId(null, row.category_name);
  return id ? `/${SECTION_SLUGS[id]}` : null;
}

// Ինչ է անում այս ֆայլը. նյութի տողից հաշվում է նրա էջի և բաժնի հասցեն։ Օգտագործում են sitemap.ts-ը և offline-changes.ts-ը։
