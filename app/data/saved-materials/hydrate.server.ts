/** Պահված նյութի տողերից քարտեր կառուցելը (նյութը, նշումը, որոնման համընկնումը, անհասանելի նյութը)։ */

import { createMaterialId, type BridgeContentType, type BridgeSearchHit } from "../../../shared/telegram-bridge-contract";
import { normalizeSearchText } from "../material-content.server";
import { bridgePostToCardPreview, createMaterialExcerpt, type MaterialCardPreview } from "../materials.server";
import { createSearchExcerpt } from "../search-materials.server";
import { getCloudLibraryPost } from "../cloud-library.server";
import type { RankedTelegramSearchMatch } from "../../../shared/telegram-search";

export type SavedMaterial = {
  id: string;
  title: string;
  telegramUrl: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  numberValue: number | null;
  dateValue: string | null;
  publishedAt: string | null;
  mediaTypes: string[];
  personalNote: string;
  savedAt: string;
  excerpt: string | null;
  contentType: BridgeContentType;
  preview: MaterialCardPreview;
  unavailable?: boolean;
  noteSearchMatch?: RankedTelegramSearchMatch;
  searchHit?: BridgeSearchHit;
};

export type SavedReferenceRow = {
  chat_id: string;
  message_id: number;
  personal_note: string;
  personal_note_search: string;
  saved_at: string;
};

function unavailableTelegramUrl(chatId: string, messageId: number) {
  return `https://t.me/c/${chatId.replace(/^-100/u, "").replace(/^-/, "")}/${messageId}`;
}

export async function hydrateSavedReferences(
  database: D1Database,
  results: SavedReferenceRow[],
  normalizedQuery: string,
  signal: AbortSignal | undefined,
  notesOnly: boolean,
  noteMatches: ReadonlyMap<string, RankedTelegramSearchMatch> = new Map(),
) {
  const hydrated: Array<SavedMaterial | null> = new Array(results.length).fill(null);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(4, results.length) }, async () => {
    while (nextIndex < results.length) {
      const index = nextIndex;
      nextIndex += 1;
      signal?.throwIfAborted();
      const row = results[index];
      const post = await getCloudLibraryPost(database, row.chat_id, row.message_id);
      if (!post?.categoryId || !post.categoryName || !post.categorySlug) {
        const title = "Հրապարակումն այլևս հասանելի չէ";
        const searchable = notesOnly ? row.personal_note : `${title} ${row.personal_note}`;
        if (normalizedQuery && !normalizeSearchText(searchable).includes(normalizedQuery)) continue;
        const noteMatch = noteMatches.get(`${row.chat_id}:${row.message_id}`);
        hydrated[index] = {
        id: createMaterialId(row.chat_id, row.message_id),
        title,
        telegramUrl: unavailableTelegramUrl(row.chat_id, row.message_id),
        categoryId: "category_unavailable",
        categoryName: "Անհասանելի նյութեր",
        categorySlug: "unavailable",
        numberValue: null,
        dateValue: null,
        publishedAt: null,
        mediaTypes: [],
        personalNote: row.personal_note,
        savedAt: row.saved_at,
        excerpt: row.personal_note || "Telegram հրապարակումը ջնջված է կամ այլևս հասանելի չէ։",
        contentType: "unsupported",
        preview: {
          thumbnailUrl: null,
          imageUrl: null,
          width: null,
          height: null,
          mediaCount: 0,
          duration: null,
          mediaTitle: null,
          performer: null,
          pollQuestion: null,
          pollOptionCount: null,
          locationTitle: null,
          locationSummary: null,
          daily: null, clergy: null,
          unsupportedType: "unavailable",
        },
        unavailable: true,
        noteSearchMatch: noteMatch,
        searchHit: noteMatch?.hit ? { ...noteMatch.hit, source: "personal-note", blockId: null } : undefined,
        };
        continue;
      }
      const searchable = normalizeSearchText(notesOnly
        ? row.personal_note
        : `${post.title} ${post.contentText} ${post.captionText} ${post.tags.join(" ")} ${row.personal_note}`);
      if (normalizedQuery && !searchable.includes(normalizedQuery)) continue;
      const noteMatch = noteMatches.get(`${row.chat_id}:${row.message_id}`);
      hydrated[index] = {
      id: post.id,
      title: post.title,
      telegramUrl: post.telegramUrl,
      categoryId: post.categoryId,
      categoryName: post.categoryName,
      categorySlug: post.categorySlug,
      numberValue: post.numberValue,
      dateValue: post.dateValue,
      publishedAt: post.publishedAt,
      mediaTypes: [...new Set(post.media.map((asset) => asset.kind))],
      personalNote: row.personal_note,
      savedAt: row.saved_at,
      excerpt: normalizedQuery
        ? createSearchExcerpt(notesOnly
          ? row.personal_note
          : post.contentText || post.captionText || row.personal_note, normalizedQuery)
        : createMaterialExcerpt(post.contentText || post.captionText || row.personal_note),
      contentType: post.contentType,
      preview: bridgePostToCardPreview(post),
      noteSearchMatch: noteMatch,
      searchHit: noteMatch?.hit ? { ...noteMatch.hit, source: "personal-note", blockId: null } : undefined,
      };
    }
  });
  await Promise.all(workers);
  return hydrated.filter((item): item is SavedMaterial => item !== null);
}

// Ինչ է անում այս ֆայլը. պահված նյութերի բազայի տողերից (4 զուգահեռ) կառուցում է քարտերը, զտում որոնման բառով,
// ջնջված նյութի համար տալիս «անհասանելի» քարտ։ Կանչում է `store.server.ts`-ը։
