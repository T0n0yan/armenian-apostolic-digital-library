import type { SearchTexts } from "../utils/library-search";

/** Ամեն հրապարակված նյութի տեքստը մեկ տողով (տեքստ, նկարագրություն, հարցում). բառերը կտրատում է հեռախոսը, ոչ թե worker-ը։ */
export async function buildSearchTexts(database: D1Database, version: string): Promise<SearchTexts> {
  const { results } = await database.prepare(
    `SELECT materials.material_id AS id, (
       SELECT GROUP_CONCAT(fields.original_text, CHAR(10)) FROM (
         SELECT original_text FROM library_search_documents
         WHERE chat_id = materials.chat_id AND message_id = materials.message_id
           AND field_kind IN ('body', 'caption', 'poll-question', 'poll-option', 'location')
         ORDER BY ordinal) AS fields
     ) AS text
     FROM library_materials AS materials
     INNER JOIN library_topics AS topics ON topics.id = materials.topic_key
     WHERE materials.sync_state = 'ready' AND materials.deleted_at IS NULL
       AND topics.is_general = 0 AND topics.status != 'hidden'`,
  ).all<{ id: string; text: string | null }>();
  return { version, texts: results.flatMap(({ id, text }) => (text ? [[id, text] as [string, string]] : [])) };
}

// Ինչ է անում այս ֆայլը. բազայից հավաքում է նյութերի տեքստերը հեռախոսի որոնման համար. կանչում է routes/search-texts.ts-ը։
