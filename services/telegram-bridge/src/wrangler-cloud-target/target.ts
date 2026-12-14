/** Համաժամեցման պահեստը (D1 + R2 wrangler-ով). ինչ կա արդեն, ինչ վերբեռնել, նյութի գրառում, checkpoint-ներ։ */

import { createHash, randomUUID } from "node:crypto";

import type { BridgeCategory } from "../../../../shared/telegram-bridge-contract";
import type { TelegramAdmin } from "../adapter";
import { cloudMediaObjectKey, type AuthorTally, type CloudLibrarySyncTarget, type PublisherPolicy, type SyncCheckpoint, type SyncMaterial, type SyncMediaUpload, type SyncRunMode } from "../cloud-sync";
import { cloudMaterialSyncState, materialWriteSql, type StagedMedia } from "./material-sql";
import { finishRun, listStoredMessageIds, loadStoredState, publishersVersion, recordAuthors, recordFailure, syncPublishers } from "./records";
import { BUCKET, executeSql, sql, wrangler } from "./wrangler";

export class WranglerCloudSyncTarget implements CloudLibrarySyncTarget {
  private readonly hashes = new Map<string, string>();
  private readonly published = new Map<string, string | null>();
  private readonly objectKeys = new Set<string>();
  private readonly checkpoints = new Map<string, SyncCheckpoint>();
  private readonly topicSignatures = new Map<string, string>();
  private readonly cursorRows = new Map<string, string>();
  private readonly stagedMedia = new Map<string, Map<number, StagedMedia>>();
  private pendingRun: { id: string; chatId: string; mode: SyncRunMode; dryRun: boolean } | null = null;

  private constructor(private readonly metadataOnly: boolean) {}

  static async create(options: { metadataOnly: boolean }) {
    const target = new WranglerCloudSyncTarget(options.metadataOnly);
    const [materials, media, cursors, topics] = await loadStoredState();
    for (const row of topics) target.topicSignatures.set(row.id, JSON.stringify([row.slug, row.title, row.default_sort, row.status, row.icon_color, row.icon_emoji_id, Boolean(row.is_general), row.telegram_message_count]));
    for (const row of cursors) target.cursorRows.set(`${row.chat_id}:${row.topic_id}`, `${row.phase}:${row.cursor ?? ""}`);
    for (const row of materials) {
      target.hashes.set(`${row.chat_id}:${row.message_id}`, row.content_hash);
      if (row.sync_state === "ready") target.published.set(`${row.chat_id}:${row.message_id}`, row.author_id);
    }
    for (const row of media) for (const key of [row.r2_key, row.thumbnail_r2_key]) if (key) target.objectKeys.add(key);
    for (const row of cursors) target.checkpoints.set(`${row.chat_id}:${row.topic_id}`, { cursor: row.cursor, complete: row.phase === "complete" });
    return target;
  }

  async beginRun(input: { chatId: string; mode: SyncRunMode; dryRun: boolean }) {
    const id = randomUUID();
    this.pendingRun = { id, ...input };
    return id;
  }

  async upsertSource(input: { chatId: string; topics: BridgeCategory[]; dryRun: boolean }) {
    if (input.dryRun) return;
    if (!this.pendingRun || this.pendingRun.chatId !== input.chatId) throw new Error("Sync run/source mismatch.");
    const title = process.env.TELEGRAM_CONTENT_TITLE?.trim() || "Հայ Առաքելական Սուրբ Եկեղեցի";
    await executeSql(`INSERT INTO library_sources(chat_id,title,source_type,is_forum,status,updated_at)
VALUES(${sql(input.chatId)},${sql(title)},'supergroup',1,'active',strftime('%Y-%m-%dT%H:%M:%fZ','now'))
ON CONFLICT(chat_id) DO UPDATE SET title=excluded.title,status='active',updated_at=excluded.updated_at;
INSERT INTO library_sync_runs(id,chat_id,mode,status,started_at)
VALUES(${sql(this.pendingRun.id)},${sql(input.chatId)},${sql(this.pendingRun.mode)},'running',strftime('%Y-%m-%dT%H:%M:%fZ','now'));`);
  }

