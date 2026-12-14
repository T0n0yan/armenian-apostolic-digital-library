/** Կեղծ Telegram-ի էջավորման cursor-ը և որոնման նորմալացումը։ */

import type { HistoryOptions, TelegramPost } from "../adapter";
import { InvalidPaginationCursorError } from "../adapter";

function cursorScope(options: Pick<HistoryOptions, "chatId" | "topicId" | "query">) {
  return JSON.stringify({ chatId: options.chatId ?? null, topicId: options.topicId ?? null, query: normalize(options.query ?? "") });
}

export function readCursor(cursor: string | null, options: Pick<HistoryOptions, "chatId" | "topicId" | "query">, available: TelegramPost[]) {
  if (!cursor) return 0;
  if (cursor.length > 2_000) throw new InvalidPaginationCursorError();
  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as { version?: unknown; scope?: unknown; materialId?: unknown };
    if (parsed.version !== 1 || parsed.scope !== cursorScope(options) || typeof parsed.materialId !== "string") {
      throw new InvalidPaginationCursorError();
    }
    const index = available.findIndex((post) => post.id === parsed.materialId);
    if (index < 0) throw new InvalidPaginationCursorError();
    return index + 1;
  } catch (error) {
    if (error instanceof InvalidPaginationCursorError) throw error;
    throw new InvalidPaginationCursorError();
  }
}

export function nextCursor(posts: TelegramPost[], end: number, total: number, options: Pick<HistoryOptions, "chatId" | "topicId" | "query">) {
  const last = posts.at(-1);
  return last && end < total
    ? Buffer.from(JSON.stringify({ version: 1, scope: cursorScope(options), materialId: last.id })).toString("base64url")
    : null;
}

export function normalize(value: string) {
  return value.normalize("NFC").toLocaleLowerCase("hy-AM").replace(/եւ/gu, "և").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// Ինչ է անում այս ֆայլը. կարդում/ստեղծում է էջավորման cursor-ը (base64url JSON) և նորմալացնում որոնման տեքստը։
// Կանչում է `adapter.ts`-ը։
