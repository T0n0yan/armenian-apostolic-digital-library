import { BG_OPACITY_DEFAULT, FONT_DEFAULT, clampFont, clampOpacity, type ChatSettings, type ChatSide } from "../../app/utils/private-chat";

/** Աղյուսակները. առաջին բացելիս ստեղծվում են, հին աղյուսակին ավելանում են նոր սյուները։ */
export function createSchema(sql: SqlStorage) {
  sql.exec(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT, side TEXT NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, client_id TEXT)`);
  // Նոր սյուները (նկար, ձայն, փոփոխում). առաջին տարբերակի աղյուսակում դրանք չկային։
  for (const column of ["kind TEXT NOT NULL DEFAULT 'text'", "file_id INTEGER", "meta TEXT", "edited_at INTEGER", "reply_to INTEGER"]) {
    try { sql.exec(`ALTER TABLE messages ADD COLUMN ${column}`); } catch { /* արդեն կա */ }
  }
  sql.exec(`CREATE TABLE IF NOT EXISTS members (
    user_id TEXT PRIMARY KEY, side TEXT NOT NULL, telegram_id TEXT, name TEXT NOT NULL DEFAULT '', seen_at INTEGER NOT NULL)`);
  sql.exec("CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS files (id INTEGER PRIMARY KEY AUTOINCREMENT, mime TEXT NOT NULL, size INTEGER NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS file_chunks (file_id INTEGER NOT NULL, part INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (file_id, part))");
}

export function getState(sql: SqlStorage, key: string) {
  return sql.exec<{ value: string }>("SELECT value FROM state WHERE key = ?", key).toArray()[0]?.value ?? null;
}

export function setState(sql: SqlStorage, key: string, value: string | null) {
  if (value === null) sql.exec("DELETE FROM state WHERE key = ?", key);
  else sql.exec("INSERT INTO state (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", key, value);
}

export function readOf(sql: SqlStorage, side: ChatSide) {
  return Number(getState(sql, `read_${side}`) ?? 0) || 0;
}

export function settingsOf(sql: SqlStorage, side: ChatSide): ChatSettings {
  return {
    nick: getState(sql, `nick_${side}`) ?? "",
    font: clampFont(Number(getState(sql, `font_${side}`) ?? FONT_DEFAULT)),
    bgOpacity: clampOpacity(Number(getState(sql, `bgop_${side}`) ?? BG_OPACITY_DEFAULT)),
    background: Number(getState(sql, `bg_${side}`) ?? 0) || null,
    notifyPresence: getState(sql, `presence_notify_${side}`) !== "0",
  };
}

/** Ով է մտել. կողմը, Telegram-ի id-ն, անունը և վերջին մտնելու ժամը։ */
export function saveMember(sql: SqlStorage, userId: string, side: ChatSide, telegramId: string | null, name: string) {
  sql.exec(
    `INSERT INTO members (user_id, side, telegram_id, name, seen_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET side = excluded.side, telegram_id = excluded.telegram_id, name = excluded.name, seen_at = excluded.seen_at`,
    userId, side, telegramId, name, Date.now(),
  );
}

export function membersOf(sql: SqlStorage) {
  return sql.exec<{ user_id: string; side: string; telegram_id: string | null; seen_at: number }>("SELECT user_id, side, telegram_id, seen_at FROM members").toArray();
}

export function memberIds(sql: SqlStorage, side: ChatSide) {
  return sql.exec<{ user_id: string }>("SELECT user_id FROM members WHERE side = ?", side).toArray().map((row) => row.user_id);
}

/** Կողմերի անունները (ամենավերջին մտածինը)։ */
export function namesOf(sql: SqlStorage) {
  const names: Partial<Record<ChatSide, string>> = {};
  for (const row of sql.exec<{ side: string; name: string }>("SELECT side, name FROM members WHERE name != '' ORDER BY seen_at").toArray()) {
    names[row.side === "a" ? "a" : "b"] = row.name;
  }
  return names;
}

/** Նախկին ստացողի հաշիվները ջնջվում են (keepIds-ից բացի)։ Վերադարձնում է ջնջվածների թիվը։ */
export function removeRecipients(sql: SqlStorage, keepIds: string[]) {
  const marks = keepIds.length ? keepIds.map(() => "?").join(",") : "''";
  return sql.exec(`DELETE FROM members WHERE side = 'b' AND user_id NOT IN (${marks})`, ...keepIds).rowsWritten;
}

/** Նախկին ստացողի վիճակն ու կարգավորումները մոռացվում են։ Վերադարձնում է նրա ֆոնի ֆայլի id-ն (0՝ եթե չկար)։ */
export function forgetRecipientState(sql: SqlStorage) {
  for (const key of ["seen_b", "status_b", "read_b", "nick_b", "font_b", "bgop_b"]) setState(sql, key, null);
  const background = Number(getState(sql, "bg_b") ?? 0);
  setState(sql, "bg_b", null);
  return background;
}

// Ինչ է անում այս ֆայլը. անձնական չատի (ChatRoom) աղյուսակները, կարգավորումները (state) և մտածների (members) ցանկը։
// Կանչում են workers/chat-room.ts-ը և նրա մյուս մասերը (chat-room/*)։