  async upsertTopic(topic: BridgeCategory, dryRun: boolean) {
    if (dryRun || !topic.chatId || topic.topicId === null) return;
    // D1 bills row writes; most runs see no topic changes.
    const signature = JSON.stringify([topic.slug, topic.name, topic.defaultSort, topic.status, topic.iconColor, topic.iconEmojiId, topic.isGeneral, topic.messageCount]);
    if (this.topicSignatures.get(topic.id) === signature) return;
    this.topicSignatures.set(topic.id, signature);
    await executeSql(`INSERT INTO library_topics
(id,chat_id,topic_id,slug,title,default_sort,status,icon_color,icon_emoji_id,is_general,telegram_message_count,last_synced_at,updated_at)
VALUES(${sql(topic.id)},${sql(topic.chatId)},${topic.topicId},${sql(topic.slug)},${sql(topic.name)},${sql(topic.defaultSort)},${sql(topic.status)},${sql(topic.iconColor)},${sql(topic.iconEmojiId)},${topic.isGeneral ? 1 : 0},${sql(topic.messageCount)},strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'))
ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,default_sort=excluded.default_sort,status=excluded.status,
icon_color=excluded.icon_color,icon_emoji_id=excluded.icon_emoji_id,is_general=excluded.is_general,
telegram_message_count=excluded.telegram_message_count,last_synced_at=excluded.last_synced_at,updated_at=excluded.updated_at;`);
  }

  isCurrent(material: SyncMaterial) {
    const key = `${material.post.chatId}:${material.post.messageId}`;
    const storedHash = this.hashes.get(key);
    const unchanged = storedHash === material.contentHash || storedHash === material.legacyContentHash;
    const exists = (media: SyncMaterial["post"]["media"][number], thumbnail: boolean) =>
      this.objectKeys.has(cloudMediaObjectKey(material, media, thumbnail)) ||
      (unchanged && Boolean(storedHash) && this.objectKeys.has(cloudMediaObjectKey({ ...material, contentHash: storedHash! }, { ...media, sourceFileId: null }, thumbnail)));
    return !this.metadataOnly && !material.post.deleted && unchanged
      && this.published.has(key) && this.published.get(key) === (material.post.authorId ?? null)
      && material.post.media.every((media) => exists(media, false) && (!media.hasThumbnail || exists(media, true)));
  }

  async getCheckpoint(chatId: string, topicId: number) { return this.checkpoints.get(`${chatId}:${topicId}`) ?? null; }

  async stageMaterial(material: SyncMaterial, dryRun: boolean) {
    const key = `${material.post.chatId}:${material.post.messageId}`;
    const mediaToUpload = dryRun || this.metadataOnly ? [] : material.post.media.flatMap((media) => {
      const result: Array<{ mediaIndex: number; thumbnail: boolean }> = [];
      const original = cloudMediaObjectKey(material, media, false);
      if (!this.objectKeys.has(original)) result.push({ mediaIndex: media.index, thumbnail: false });
      if (media.hasThumbnail) {
        const thumbnail = cloudMediaObjectKey(material, media, true);
        if (!this.objectKeys.has(thumbnail)) result.push({ mediaIndex: media.index, thumbnail: true });
      }
      return result;
    });
    const state = new Map<number, StagedMedia>();
    for (const media of material.post.media) state.set(media.index, {
      original: this.objectKeys.has(cloudMediaObjectKey(material, media, false)) ? cloudMediaObjectKey(material, media, false) : null,
      thumbnail: media.hasThumbnail && this.objectKeys.has(cloudMediaObjectKey(material, media, true)) ? cloudMediaObjectKey(material, media, true) : null,
      sha256: null,
      originalUploaded: false,
    });
    this.stagedMedia.set(key, state);
    return { mediaToUpload };
  }

  async uploadMedia(media: SyncMediaUpload, dryRun: boolean) {
    if (dryRun || this.metadataOnly) return;
    const hash = createHash("sha256");
    async function* measured() { for await (const chunk of media.body) { hash.update(chunk); yield chunk; } }
    await wrangler([
      "r2", "object", "put", `${BUCKET}/${media.objectKey}`, "--remote", "--pipe", "--force",
      "--content-type", media.descriptor.mimeType ?? "application/octet-stream",
    ], measured());
    this.objectKeys.add(media.objectKey);
    const key = `${media.chatId}:${media.messageId}`;
    const item = this.stagedMedia.get(key)?.get(media.mediaIndex);
    if (!item) throw new Error("Media staging state missing.");
    if (media.thumbnail) item.thumbnail = media.objectKey;
    else { item.original = media.objectKey; item.sha256 = hash.digest("hex"); item.originalUploaded = true; }
  }

