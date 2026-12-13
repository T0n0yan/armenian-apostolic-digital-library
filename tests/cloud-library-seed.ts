import type { Miniflare } from "miniflare";

import { telegramMaterialContentHash } from "../services/telegram-bridge/src/cloud-sync";
import { MockTelegramAdapter, MOCK_CHAT_ID, MOCK_TELEGRAM_POSTS } from "../services/telegram-bridge/src/mock-adapter";
import { createTopicCategoryId, createTopicSlug } from "../shared/telegram-bridge-contract";
import { createSearchableTelegramDocument, normalizeTelegramSearchText, searchAliases } from "../shared/telegram-search";

export const MOCK_TOPIC_SLUG = createTopicSlug(MOCK_CHAT_ID, 700);
export const MOCK_TOPIC_ID = createTopicCategoryId(MOCK_CHAT_ID, 700);
export type TestR2Bucket = { put(key: string, value: Uint8Array, options?: unknown): Promise<unknown> };

/** Թեստային D1/R2-ում լցնում է mock Telegram նյութերը, ինչպես cloud-sync-ը։ */
export async function seedCloudLibrary(
  database: Awaited<ReturnType<Miniflare["getD1Database"]>>,
  bucket: TestR2Bucket,
) {
  const adapter = new MockTelegramAdapter();
  const topics = await adapter.listTopics();
  await database.prepare(
    "INSERT INTO library_sources (chat_id,title,source_type,is_forum,status) VALUES (?,'Fixture','supergroup',1,'active')",
  ).bind(MOCK_CHAT_ID).run();
  for (const [index, topic] of topics.entries()) {
    await database.prepare(
      `INSERT INTO library_topics
       (id,chat_id,topic_id,slug,title,default_sort,status,icon_color,icon_emoji_id,is_general,display_order,telegram_message_count)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).bind(topic.id, MOCK_CHAT_ID, topic.topicId, topic.slug, topic.name, topic.defaultSort, topic.status,
      topic.iconColor, topic.iconEmojiId, topic.isGeneral ? 1 : 0, index, topic.messageCount).run();
  }
  for (const post of MOCK_TELEGRAM_POSTS.filter((item) => !item.deleted)) {
    const hash = await telegramMaterialContentHash(post);
    await database.prepare(
      `INSERT INTO library_materials
       (chat_id,message_id,material_id,topic_key,topic_id,media_group_id,constituent_message_ids_json,content_type,title,
        telegram_url,content_text,caption_text,formatted_text_json,formatted_caption_json,rich_content_json,poll_json,
        location_json,unsupported_type,tags_json,number_value,date_value,published_at,edited_at,content_hash,source_revision,
        sync_state,synced_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'ready',?)`,
    ).bind(post.chatId, post.messageId, post.id, MOCK_TOPIC_ID, post.topicId, post.mediaGroupId,
      JSON.stringify(post.constituentMessageIds), post.contentType, post.title, post.telegramUrl, post.contentText,
      post.captionText, JSON.stringify(post.formattedText), JSON.stringify(post.formattedCaption),
      post.richContent ? JSON.stringify(post.richContent) : null, post.poll ? JSON.stringify(post.poll) : null,
      post.location ? JSON.stringify(post.location) : null, post.unsupportedType, JSON.stringify(post.tags),
      post.numberValue, post.dateValue, post.publishedAt, post.editedAt, hash,
      post.editedAt ?? post.publishedAt ?? String(post.messageId), new Date().toISOString()).run();
    const searchable = createSearchableTelegramDocument({
      ...post,
      categoryId: MOCK_TOPIC_ID,
      categoryName: "Աղոթքներ",
      categorySlug: MOCK_TOPIC_SLUG,
    }, "Աղոթքներ");
    for (const [ordinal, field] of searchable.fields.entries()) {
      const fieldId = `${field.blockId ?? field.kind}-${ordinal}`;
      const normalized = normalizeTelegramSearchText(field.value);
      const aliases = searchAliases(field.value).join(" ");
      await database.prepare(
        `INSERT INTO library_search_documents
         (chat_id,message_id,field_id,ordinal,field_kind,block_id,original_text,normalized_text,aliases_text,is_primary)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
      ).bind(post.chatId, post.messageId, fieldId, ordinal, field.kind, field.blockId, field.value,
        normalized, aliases, field.primary ? 1 : 0).run();
      await database.prepare(
        "INSERT INTO library_search_fts(chat_id,message_id,field_id,normalized_text,aliases_text) VALUES (?,?,?,?,?)",
      ).bind(post.chatId, post.messageId, fieldId, normalized, aliases).run();
    }
    for (const media of post.media) {
      const key = `fixtures/${post.messageId}/${media.index}/original.bin`;
      const thumbnailKey = media.hasThumbnail ? `fixtures/${post.messageId}/${media.index}/thumbnail.bin` : null;
      const bytes = new Uint8Array(16_384).map((_, byteIndex) => (byteIndex + media.index) % 251);
      await bucket.put(key, bytes, { httpMetadata: { contentType: media.mimeType ?? "application/octet-stream" } });
      if (thumbnailKey) await bucket.put(thumbnailKey, bytes.slice(0, 1_024), { httpMetadata: { contentType: "image/jpeg" } });
      await database.prepare(
        `INSERT INTO library_media
         (chat_id,message_id,media_index,source_message_id,kind,mime_type,file_name,size_bytes,width,height,duration,title,
          performer,waveform,alt_text,r2_key,thumbnail_r2_key,sha256,status,uploaded_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'ready',?)`,
      ).bind(post.chatId, post.messageId, media.index, post.messageId, media.kind, media.mimeType, media.fileName,
        bytes.byteLength, media.width, media.height, media.duration, media.title, media.performer, media.waveform,
        media.altText, key, thumbnailKey, "a".repeat(64), new Date().toISOString()).run();
    }
  }
}

// Ինչ է անում այս ֆայլը. թեստային D1/R2-ը լցնում է mock Telegram նյութերով (`seedCloudLibrary`)։
// Կանչում են `tests/library-worker.ts`-ը և գրադարանի թեստերը։
