import assert from "node:assert/strict";
import test from "node:test";

import { floodWaitSeconds, probeUnknownMediaSize, teleprotoDownloadParameters } from "../services/telegram-bridge/src/gramjs-adapter";
import { activeContentChatIds, readBridgeConfig } from "../services/telegram-bridge/src/config";
import { MockTelegramAdapter, MOCK_CHAT_ID, MOCK_TELEGRAM_POSTS } from "../services/telegram-bridge/src/mock-adapter";
import { cloudMediaObjectKey, syncTelegramLibrary, telegramMaterialContentHash, type CloudLibrarySyncTarget, type SyncMaterial, type SyncMediaUpload } from "../services/telegram-bridge/src/cloud-sync";
import { cloudMaterialSyncState } from "../services/telegram-bridge/src/wrangler-cloud-target";
import type { BridgeCategory } from "../shared/telegram-bridge-contract";

class MemorySyncTarget implements CloudLibrarySyncTarget {
  readonly materials = new Map<string, string>();
  readonly media = new Set<string>();
  readonly checkpoints = new Map<string, { cursor: string | null; complete: boolean }>();
  readonly failures: string[] = [];
  readonly writes: string[] = [];
  runs = 0;

  async beginRun({ dryRun }: { chatId: string; mode: "dry-run" | "historical" | "incremental" | "reconcile"; dryRun: boolean }) {
    if (!dryRun) this.runs += 1;
    return `run-${this.runs}`;
  }
  async upsertSource({ dryRun }: { chatId: string; topics: BridgeCategory[]; dryRun: boolean }) { if (!dryRun) this.writes.push("source"); }
  async upsertTopic(topic: BridgeCategory, dryRun: boolean) { if (!dryRun) this.writes.push(`topic:${topic.id}`); }
  async getCheckpoint(chatId: string, topicId: number) { return this.checkpoints.get(`${chatId}:${topicId}`) ?? null; }
  async stageMaterial(material: SyncMaterial, dryRun: boolean) {
    const key = `${material.post.chatId}:${material.post.messageId}`;
    const unchanged = this.materials.get(key) === material.contentHash;
    return { mediaToUpload: dryRun || unchanged ? [] : material.post.media.flatMap((media) => {
      const assets = [{ mediaIndex: media.index, thumbnail: false }];
      if (media.hasThumbnail) assets.push({ mediaIndex: media.index, thumbnail: true });
      return assets.filter((asset) => !this.media.has(cloudMediaObjectKey(material, media, asset.thumbnail)));
    }) };
  }
  async uploadMedia(media: SyncMediaUpload, dryRun: boolean) {
    if (dryRun) return;
    let bytes = 0;
    for await (const chunk of media.body) bytes += chunk.byteLength;
    assert.ok(bytes > 0);
    this.media.add(media.objectKey);
    this.writes.push(`media:${media.objectKey}`);
  }
  async commitMaterial(material: SyncMaterial, dryRun: boolean) {
    if (dryRun) return;
    this.materials.set(`${material.post.chatId}:${material.post.messageId}`, material.contentHash);
    this.writes.push(`material:${material.post.messageId}`);
  }
  async recordFailure(input: { code: string; dryRun: boolean }) { if (!input.dryRun) this.failures.push(input.code); }
  async saveCheckpoint(input: { chatId: string; topicId: number; cursor: string | null; complete: boolean; dryRun: boolean }) {
    if (!input.dryRun) this.checkpoints.set(`${input.chatId}:${input.topicId}`, { cursor: input.cursor, complete: input.complete });
  }
  async finishRun() {}
}