  async commitMaterial(material: SyncMaterial, dryRun: boolean) {
    if (dryRun) return;
    const post = material.post;
    const key = `${post.chatId}:${post.messageId}`;
    const mediaState = this.stagedMedia.get(key) ?? new Map();
    const state = cloudMaterialSyncState({
      deleted: post.deleted,
      metadataOnly: this.metadataOnly,
      requiredMediaCount: post.media.length,
      readyMediaCount: post.media.filter((media) => mediaState.get(media.index)?.original).length,
    });
    await executeSql(materialWriteSql(material, mediaState, state, this.pendingRun?.id));
    this.hashes.set(key, material.contentHash);
    if (state === "ready") this.published.set(key, post.authorId ?? null);
    else this.published.delete(key);
    this.stagedMedia.delete(key);
  }

  async recordFailure(input: { runId: string; chatId: string; messageId: number; mediaIndex: number | null; stage: "material" | "media"; code: string; retryable: boolean; dryRun: boolean }) {
    return recordFailure(input);
  }

  async saveCheckpoint(input: { chatId: string; topicId: number; cursor: string | null; complete: boolean; dryRun: boolean }) {
    if (input.dryRun) return;
    const complete = this.metadataOnly ? false : input.complete;
    const phase = this.metadataOnly ? "media" : complete ? "complete" : "history";
    const key = `${input.chatId}:${input.topicId}`;
    const row = `${phase}:${input.cursor ?? ""}`;
    if (this.cursorRows.get(key) === row) { this.checkpoints.set(key, { cursor: input.cursor, complete }); return; }
    this.cursorRows.set(key, row);
    await executeSql(`INSERT INTO library_sync_cursors(chat_id,topic_id,phase,cursor,updated_at)
VALUES(${sql(input.chatId)},${input.topicId},${sql(phase)},${sql(input.cursor)},strftime('%Y-%m-%dT%H:%M:%fZ','now'))
ON CONFLICT(chat_id,topic_id) DO UPDATE SET phase=excluded.phase,cursor=excluded.cursor,updated_at=excluded.updated_at;`);
    this.checkpoints.set(`${input.chatId}:${input.topicId}`, { cursor: input.cursor, complete });
  }

  async finishRun(input: { runId: string; status: "complete" | "failed" | "cancelled"; dryRun: boolean }) {
    return finishRun(input);
  }

  async syncPublishers(input: { chatId: string; admins: TelegramAdmin[] | null; dryRun: boolean }): Promise<PublisherPolicy> {
    return syncPublishers(input);
  }

  async recordAuthors(input: { chatId: string; authors: AuthorTally[]; dryRun: boolean }) {
    return recordAuthors(input);
  }

  async markDeleted(input: { chatId: string; messageIds: number[]; dryRun: boolean }) {
    const ids = input.messageIds.filter((id) => Number.isSafeInteger(id) && id > 0);
    if (input.dryRun || ids.length === 0) return;
    const list = ids.join(",");
    await executeSql(`UPDATE library_materials SET sync_state='deleted',deleted_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE chat_id=${sql(input.chatId)} AND sync_state<>'deleted' AND (message_id IN (${list})
OR EXISTS (SELECT 1 FROM json_each(constituent_message_ids_json) WHERE CAST(value AS INTEGER) IN (${list})));`);
    for (const id of ids) this.published.delete(`${input.chatId}:${id}`);
  }

  /** Changes whenever the admin page allows or blocks someone; the watcher re-syncs on change. */
  async publishersVersion(chatId: string) {
    return publishersVersion(chatId);
  }

  async listStoredMessageIds(chatId: string) {
    return listStoredMessageIds(chatId);
  }
}

// Ինչ է անում այս ֆայլը. պահեստի (`CloudLibrarySyncTarget`) իրականացումը. բեռնում է արդեն պահվածը, որոշում ինչ վերբեռնել R2,
// գրում նյութերը և checkpoint-ները D1-ում։ Կանչվում է `wrangler-cloud-target.ts` մուտքի միջոցով (`cloud-import.ts`, թեստեր)։
