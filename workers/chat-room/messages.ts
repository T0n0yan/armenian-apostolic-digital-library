import { PAGE_SIZE, type ChatKind, type ChatMessage, type ChatMeta, type ChatSide } from "../../app/utils/private-chat";
import { readOf } from "./state";

type Row = {
  id: number; side: string; body: string; at: number; deleted: number; kind: string; file_id: number | null; meta: string | null; edited_at: number | null;
  reply_to: number | null; r_side: string | null; r_body: string | null; r_kind: string | null; r_deleted: number | null;
};
/** Նամակը՝ իր պատասխանած նամակի կարճ տեքստով (reply)։ */
const SELECT = `SELECT m.id, m.side, m.body, m.at, m.deleted, m.kind, m.file_id, m.meta, m.edited_at, m.reply_to,
  r.side AS r_side, substr(r.body, 1, 200) AS r_body, r.kind AS r_kind, r.deleted AS r_deleted
  FROM messages AS m LEFT JOIN messages AS r ON r.id = m.reply_to`;
const kindOf = (kind: string | null) => (kind === "image" || kind === "audio" ? kind : "text");
function toMessage(row: Row): ChatMessage {
  let meta: ChatMeta | null = null;
  try { meta = row.meta ? JSON.parse(row.meta) as ChatMeta : null; } catch { meta = null; }
  const deleted = row.deleted === 1;
  return {
    id: row.id, side: row.side === "a" ? "a" : "b", body: deleted ? "" : row.body, at: row.at, deleted,
    kind: kindOf(row.kind),
    fileId: deleted ? null : row.file_id, meta: deleted ? null : meta, editedAt: row.edited_at,
    replyTo: row.reply_to && row.r_side && !deleted
      ? { id: row.reply_to, side: row.r_side === "a" ? "a" : "b", kind: kindOf(row.r_kind), body: row.r_deleted ? "" : row.r_body ?? "", deleted: row.r_deleted === 1 }
      : null,
  };
}

export function messageById(sql: SqlStorage, id: number) {
  const row = sql.exec<Row>(`${SELECT} WHERE m.id = ?`, id).toArray()[0];
  return row ? toMessage(row) : null;
}

export function byClientId(sql: SqlStorage, clientId: string, side: ChatSide) {
  if (!clientId) return null;
  const row = sql.exec<Row>(`${SELECT} WHERE m.client_id = ? AND m.side = ?`, clientId, side).toArray()[0];
  return row ? toMessage(row) : null;
}

/** Պատասխանը՝ միայն գոյություն ունեցող, չջնջված նամակին։ */
export function replyTarget(sql: SqlStorage, id: number | null | undefined) {
  if (!id) return null;
  return sql.exec<{ id: number }>("SELECT id FROM messages WHERE id = ? AND deleted = 0", id).toArray()[0]?.id ?? null;
}

/** Վերջին էջը (before չկա) կամ ավելի հին էջը (before-ից առաջ)։ */
export function pageOf(sql: SqlStorage, before?: number) {
  const rows = before === undefined
    ? sql.exec<Row>(`${SELECT} ORDER BY m.id DESC LIMIT ?`, PAGE_SIZE + 1).toArray()
    : sql.exec<Row>(`${SELECT} WHERE m.id < ? ORDER BY m.id DESC LIMIT ?`, before, PAGE_SIZE + 1).toArray();
  return { messages: rows.slice(0, PAGE_SIZE).reverse().map(toMessage), hasMore: rows.length > PAGE_SIZE };
}

export function unreadOf(sql: SqlStorage, side: ChatSide) {
  return sql.exec<{ count: number }>("SELECT COUNT(*) AS count FROM messages WHERE side != ? AND deleted = 0 AND id > ?", side, readOf(sql, side)).one().count;
}

export function messageCount(sql: SqlStorage) {
  return sql.exec<{ count: number }>("SELECT COUNT(*) AS count FROM messages WHERE deleted = 0").one().count;
}

export function lastMessageId(sql: SqlStorage) {
  return sql.exec<{ id: number | null }>("SELECT MAX(id) AS id FROM messages").one().id ?? 0;
}

export function insertText(sql: SqlStorage, side: ChatSide, text: string, clientId: string, replyTo: number | null | undefined) {
  return sql.exec<{ id: number }>(
    "INSERT INTO messages (side, body, at, client_id, reply_to) VALUES (?, ?, ?, ?, ?) RETURNING id",
    side, text, Date.now(), clientId || null, replyTarget(sql, replyTo),
  ).one().id;
}

export function insertFileMessage(sql: SqlStorage, side: ChatSide, kind: Exclude<ChatKind, "text">, fileId: number, meta: ChatMeta, clientId: string, replyTo: number | null) {
  return sql.exec<{ id: number }>(
    "INSERT INTO messages (side, body, at, client_id, kind, file_id, meta, reply_to) VALUES (?, '', ?, ?, ?, ?, ?, ?) RETURNING id",
    side, Date.now(), clientId || null, kind, fileId, JSON.stringify(meta), replyTarget(sql, replyTo),
  ).one().id;
}

/** Միայն իր, չջնջված, տեքստային նամակը։ Փոխվածը կամ null։ */
export function editText(sql: SqlStorage, side: ChatSide, id: number, text: string) {
  const changed = sql.exec(
    "UPDATE messages SET body = ?, edited_at = ? WHERE id = ? AND side = ? AND deleted = 0 AND kind = 'text'",
    text, Date.now(), id, side,
  ).rowsWritten;
  return changed ? messageById(sql, id) : null;
}

/** Միայն իր նամակը. տեքստը և ֆայլի id-ն ջնջվում են։ Վերադարձնում է ֆայլի id-ն (կամ undefined՝ եթե ոչինչ չջնջվեց)։ */
export function markDeleted(sql: SqlStorage, side: ChatSide, id: number) {
  return sql.exec<{ file_id: number | null }>("UPDATE messages SET body = '', meta = NULL, deleted = 1 WHERE id = ? AND side = ? AND deleted = 0 RETURNING file_id", id, side).toArray()[0];
}

export function unlinkFile(sql: SqlStorage, id: number) {
  sql.exec("UPDATE messages SET file_id = NULL WHERE id = ?", id);
}

// Ինչ է անում այս ֆայլը. անձնական չատի (ChatRoom) նամակների SQL-ը՝ կարդալ, գրել, փոխել, ջնջել։
// Կանչում է workers/chat-room.ts-ը։ SQL-ը նույնն է, ինչ առաջ էր դասի մեջ։
