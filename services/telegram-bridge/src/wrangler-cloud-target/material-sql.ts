/** Մեկ նյութի D1 գրառման SQL-ը (նյութ, բլոկներ, որոնում, ալբոմ, ֆայլեր) և նյութի վիճակը։ */

import type { BridgeRichBlock } from "../../../../shared/telegram-bridge-contract";
import {
  createSearchableTelegramDocument,
  normalizeTelegramSearchText,
  searchAliases,
} from "../../../../shared/telegram-search";
import type { SyncMaterial } from "../cloud-sync";
import { json, sql } from "./wrangler";

function inlineText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const item = value as { text?: unknown; alt?: unknown; children?: unknown[] };
  return typeof item.text === "string" ? item.text
    : typeof item.alt === "string" ? item.alt
      : Array.isArray(item.children) ? item.children.map(inlineText).join("") : "";
}

function blockText(block: BridgeRichBlock): string {
  if ("content" in block) return block.content.map(inlineText).join("");
  if (block.type === "list") return block.items.flat().map(blockText).join("\n");
  if (block.type === "blockquote") return [...block.blocks.map(blockText), block.caption.map(inlineText).join("")].join("\n");
  if (block.type === "media") return block.caption.map(inlineText).join("");
  return "";
}

export function cloudMaterialSyncState(input: {
  deleted: boolean;
  metadataOnly: boolean;
  requiredMediaCount: number;
  readyMediaCount: number;
}) {
  if (input.deleted) return "deleted" as const;
  if (input.metadataOnly) return "pending_media" as const;
  return input.readyMediaCount === input.requiredMediaCount ? "ready" as const : "pending_media" as const;
}

export type StagedMedia = {
  original: string | null;
  thumbnail: string | null;
  sha256: string | null;
  originalUploaded: boolean;
};

