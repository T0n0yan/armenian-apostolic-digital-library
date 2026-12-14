/** Wrangler-ով D1-ի գրառումներ, որոնք պահեստի վիճակից կախված չեն. սխալներ, հրապարակողներ, հեղինակներ, վիճակագրություն։ */

import type { TelegramAdmin } from "../adapter";
import type { AuthorTally, PublisherPolicy } from "../cloud-sync";
import { executeSql, query, sql } from "./wrangler";

type ExistingMaterial = { chat_id: string; message_id: number; content_hash: string; sync_state: string; author_id: string | null };
type ExistingMedia = { r2_key: string | null; thumbnail_r2_key: string | null };
type CursorRow = { chat_id: string; topic_id: number; cursor: string | null; phase: string };

/** Ինչ կա արդեն պահված (նյութեր, պատրաստ ֆայլեր, cursor-ներ, թեմաներ)՝ պահեստը ստեղծելիս մեկ անգամ։ */
export function loadStoredState() {
  return Promise.all([
    query<ExistingMaterial>("SELECT chat_id,message_id,content_hash,sync_state,author_id FROM library_materials"),
    query<ExistingMedia>("SELECT r2_key,thumbnail_r2_key FROM library_media WHERE status='ready'"),
    query<CursorRow>("SELECT chat_id,topic_id,cursor,phase FROM library_sync_cursors"),
    query<{ id: string; slug: string; title: string; default_sort: string; status: string; icon_color: number | null; icon_emoji_id: string | null; is_general: number; telegram_message_count: number | null }>(
      "SELECT id,slug,title,default_sort,status,icon_color,icon_emoji_id,is_general,telegram_message_count FROM library_topics",
    ),
  ]);
}

export async function recordFailure(input: { runId: string; chatId: string; messageId: number; mediaIndex: number | null; stage: "material" | "media"; code: string; retryable: boolean; dryRun: boolean }) {
  if (input.dryRun) return;
  const sameMedia = input.mediaIndex === null ? "media_index IS NULL" : `media_index=${input.mediaIndex}`;
  await executeSql(`UPDATE library_sync_failures
SET status='resolved',resolved_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE chat_id=${sql(input.chatId)} AND message_id=${input.messageId} AND ${sameMedia}
AND stage=${sql(input.stage)} AND status='pending';
INSERT INTO library_sync_failures(run_id,chat_id,message_id,media_index,stage,error_code,retryable,created_at)
VALUES(${sql(input.runId)},${sql(input.chatId)},${input.messageId},${sql(input.mediaIndex)},${sql(input.stage)},${sql(input.code)},${input.retryable ? 1 : 0},strftime('%Y-%m-%dT%H:%M:%fZ','now'))
ON CONFLICT(run_id,chat_id,message_id,media_index,stage) DO UPDATE SET error_code=excluded.error_code,attempt_count=library_sync_failures.attempt_count+1;
UPDATE library_sync_runs SET failures=failures+1 WHERE id=${sql(input.runId)};`);
}

export async function finishRun(input: { runId: string; status: "complete" | "failed" | "cancelled"; dryRun: boolean }) {
  if (input.dryRun) return;
  await executeSql(`UPDATE library_sync_runs SET status=${sql(input.status)},completed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=${sql(input.runId)};`);
}

export async function syncPublishers(input: { chatId: string; admins: TelegramAdmin[] | null; dryRun: boolean }): Promise<PublisherPolicy> {
  const existing = await query<{ telegram_user_id: string; display_name: string; username: string | null; source: string; status: string }>(
    `SELECT telegram_user_id,display_name,username,source,status FROM library_publishers WHERE chat_id=${sql(input.chatId)}`,
  );
  const mirrored = existing.filter((row) => row.source === "telegram_admin");
  const unchanged = input.admins !== null
    && mirrored.length === input.admins.length
    && input.admins.every((admin) => mirrored.some((row) => row.telegram_user_id === admin.userId && row.display_name === admin.displayName && row.username === admin.username));
  if (input.admins && !input.dryRun && !unchanged) {
    // Mirror Telegram admins: add current ones, drop former ones (manual rows are left alone).
    const ids = input.admins.map((admin) => sql(admin.userId)).join(",");
    await executeSql(`${input.admins.map((admin) => `INSERT INTO library_publishers(chat_id,telegram_user_id,display_name,username,source,status,updated_at)
VALUES(${sql(input.chatId)},${sql(admin.userId)},${sql(admin.displayName)},${sql(admin.username)},'telegram_admin','allowed',strftime('%Y-%m-%dT%H:%M:%fZ','now'))
ON CONFLICT(chat_id,telegram_user_id) DO UPDATE SET display_name=excluded.display_name,username=excluded.username,
source=CASE WHEN library_publishers.source='manual' AND library_publishers.status='blocked' THEN 'manual' ELSE 'telegram_admin' END,
updated_at=excluded.updated_at;`).join("\n")}
DELETE FROM library_publishers WHERE chat_id=${sql(input.chatId)} AND source='telegram_admin'${ids ? ` AND telegram_user_id NOT IN (${ids})` : ""};`);
  }
  const rows = unchanged ? existing : await query<{ telegram_user_id: string; status: string }>(
    `SELECT telegram_user_id,status FROM library_publishers WHERE chat_id=${sql(input.chatId)}`,
  );
  return {
    allowed: new Set(rows.filter((row) => row.status === "allowed").map((row) => row.telegram_user_id)),
    blocked: new Set(rows.filter((row) => row.status === "blocked").map((row) => row.telegram_user_id)),
  };
}

