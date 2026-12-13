/** Պահված նյութերը բազայում. ցանկ, նշումներով որոնում, խմբավորում ըստ բաժնի, պահել/հանել։ */

import { createMaterialId, parseMaterialId } from "../../../shared/telegram-bridge-contract";
import { normalizeSearchText } from "../material-content.server";
import type { ResolvedSearchQuery } from "../search-query.server";
import { matchSearchableText, type RankedTelegramSearchMatch } from "../../../shared/telegram-search";
import { hydrateSavedReferences, type SavedMaterial, type SavedReferenceRow } from "./hydrate.server";

export type SavedMaterialGroup = {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  materials: SavedMaterial[];
};

export async function listSavedMaterialIds(database: D1Database, userId: string) {
  const { results } = await database
    .prepare("SELECT chat_id, message_id FROM saved_materials WHERE user_id = ?")
    .bind(userId)
    .all<{ chat_id: string; message_id: number }>();
  return results.map((row) => createMaterialId(row.chat_id, row.message_id));
}

export async function listSavedMaterials(
  database: D1Database,
  userId: string,
  query = "",
  resolvedQuery?: ResolvedSearchQuery,
  signal?: AbortSignal,
): Promise<SavedMaterial[]> {
  const { results } = await database.prepare(
    `SELECT chat_id, message_id, personal_note, personal_note_search, saved_at
     FROM saved_materials WHERE user_id = ? ORDER BY saved_at DESC LIMIT 500`,
  ).bind(userId).all<SavedReferenceRow>();
  const normalizedQuery = resolvedQuery?.highlightQuery || normalizeSearchText(query);
  return hydrateSavedReferences(database, results, normalizedQuery, signal, false);
}

export async function searchSavedMaterialNotes(
  database: D1Database,
  userId: string,
  resolvedQuery: ResolvedSearchQuery,
  signal?: AbortSignal,
): Promise<SavedMaterial[]> {
  if (Array.from(resolvedQuery.normalized).length < 2) return [];
  const { results } = await database.prepare(
    `SELECT chat_id, message_id, personal_note, personal_note_search, saved_at
     FROM saved_materials
     WHERE user_id = ?
     ORDER BY saved_at DESC LIMIT 500`,
  ).bind(userId).all<SavedReferenceRow>();
  const matches = new Map<string, RankedTelegramSearchMatch>();
  const matchingRows = results.filter((row) => {
    const match = matchSearchableText(row.personal_note, resolvedQuery);
    if (!match) return false;
    matches.set(`${row.chat_id}:${row.message_id}`, match);
    return true;
  });
  return hydrateSavedReferences(database, matchingRows, resolvedQuery.normalized, signal, true, matches);
}

export function groupSavedMaterials(materials: SavedMaterial[]): SavedMaterialGroup[] {
  const groups = new Map<string, SavedMaterialGroup>();
  for (const material of materials) {
    const existing = groups.get(material.categorySlug);
    if (existing) existing.materials.push(material);
    else groups.set(material.categorySlug, {
      categoryId: material.categoryId,
      categoryName: material.categoryName,
      categorySlug: material.categorySlug,
      materials: [material],
    });
  }
  return [...groups.values()];
}

export async function setMaterialSaved(
  database: D1Database,
  userId: string,
  materialId: string,
  saved: boolean,
  personalNote = "",
) {
  const reference = parseMaterialId(materialId);
  if (!reference) return false;
  if (saved) {
    const note = Array.from(personalNote.trim()).slice(0, 160).join("");
    const noteSearch = normalizeSearchText(note).slice(0, 200);
    await database.prepare(
      `INSERT INTO saved_materials (user_id, chat_id, message_id, personal_note, personal_note_search)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, chat_id, message_id) DO UPDATE SET
         personal_note = excluded.personal_note,
         personal_note_search = excluded.personal_note_search`,
    ).bind(userId, reference.chatId, reference.messageId, note, noteSearch).run();
    return true;
  }
  await database.prepare(
    "DELETE FROM saved_materials WHERE user_id = ? AND chat_id = ? AND message_id = ?",
  ).bind(userId, reference.chatId, reference.messageId).run();
  return false;
}

// Ինչ է անում այս ֆայլը. `saved_materials` աղյուսակի հետ աշխատանքը. պահվածների id-ները, ցանկը, նշումներով որոնումը,
// խմբավորումը և պահել/հանելը։ Կանչվում է `saved-materials.server.ts` մուտքի միջոցով։