test("cloud importer is deterministic, idempotent, resumable and dry-run safe", async () => {
  const adapter = new MockTelegramAdapter();
  const target = new MemorySyncTarget();
  const base = { adapter, target, chatId: MOCK_CHAT_ID, signal: new AbortController().signal };
  const first = await syncTelegramLibrary({ ...base, mode: "incremental", pageSize: 4 });
  assert.equal(first.failed, false);
  assert.equal(target.materials.size, MOCK_TELEGRAM_POSTS.filter((post) => !post.deleted).length);
  const mediaCount = target.media.size;
  const mediaWrites = target.writes.filter((item) => item.startsWith("media:")).length;
  assert.equal(mediaWrites, mediaCount);
  assert.ok([...target.checkpoints.values()].some((checkpoint) => checkpoint.complete));

  await syncTelegramLibrary({ ...base, mode: "incremental", pageSize: 3 });
  assert.equal(target.materials.size, MOCK_TELEGRAM_POSTS.filter((post) => !post.deleted).length);
  assert.equal(target.media.size, mediaCount);
  assert.equal(target.writes.filter((item) => item.startsWith("media:")).length, mediaWrites,
    "unchanged media must not be uploaded twice");

  const dryTarget = new MemorySyncTarget();
  const dry = await syncTelegramLibrary({ ...base, target: dryTarget, mode: "dry-run", maximumMaterials: 5 });
  assert.equal(dry.materialsSeen, 5);
  assert.equal(dryTarget.materials.size, 0);
  assert.equal(dryTarget.media.size, 0);
  assert.deepEqual(dryTarget.writes, []);

  const post = MOCK_TELEGRAM_POSTS.find((item) => item.messageId === 102)!;
  const originalHash = await telegramMaterialContentHash(post);
  const editedHash = await telegramMaterialContentHash({ ...post, editedAt: "2026-10-17T00:00:00.000Z", contentText: `${post.contentText} edit` });
  assert.notEqual(originalHash, editedHash);
  assert.notEqual(
    cloudMediaObjectKey({ post, contentHash: originalHash }, { ...post.media[0]!, index: 0 }),
    cloudMediaObjectKey({ post, contentHash: editedHash }, { ...post.media[0]!, index: 0 }),
  );
});

test("cloud importer preserves metadata but does not publish material with unavailable required media", async () => {
  class PartiallyUnavailableAdapter extends MockTelegramAdapter {
    override async getMediaDescriptor(
      chatId: string,
      messageId: number,
      mediaIndex: number,
      signal: AbortSignal,
      thumbnail = false,
    ) {
      if (messageId === 103 && mediaIndex === 1 && !thumbnail) return null;
      return super.getMediaDescriptor(chatId, messageId, mediaIndex, signal, thumbnail);
    }
  }
  const target = new MemorySyncTarget();
  const result = await syncTelegramLibrary({
    adapter: new PartiallyUnavailableAdapter(),
    target,
    chatId: MOCK_CHAT_ID,
    mode: "incremental",
    signal: new AbortController().signal,
  });
  assert.equal(result.failed, true);
  assert.ok(target.materials.has(`${MOCK_CHAT_ID}:103`), "partial albums must retain their metadata and available media");
  assert.ok(target.failures.includes("media-unavailable"));
  assert.equal(cloudMaterialSyncState({ deleted: false, metadataOnly: false, requiredMediaCount: 4, readyMediaCount: 3 }), "pending_media");
  assert.equal(cloudMaterialSyncState({ deleted: false, metadataOnly: false, requiredMediaCount: 4, readyMediaCount: 4 }), "ready");
  assert.equal(cloudMaterialSyncState({ deleted: false, metadataOnly: false, requiredMediaCount: 0, readyMediaCount: 0 }), "ready");
  assert.equal(cloudMaterialSyncState({ deleted: false, metadataOnly: true, requiredMediaCount: 0, readyMediaCount: 0 }), "pending_media");
});

test("Teleproto media plan aligns arbitrary browser ranges and preserves the source DC", () => {
  const plan = teleprotoDownloadParameters(100, 700_099, 4);
  assert.equal(plan.limit, 700_100);
  assert.equal(plan.requestSize, 512 * 1024);
  assert.equal(plan.offset.toString(), "0");
  assert.equal(plan.leadingBytesToSkip, 100);
  assert.equal(plan.dcId, 4);

  const seek = teleprotoDownloadParameters(13_508_608, 13_574_143, 2);
  assert.equal(Number(seek.offset.toString()) % seek.requestSize, 0);
  assert.equal(Number(seek.offset.toString()) + seek.leadingBytesToSkip, 13_508_608);
});

