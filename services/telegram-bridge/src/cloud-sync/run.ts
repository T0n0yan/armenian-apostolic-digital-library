/** Ամբողջ համաժամեցումը (թեմաներ, էջեր, checkpoint, ջնջվածներ) և կենդանի փոփոխությունների կիրառումը։ */

import { loadPolicy, syncPost, type SyncContext } from "./post";
import type { ChangeSyncOptions, CloudSyncOptions } from "./types";

/** Մեկ անգամից այսքանից շատ գրառում չի ջնջվում (և գրադարանի մեկ քառորդից ավելին). ավելի հավանական է, որ Telegram-ը կիսատ է պատասխանել։ */
const SAFE_DELETIONS = 20;

export async function syncTelegramLibrary(options: CloudSyncOptions) {
  const dryRun = options.dryRun ?? options.mode === "dry-run";
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 50));
  const maximumMaterials = Math.min(100_000, Math.max(1, options.maximumMaterials ?? 10_000));
  const runId = await options.target.beginRun({ chatId: options.chatId, mode: options.mode, dryRun });
  let seen = 0;
  let failed = false;
  let walkedEverything = true;
  const seenMessageIds = new Set<number>();
  try {
    options.signal.throwIfAborted();
    const topics = (await options.adapter.listTopics({ refresh: true, signal: options.signal }))
      .filter((topic) => topic.chatId === options.chatId && !topic.isGeneral && topic.topicId !== null);
    await options.target.upsertSource({ chatId: options.chatId, topics, dryRun });
    // Խմբում թեմաները անջատված են կամ Telegram-ը դատարկ է պատասխանել. առանց սրա ամբողջ գրադարանը կնշվեր ջնջված։
    if (topics.length === 0) throw new Error("NoTopics");
    const context: SyncContext = {
      adapter: options.adapter, target: options.target, chatId: options.chatId, runId, dryRun,
      policy: await loadPolicy(options.adapter, options.target, options.chatId, dryRun, options.signal),
      authors: new Map(), signal: options.signal,
    };
    for (const topic of topics) {
      options.signal.throwIfAborted();
      await options.target.upsertTopic(topic, dryRun);
      const checkpoint = await options.target.getCheckpoint(options.chatId, topic.topicId!);
      if (checkpoint?.complete && options.mode === "historical") { walkedEverything = false; continue; }
      // A reconcile always walks the whole topic so edits and deletions anywhere are found.
      let cursor = options.mode === "reconcile" ? null : checkpoint?.cursor ?? null;
      if (cursor !== null) walkedEverything = false;
      const cursors = new Set<string | null>();
      while (seen < maximumMaterials) {
        options.signal.throwIfAborted();
        if (cursors.has(cursor)) throw new Error("RepeatedCursor");
        cursors.add(cursor);
        const page = await options.adapter.listHistory({
          chatId: options.chatId, topicId: topic.topicId!, cursor, limit: pageSize, signal: options.signal,
        });
        for (const post of page.posts) {
          if (seen >= maximumMaterials) break;
          seen += 1;
          for (const id of post.constituentMessageIds.length ? post.constituentMessageIds : [post.messageId]) seenMessageIds.add(id);
          if (!(await syncPost(context, post, topic))) failed = true;
        }
        cursor = page.nextCursor;
        const complete = cursor === null;
        await options.target.saveCheckpoint({
          chatId: options.chatId, topicId: topic.topicId!, cursor, complete, dryRun,
        });
        if (complete || seen >= maximumMaterials) break;
      }
      if (seen >= maximumMaterials) { walkedEverything = false; break; }
    }
    // Posts deleted while sync was offline: stored publicly but absent from a complete walk.
    if (options.mode === "reconcile" && walkedEverything && !failed && options.target.listStoredMessageIds && options.target.markDeleted) {
      const stored = await options.target.listStoredMessageIds(options.chatId);
      const missing = stored.filter((id) => !seenMessageIds.has(id));
      if (missing.length > Math.max(SAFE_DELETIONS, stored.length / 4)) throw new Error(`TooManyMissing: ${missing.length}/${stored.length}`);
      if (missing.length > 0) await options.target.markDeleted({ chatId: options.chatId, messageIds: missing, dryRun });
    }
    await options.target.recordAuthors?.({ chatId: options.chatId, authors: [...context.authors.values()], dryRun });
    await options.target.finishRun({ runId, status: failed ? "failed" : "complete", dryRun });
    return { runId, materialsSeen: seen, failed };
  } catch (error) {
    await options.target.finishRun({
      runId, status: options.signal.aborted ? "cancelled" : "failed", dryRun,
    });
    throw error;
  }
}

/** Applies a batch of live Telegram changes (new, edited, deleted messages) to the cloud library. */
export async function syncTelegramChanges(options: ChangeSyncOptions) {
  const changes = options.changes.filter((change) => change.chatId === options.chatId);
  const deleted = [...new Set(changes.filter((change) => change.kind === "deleted").flatMap((change) => change.messageIds))];
  const updated = [...new Set(changes.filter((change) => change.kind !== "deleted").flatMap((change) => change.messageIds))]
    .filter((id) => !deleted.includes(id));
  if (deleted.length === 0 && updated.length === 0) return { runId: null, synced: 0, failed: false };
  const runId = await options.target.beginRun({ chatId: options.chatId, mode: "incremental", dryRun: false });
  let failed = false;
  let synced = 0;
  try {
    const topics = (await options.adapter.listTopics({ refresh: true, signal: options.signal }))
      .filter((topic) => topic.chatId === options.chatId && !topic.isGeneral && topic.topicId !== null);
    await options.target.upsertSource({ chatId: options.chatId, topics, dryRun: false });
    const context: SyncContext = {
      adapter: options.adapter, target: options.target, chatId: options.chatId, runId, dryRun: false,
      policy: await loadPolicy(options.adapter, options.target, options.chatId, false, options.signal),
      authors: new Map(), signal: options.signal,
    };
    if (deleted.length > 0) await options.target.markDeleted?.({ chatId: options.chatId, messageIds: deleted, dryRun: false });
    const handled = new Set<number>();
    for (const messageId of updated) {
      options.signal.throwIfAborted();
      if (handled.has(messageId)) continue;
      const post = await options.adapter.getPost(options.chatId, messageId, options.signal);
      if (!post) continue;
      for (const id of post.constituentMessageIds) handled.add(id);
      const topic = topics.find((item) => item.topicId === (post.topicId ?? post.forumTopicId));
      // Messages outside a content topic (General, service messages) are not library material.
      if (!topic) continue;
      await options.target.upsertTopic(topic, false);
      if (!(await syncPost(context, post, topic))) failed = true;
      synced += 1;
    }
    await options.target.recordAuthors?.({ chatId: options.chatId, authors: [...context.authors.values()], dryRun: false });
    await options.target.finishRun({ runId, status: failed ? "failed" : "complete", dryRun: false });
    return { runId, synced, failed };
  } catch (error) {
    await options.target.finishRun({ runId, status: options.signal.aborted ? "cancelled" : "failed", dryRun: false });
    throw error;
  }
}

// Ինչ է անում այս ֆայլը. անցնում է Telegram-ի թեմաներով և էջերով (checkpoint-ով), համաժամեցնում գրառումները, գտնում ջնջվածները,
// և կիրառում կենդանի փոփոխությունները։ Կանչվում է `cloud-sync.ts` մուտքի միջոցով (`cloud-import.ts`, թեստեր)։
