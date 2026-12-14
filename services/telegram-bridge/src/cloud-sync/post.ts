/** Մեկ գրառման համաժամեցումը. հեղինակի թույլտվություն, նյութ, ֆայլեր, սխալների գրանցում։ */

import type { BridgeCategory } from "../../../../shared/telegram-bridge-contract";
import type { TelegramAdapter, TelegramAdmin, TelegramPost } from "../adapter";
import { cloudMediaObjectKey, failureCode, telegramMaterialContentHash } from "./hash";
import type { AuthorTally, CloudLibrarySyncTarget, PublisherPolicy, SyncMaterial } from "./types";

/**
 * Admins, allowed users and anonymous admins (posting as the group itself) publish. Any member can
 * post "as" their own channel, so a channel author publishes only once it is explicitly allowed.
 */
export function mayPublish(policy: PublisherPolicy | null, chatId: string, authorId: string | null | undefined) {
  if (!policy) return true;
  if (authorId && policy.blocked.has(authorId)) return false;
  if (!authorId || authorId === chatId) return true;
  return policy.allowed.has(authorId);
}

export type SyncContext = {
  adapter: TelegramAdapter;
  target: CloudLibrarySyncTarget;
  chatId: string;
  runId: string;
  dryRun: boolean;
  policy: PublisherPolicy | null;
  authors: Map<string, AuthorTally>;
  signal: AbortSignal;
};

export async function loadPolicy(adapter: TelegramAdapter, target: CloudLibrarySyncTarget, chatId: string, dryRun: boolean, signal: AbortSignal) {
  if (!target.syncPublishers) return null;
  let admins: TelegramAdmin[] | null = null;
  if (adapter.listAdmins) {
    try { admins = await adapter.listAdmins(chatId, signal); } catch (error) { if (signal.aborted) throw error; }
  }
  return target.syncPublishers({ chatId, admins, dryRun });
}

function tallyAuthor(context: SyncContext, post: TelegramPost, withheld: boolean) {
  if (!post.authorId || post.authorId === context.chatId) return;
  const tally = context.authors.get(post.authorId) ?? { userId: post.authorId, displayName: post.authorName ?? "", posts: 0, withheld: 0, lastPostAt: null };
  tally.posts += 1;
  if (withheld) tally.withheld += 1;
  if (post.authorName) tally.displayName = post.authorName;
  if (post.publishedAt && (!tally.lastPostAt || post.publishedAt > tally.lastPostAt)) tally.lastPostAt = post.publishedAt;
  context.authors.set(post.authorId, tally);
}

/** Stages, uploads media for, and commits one post; withholds it if its author may not publish. Returns false on failure. */
export async function syncPost(context: SyncContext, post: TelegramPost, topic: BridgeCategory) {
  const { adapter, target, runId, dryRun, signal } = context;
  const allowed = mayPublish(context.policy, context.chatId, post.authorId);
  tallyAuthor(context, post, !allowed);
  if (!allowed) {
    await target.markDeleted?.({ chatId: post.chatId, messageIds: [post.messageId], dryRun });
    return true;
  }
  let ok = true;
  const contentHash = await telegramMaterialContentHash(post);
  const material: SyncMaterial = {
    post, topic, contentHash, legacyContentHash: await telegramMaterialContentHash(post, true),
    sourceRevision: post.editedAt ?? post.publishedAt ?? `${post.messageId}`,
  };
  if (target.isCurrent?.(material)) return true;
  try {
    const staged = await target.stageMaterial(material, dryRun);
    for (const asset of staged.mediaToUpload) {
      try {
        const descriptor = await adapter.getMediaDescriptor(post.chatId, post.messageId, asset.mediaIndex, signal, asset.thumbnail);
        if (!descriptor) throw new Error("MediaUnavailable");
        if (descriptor.sizeBytes === null || descriptor.sizeBytes <= 0) throw new Error("MediaSizeUnavailable");
        const end = descriptor.sizeBytes - 1;
        await target.uploadMedia({
          chatId: post.chatId,
          messageId: post.messageId,
          mediaIndex: asset.mediaIndex,
          thumbnail: asset.thumbnail,
          objectKey: cloudMediaObjectKey(material, descriptor, asset.thumbnail),
          descriptor,
          body: adapter.streamMedia({
            chatId: post.chatId, messageId: post.messageId, mediaIndex: asset.mediaIndex,
            start: 0, end, thumbnail: asset.thumbnail, signal,
          }),
        }, dryRun);
      } catch (error) {
        if (signal.aborted) throw error;
        ok = false;
        await target.recordFailure({
          runId, chatId: post.chatId, messageId: post.messageId,
          mediaIndex: asset.thumbnail ? -(asset.mediaIndex + 1) : asset.mediaIndex,
          stage: "media", code: failureCode(error), retryable: true, dryRun,
        });
      }
    }
    await target.commitMaterial(material, dryRun);
  } catch (error) {
    if (signal.aborted) throw error;
    ok = false;
    await target.recordFailure({
      runId, chatId: post.chatId, messageId: post.messageId, mediaIndex: null,
      stage: "material", code: failureCode(error), retryable: true, dryRun,
    });
  }
  return ok;
}

// Ինչ է անում այս ֆայլը. որոշում է՝ հեղինակը կարո՞ղ է հրապարակել, հաշվում է հեղինակների գրառումները և համաժամեցնում մեկ գրառում
// (նյութ + ֆայլեր, սխալները՝ `recordFailure`)։ Կանչում է `run.ts`-ը, `mayPublish`-ը՝ նաև `cloud-sync.ts` մուտքի միջոցով։