test("Telegram FLOOD_WAIT during media download is recognised so the sync waits instead of crashing", () => {
  assert.equal(floodWaitSeconds({ code: 420, errorMessage: "FLOOD_WAIT_4", seconds: 4 }), 4);
  assert.equal(floodWaitSeconds({ errorMessage: "FLOOD_WAIT_17" }), 17);
  assert.equal(floodWaitSeconds({ errorMessage: "FILE_REFERENCE_EXPIRED" }), null);
  assert.equal(floodWaitSeconds(new Error("FLOOD_WAIT_4")), null);
  assert.equal(floodWaitSeconds(null), null);
});

test("unknown Telegram media size probing is bounded and does not buffer the whole file", async () => {
  const chunkSize = 512;
  const fileSize = 2_345;
  const offsets: number[] = [];
  const size = await probeUnknownMediaSize(async (offset) => {
    offsets.push(offset);
    return Math.max(0, Math.min(chunkSize, fileSize - offset));
  }, chunkSize, 16 * chunkSize);
  assert.equal(size, fileSize);
  assert.ok(offsets.length < Math.ceil(fileSize / chunkSize), "probing should locate the tail without reading every chunk");
  assert.ok(offsets.every((offset) => offset % chunkSize === 0));
});

test("Համաժամեցման կարգավորումները. գաղտնաբառ պետք չէ, խմբի id-ները ստուգվում են", () => {
  const base = {
    TELEGRAM_BRIDGE_ADAPTER: "mock",
    TELEGRAM_ALLOWED_CHAT_IDS: MOCK_CHAT_ID,
  } satisfies NodeJS.ProcessEnv;
  // Առանց TELEGRAM_BRIDGE_SHARED_SECRET-ի (Bridge սերվերը ջնջված է)։
  const config = readBridgeConfig(base);
  assert.equal(config.contentChatId, MOCK_CHAT_ID);
  assert.deepEqual(Object.keys(config).sort(), ["adapter", "allowedChatIds", "apiHash", "apiId", "contentChatId", "session"]);
  assert.throws(
    () => readBridgeConfig({ ...base, TELEGRAM_ALLOWED_CHAT_IDS: `${MOCK_CHAT_ID},not-a-chat` }),
    /invalid Telegram chat ID/u,
  );
  const secondaryChatId = "-100901";
  const selectedSource = readBridgeConfig({
    ...base,
    TELEGRAM_ALLOWED_CHAT_IDS: `${MOCK_CHAT_ID},${secondaryChatId}`,
    TELEGRAM_CONTENT_CHAT_ID: secondaryChatId,
  });
  assert.deepEqual(selectedSource.allowedChatIds, [MOCK_CHAT_ID, secondaryChatId]);
  assert.equal(selectedSource.contentChatId, secondaryChatId);
  assert.deepEqual(activeContentChatIds(selectedSource), [secondaryChatId]);
  assert.throws(
    () => readBridgeConfig({ ...base, TELEGRAM_ALLOWED_CHAT_IDS: `${MOCK_CHAT_ID},${secondaryChatId}` }),
    /TELEGRAM_CONTENT_CHAT_ID is required/u,
  );
  assert.throws(
    () => readBridgeConfig({ ...base, TELEGRAM_CONTENT_CHAT_ID: secondaryChatId }),
    /must be included/u,
  );
  assert.throws(() => readBridgeConfig({ ...base, TELEGRAM_ALLOWED_CHAT_IDS: "" }), /TELEGRAM_ALLOWED_CHAT_IDS is required/u);
  assert.throws(() => readBridgeConfig({ ...base, TELEGRAM_BRIDGE_ADAPTER: "gramjs" }), /Teleproto requires/u);
});

// Ինչ է անում այս ֆայլը. ստուգում է Telegram-ից համաժամեցումը (cloud-sync). ներմուծում, մեդիայի ներբեռնում,
// FLOOD_WAIT և կարգավորումները։ Աշխատում է `pnpm test`-ով (scripts/check.sh)։
