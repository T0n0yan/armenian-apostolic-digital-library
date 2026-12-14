/** Համաժամեցման տիպերը. պահեստի (D1/R2) սահմանը, նյութը, ֆայլի վերբեռնումը, կարգավորումները։ */

import type { BridgeCategory, BridgeMedia } from "../../../../shared/telegram-bridge-contract";
import type { ContentChange, TelegramAdapter, TelegramAdmin, TelegramPost } from "../adapter";

export type SyncCheckpoint = { cursor: string | null; complete: boolean };
export type SyncRunMode = "dry-run" | "historical" | "incremental" | "reconcile";

export type SyncMaterial = {
  post: TelegramPost;
  topic: BridgeCategory;
  contentHash: string;
  legacyContentHash?: string;
  sourceRevision: string;
};

export type SyncMediaUpload = {
  chatId: string;
  messageId: number;
  mediaIndex: number;
  thumbnail: boolean;
  objectKey: string;
  descriptor: BridgeMedia;
  body: AsyncIterable<Uint8Array>;
};

/**
 * Storage boundary used by the importer. Implementations may use D1 and R2,
 * but public content bytes must never be persisted by the Bridge itself.
 */
export interface CloudLibrarySyncTarget {
  beginRun(input: { chatId: string; mode: SyncRunMode; dryRun: boolean }): Promise<string>;
  upsertSource(input: { chatId: string; topics: BridgeCategory[]; dryRun: boolean }): Promise<void>;
  upsertTopic(topic: BridgeCategory, dryRun: boolean): Promise<void>;
  getCheckpoint(chatId: string, topicId: number): Promise<SyncCheckpoint | null>;
  /** True when the stored copy is already identical and public, so the post needs no writes. */
  isCurrent?(material: SyncMaterial): boolean;
  stageMaterial(material: SyncMaterial, dryRun: boolean): Promise<{
    mediaToUpload: Array<{ mediaIndex: number; thumbnail: boolean }>;
  }>;
  uploadMedia(media: SyncMediaUpload, dryRun: boolean): Promise<void>;
  commitMaterial(material: SyncMaterial, dryRun: boolean): Promise<void>;
  recordFailure(input: {
    runId: string; chatId: string; messageId: number; mediaIndex: number | null;
    stage: "material" | "media"; code: string; retryable: boolean; dryRun: boolean;
  }): Promise<void>;
  saveCheckpoint(input: { chatId: string; topicId: number; cursor: string | null; complete: boolean; dryRun: boolean }): Promise<void>;
  finishRun(input: { runId: string; status: "complete" | "failed" | "cancelled"; dryRun: boolean }): Promise<void>;
  /**
   * Mirrors the chat's current Telegram admins (null when unavailable) and returns who may publish.
   * Optional so simple targets (tests, dry runs) can publish everything.
   */
  syncPublishers?(input: { chatId: string; admins: TelegramAdmin[] | null; dryRun: boolean }): Promise<PublisherPolicy>;
  recordAuthors?(input: { chatId: string; authors: AuthorTally[]; dryRun: boolean }): Promise<void>;
  /** Takes materials off the public site (deleted in Telegram, or withheld because of the author). */
  markDeleted?(input: { chatId: string; messageIds: number[]; dryRun: boolean }): Promise<void>;
  /** Public material IDs currently stored for a chat, to find posts deleted while sync was offline. */
  listStoredMessageIds?(chatId: string): Promise<number[]>;
}

export type PublisherPolicy = { allowed: Set<string>; blocked: Set<string> };
export type AuthorTally = { userId: string; displayName: string; posts: number; withheld: number; lastPostAt: string | null };

export type CloudSyncOptions = {
  adapter: TelegramAdapter;
  target: CloudLibrarySyncTarget;
  chatId: string;
  mode: SyncRunMode;
  dryRun?: boolean;
  pageSize?: number;
  maximumMaterials?: number;
  signal: AbortSignal;
};

export type ChangeSyncOptions = {
  adapter: TelegramAdapter;
  target: CloudLibrarySyncTarget;
  chatId: string;
  changes: ContentChange[];
  signal: AbortSignal;
};

// Ինչ է անում այս ֆայլը. նկարագրում է, թե ինչ է պետք համաժամեցմանը պահեստից (`CloudLibrarySyncTarget`) և ինչ կարգավորումներ ունի։
// Կանչում են `hash.ts`, `post.ts`, `run.ts` ֆայլերը և `cloud-sync.ts` մուտքի միջոցով `wrangler-cloud-target.ts`-ը և թեստերը։