/** Նյութի ամբողջ գրառումը մեկ SQL փաթեթով. նախ ջնջում է հին բլոկները, որոնումը, ալբոմը և ֆայլերը, հետո գրում նորերը։ */
export function materialWriteSql(
  material: SyncMaterial,
  mediaState: Map<number, StagedMedia>,
  state: ReturnType<typeof cloudMaterialSyncState>,
  runId: string | undefined,
) {
  const post = material.post;
  const blocks = post.richContent?.blocks ?? [];
  const resolvedMediaIndexes = [...mediaState.entries()].flatMap(([index, item]) => [
    ...(item.original ? [index] : []),
    ...(item.thumbnail ? [-(index + 1)] : []),
  ]);
  const resolveFailuresSql = state === "ready" ? `UPDATE library_sync_failures
SET status='resolved',resolved_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE chat_id=${sql(post.chatId)} AND message_id=${post.messageId} AND status='pending'
AND (stage='material'${resolvedMediaIndexes.length > 0 ? ` OR (stage='media' AND media_index IN (${resolvedMediaIndexes.join(",")}))` : ""});` : "";
  const blockSql = blocks.map((block, ordinal) => `INSERT INTO library_material_blocks
(chat_id,message_id,block_id,ordinal,block_type,plain_text,structured_json)
VALUES(${sql(post.chatId)},${post.messageId},${sql(`block-${ordinal}`)},${ordinal},${sql(block.type)},${sql(blockText(block))},${json(block)});`).join("\n");
  const searchFields = createSearchableTelegramDocument({
    ...post,
    categoryId: material.topic.id,
    categoryName: material.topic.name,
    categorySlug: material.topic.slug,
  }, material.topic.name).fields;
  const searchSql = searchFields.map((field, ordinal) => {
    const fieldId = `${field.blockId ?? field.kind}-${ordinal}`;
    const normalized = normalizeTelegramSearchText(field.value);
    const aliases = searchAliases(field.value).join(" ");
    return `INSERT INTO library_search_documents
(chat_id,message_id,field_id,ordinal,field_kind,block_id,original_text,normalized_text,aliases_text,is_primary)
VALUES(${sql(post.chatId)},${post.messageId},${sql(fieldId)},${ordinal},${sql(field.kind)},${sql(field.blockId)},${sql(field.value)},${sql(normalized)},${sql(aliases)},${field.primary ? 1 : 0});
INSERT INTO library_search_fts(chat_id,message_id,field_id,normalized_text,aliases_text)
VALUES(${sql(post.chatId)},${post.messageId},${sql(fieldId)},${sql(normalized)},${sql(aliases)});`;
  }).join("\n");
  const mediaSql = post.media.map((media) => {
    const stored = mediaState.get(media.index);
    // Սեղմված տեսանյութը կամ ձայնագրությունը (scripts/optimize-videos.ts) նույն բանալիով է. պահում ենք
    // նրա չափը, տեսակը (ձայնագրության տեսակը չի փոխվում) և տարբերակը, որ ?v=-ը հետ չգնա հին ֆայլին
    const optimized = (column: string) => `(SELECT ${column} FROM video_optimizations WHERE result_key=${sql(stored?.original)} AND status='optimized')`;
    return `INSERT INTO library_media
(chat_id,message_id,media_index,source_message_id,kind,mime_type,file_name,size_bytes,width,height,duration,title,performer,waveform,alt_text,r2_key,thumbnail_r2_key,sha256,status,uploaded_at,r2_etag)
VALUES(${sql(post.chatId)},${post.messageId},${media.index},${post.constituentMessageIds[media.index] ?? post.messageId},${sql(media.kind)},COALESCE(${optimized("CASE WHEN profile LIKE 'a%' THEN NULL ELSE 'video/mp4' END")},${sql(media.mimeType)}),${sql(media.fileName)},COALESCE(${optimized("optimized_bytes")},${sql(media.sizeBytes)}),${sql(media.width)},${sql(media.height)},${sql(media.duration)},${sql(media.title)},${sql(media.performer)},${sql(media.waveform)},${sql(media.altText)},${sql(stored?.original)},${sql(stored?.thumbnail)},${sql(stored?.sha256)},${sql(stored?.original ? "ready" : "pending")},${stored?.original ? "strftime('%Y-%m-%dT%H:%M:%fZ','now')" : "NULL"},${optimized("version")});`;
  }).join("\n");
  const albumSql = post.constituentMessageIds.map((messageId, ordinal) => `INSERT INTO library_album_members(chat_id,canonical_message_id,member_message_id,ordinal)
VALUES(${sql(post.chatId)},${post.messageId},${messageId},${ordinal});`).join("\n");
  return `PRAGMA foreign_keys=ON;
INSERT INTO library_materials
(chat_id,message_id,material_id,topic_key,topic_id,media_group_id,constituent_message_ids_json,content_type,title,telegram_url,content_text,caption_text,formatted_text_json,formatted_caption_json,rich_content_json,poll_json,location_json,unsupported_type,tags_json,number_value,date_value,published_at,edited_at,content_hash,source_revision,sync_state,deleted_at,synced_at,updated_at,author_id)
VALUES(${sql(post.chatId)},${post.messageId},${sql(post.id)},${sql(material.topic.id)},${sql(post.topicId)},${sql(post.mediaGroupId)},${json(post.constituentMessageIds)},${sql(post.contentType)},${sql(post.title)},${sql(post.telegramUrl)},${sql(post.contentText)},${sql(post.captionText)},${json(post.formattedText)},${json(post.formattedCaption)},${post.richContent ? json(post.richContent) : "NULL"},${post.poll ? json(post.poll) : "NULL"},${post.location ? json(post.location) : "NULL"},${sql(post.unsupportedType)},${json(post.tags)},${sql(post.numberValue)},${sql(post.dateValue)},${sql(post.publishedAt)},${sql(post.editedAt)},${sql(material.contentHash)},${sql(material.sourceRevision)},${sql(post.deleted ? "deleted" : "pending_media")},${post.deleted ? "strftime('%Y-%m-%dT%H:%M:%fZ','now')" : "NULL"},strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'),${sql(post.authorId ?? null)})
ON CONFLICT(chat_id,message_id) DO UPDATE SET author_id=excluded.author_id, material_id=excluded.material_id,topic_key=excluded.topic_key,topic_id=excluded.topic_id,media_group_id=excluded.media_group_id,constituent_message_ids_json=excluded.constituent_message_ids_json,content_type=excluded.content_type,title=excluded.title,telegram_url=excluded.telegram_url,content_text=excluded.content_text,caption_text=excluded.caption_text,formatted_text_json=excluded.formatted_text_json,formatted_caption_json=excluded.formatted_caption_json,rich_content_json=excluded.rich_content_json,poll_json=excluded.poll_json,location_json=excluded.location_json,unsupported_type=excluded.unsupported_type,tags_json=excluded.tags_json,number_value=excluded.number_value,date_value=excluded.date_value,published_at=excluded.published_at,edited_at=excluded.edited_at,content_hash=excluded.content_hash,source_revision=excluded.source_revision,sync_state=excluded.sync_state,deleted_at=excluded.deleted_at,synced_at=excluded.synced_at,updated_at=excluded.updated_at;
DELETE FROM library_material_blocks WHERE chat_id=${sql(post.chatId)} AND message_id=${post.messageId};
DELETE FROM library_search_fts WHERE chat_id=${sql(post.chatId)} AND message_id=${post.messageId};
DELETE FROM library_search_documents WHERE chat_id=${sql(post.chatId)} AND message_id=${post.messageId};
DELETE FROM library_album_members WHERE chat_id=${sql(post.chatId)} AND canonical_message_id=${post.messageId};
DELETE FROM library_media WHERE chat_id=${sql(post.chatId)} AND message_id=${post.messageId};
${blockSql}\n${searchSql}\n${albumSql}\n${mediaSql}
UPDATE library_materials SET sync_state=${sql(state)},updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE chat_id=${sql(post.chatId)} AND message_id=${post.messageId};
${resolveFailuresSql}
UPDATE library_sync_runs SET materials_seen=materials_seen+1,materials_written=materials_written+1,
media_seen=media_seen+${post.media.length},
media_uploaded=media_uploaded+${[...mediaState.values()].filter((item) => item.originalUploaded).length},
media_skipped=media_skipped+${[...mediaState.values()].filter((item) => item.original && !item.originalUploaded).length}
WHERE id=${sql(runId)};
`;
}

// Ինչ է անում այս ֆայլը. տեքստ է հանում հարուստ բլոկներից, որոշում նյութի վիճակը (ready/pending_media/deleted) և կառուցում
// նյութի ամբողջ SQL գրառումը։ Կանչում է `target.ts`-ի `commitMaterial`-ը, `cloudMaterialSyncState`-ը՝ նաև թեստերը։