export async function recordAuthors(input: { chatId: string; authors: AuthorTally[]; dryRun: boolean }) {
  if (input.dryRun || input.authors.length === 0) return;
  const known = await query<{ telegram_user_id: string; display_name: string; post_count: number; withheld_count: number; last_post_at: string | null }>(
    `SELECT telegram_user_id,display_name,post_count,withheld_count,last_post_at FROM library_post_authors WHERE chat_id=${sql(input.chatId)}`,
  );
  const changed = input.authors.filter((author) => {
    const row = known.find((item) => item.telegram_user_id === author.userId);
    return !row || row.withheld_count !== author.withheld || author.posts > row.post_count
      || (author.displayName && row.display_name !== author.displayName) || (author.lastPostAt ?? "") > (row.last_post_at ?? "");
  });
  if (changed.length === 0) return;
  input = { ...input, authors: changed };
  await executeSql(input.authors.map((author) => `INSERT INTO library_post_authors(chat_id,telegram_user_id,display_name,post_count,withheld_count,last_post_at,updated_at)
VALUES(${sql(input.chatId)},${sql(author.userId)},${sql(author.displayName)},${author.posts},${author.withheld},${sql(author.lastPostAt)},strftime('%Y-%m-%dT%H:%M:%fZ','now'))
ON CONFLICT(chat_id,telegram_user_id) DO UPDATE SET display_name=CASE WHEN excluded.display_name<>'' THEN excluded.display_name ELSE library_post_authors.display_name END,
post_count=MAX(library_post_authors.post_count,excluded.post_count),withheld_count=excluded.withheld_count,
last_post_at=MAX(COALESCE(library_post_authors.last_post_at,''),COALESCE(excluded.last_post_at,'')),updated_at=excluded.updated_at;`).join("\n"));
}

/** Changes whenever the admin page allows or blocks someone; the watcher re-syncs on change. */
export async function publishersVersion(chatId: string) {
  const rows = await query<{ version: string | null; count: number }>(
    `SELECT MAX(updated_at) AS version, COUNT(*) AS count FROM library_publishers WHERE chat_id=${sql(chatId)} AND source='manual'`,
  );
  return `${rows[0]?.version ?? ""}:${rows[0]?.count ?? 0}`;
}

export async function listStoredMessageIds(chatId: string) {
  const rows = await query<{ message_id: number }>(
    `SELECT message_id FROM library_materials WHERE chat_id=${sql(chatId)} AND sync_state<>'deleted'`,
  );
  return rows.map((row) => row.message_id);
}

export async function cloudSyncStatus() {
  const [materials, media, failures, runs] = await Promise.all([
    query<{ sync_state: string; count: number }>("SELECT sync_state,COUNT(*) count FROM library_materials GROUP BY sync_state"),
    query<{ status: string; count: number; bytes: number }>("SELECT status,COUNT(*) count,COALESCE(SUM(size_bytes),0) bytes FROM library_media GROUP BY status"),
    query<{ count: number }>("SELECT COUNT(*) count FROM library_sync_failures WHERE status='pending'"),
    query<{ id: string; mode: string; status: string; started_at: string; completed_at: string | null }>("SELECT id,mode,status,started_at,completed_at FROM library_sync_runs ORDER BY started_at DESC LIMIT 5"),
  ]);
  return { materials, media, pendingFailures: failures[0]?.count ?? 0, runs };
}

// Ինչ է անում այս ֆայլը. գրում է համաժամեցման սխալները և ավարտը, Telegram-ի ադմիններին հրապարակողների ցանկում, հեղինակների
// թվերը, և կարդում ջնջվածների/վիճակագրության տվյալները։ Կանչում է `target.ts`-ը, `cloudSyncStatus`-ը՝ `cloud-import.ts`-ը։
