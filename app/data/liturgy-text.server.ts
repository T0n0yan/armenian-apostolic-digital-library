import { churchAudioUrl, type ChurchAudio } from "../utils/liturgy-text";

export async function getChurchAudio(db: D1Database, id: string): Promise<ChurchAudio | null> {
  const row = await db.prepare("SELECT id, object_key, size FROM church_audio WHERE id = ?").bind(id).first<{ id: string; object_key: string; size: number }>();
  return row ? { id: row.id, url: churchAudioUrl(row.object_key, row.size), size: row.size } : null;
}

export async function listChurchAudio(db: D1Database, prefix: string) {
  const { results } = await db.prepare("SELECT id, object_key, size FROM church_audio WHERE id LIKE ?").bind(`${prefix}%`).all<{ id: string; object_key: string; size: number }>();
  return new Map(results.map((row) => [row.id, { id: row.id, url: churchAudioUrl(row.object_key, row.size), size: row.size }]));
}

/** Նոր ֆայլը փոխարինում է նախորդին (հինը ջնջվում է R2-ից)։ */
export async function setChurchAudio(db: D1Database, media: R2Bucket, id: string, file: { key: string; type: string; size: number }, userId: string) {
  const old = await db.prepare("SELECT object_key FROM church_audio WHERE id = ?").bind(id).first<{ object_key: string }>();
  await db.prepare(`INSERT INTO church_audio (id, object_key, content_type, size, updated_by) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET object_key = excluded.object_key, content_type = excluded.content_type, size = excluded.size,
      duration = NULL, updated_by = excluded.updated_by, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`).bind(id, file.key, file.type, file.size, userId).run();
  if (old && old.object_key !== file.key) await media.delete(old.object_key);
}

export async function removeChurchAudio(db: D1Database, media: R2Bucket, id: string) {
  const old = await db.prepare("SELECT object_key FROM church_audio WHERE id = ?").bind(id).first<{ object_key: string }>();
  if (!old) return;
  await db.prepare("DELETE FROM church_audio WHERE id = ?").bind(id).run();
  await media.delete(old.object_key);
}

// Ինչ է անում այս ֆայլը. եկեղեցու ձայնագրությունները բազայում և R2-ում (church_audio). կանչում են շարականների, ուղեցույցների և ադմինի էջերը։
