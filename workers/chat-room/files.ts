/** Ֆայլը պահվում է 1 ՄԲ կտորներով (SQLite-ի մեկ արժեքի սահմանը 2 ՄԲ է)։ */
const CHUNK = 1024 * 1024;

export function storeFile(sql: SqlStorage, mime: string, data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  const fileId = sql.exec<{ id: number }>("INSERT INTO files (mime, size) VALUES (?, ?) RETURNING id", mime, bytes.byteLength).one().id;
  for (let part = 0; part * CHUNK < bytes.byteLength; part += 1) {
    sql.exec("INSERT INTO file_chunks (file_id, part, data) VALUES (?, ?, ?)", fileId, part, bytes.slice(part * CHUNK, (part + 1) * CHUNK).buffer);
  }
  return fileId;
}

export function readFile(sql: SqlStorage, id: number) {
  const file = sql.exec<{ mime: string; size: number }>("SELECT mime, size FROM files WHERE id = ?", id).toArray()[0];
  if (!file) return null;
  const bytes = new Uint8Array(file.size);
  let offset = 0;
  for (const chunk of sql.exec<{ data: ArrayBuffer }>("SELECT data FROM file_chunks WHERE file_id = ? ORDER BY part", id)) {
    const part = new Uint8Array(chunk.data);
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return { mime: file.mime, data: bytes.buffer };
}

export function removeFile(sql: SqlStorage, id: number) {
  sql.exec("DELETE FROM file_chunks WHERE file_id = ?", id);
  sql.exec("DELETE FROM files WHERE id = ?", id);
}

/** Ֆայլը՝ միայն եթե դրա հաղորդագրությունը ջնջված չէ։ */
export function hasLinkedMessage(sql: SqlStorage, id: number) {
  return Boolean(sql.exec<{ id: number }>("SELECT id FROM messages WHERE file_id = ? AND deleted = 0", id).toArray()[0]);
}

/** Ամբողջ զրույցը ջնջվում է. մնում են միայն keep ֆայլերը (ֆոները) և կարգավորումները։ */
export function clearAll(sql: SqlStorage, keep: number[]) {
  const marks = keep.length ? keep.join(",") : "0";
  sql.exec(`DELETE FROM file_chunks WHERE file_id NOT IN (${marks})`);
  sql.exec(`DELETE FROM files WHERE id NOT IN (${marks})`);
  sql.exec("DELETE FROM messages");
  sql.exec("DELETE FROM state WHERE key LIKE 'read_%'");
}

// Ինչ է անում այս ֆայլը. անձնական չատի նկարներն ու ձայնագրությունները պահում է կտորներով, կարդում և ջնջում։
// Նաև «Մաքրել զրույցը»։ Կանչում է workers/chat-room.ts-ը։
