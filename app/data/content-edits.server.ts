// Տիրոջ խմբագրումները (content_edits). կարդալ էջերի համար, պահել, ջնջել, և ամբողջը տեղափոխել
// staging-ից production (արտահանում/ներմուծում՝ ուղեցույցների և ՀՏՀ-ի հետ միասին)։
import type { TextEdit, TextEdits } from "../utils/content-edits";

/** Էջի համար՝ տրված նախածանցով խմբագրումները (օր.՝ "situation:")։ Բազայի սխալը էջը չի կոտրում։ */
export async function loadTextEdits(db: D1Database, ...prefixes: string[]): Promise<TextEdits> {
  const where = prefixes.map(() => "key LIKE ?").join(" OR ");
  const { results } = await db.prepare(`SELECT key, value FROM content_edits WHERE ${where}`).bind(...prefixes.map((prefix) => `${prefix}%`))
    .all<{ key: string; value: string }>().catch(() => ({ results: [] as Array<{ key: string; value: string }> }));
  const edits: TextEdits = {};
  for (const row of results) {
    try { edits[row.key] = JSON.parse(row.value) as TextEdit; } catch { /* վնասված տողը բաց ենք թողնում */ }
  }
  return edits;
}

export async function saveTextEdit(db: D1Database, key: string, edit: TextEdit, by: string) {
  if (!Object.keys(edit).length) return db.prepare("DELETE FROM content_edits WHERE key = ?").bind(key).run();
  return db.prepare("INSERT INTO content_edits (key, value, updated_by) VALUES (?, ?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')")
    .bind(key, JSON.stringify(edit), by).run();
}

/** Ինչ է տեղափոխվում. տիրոջ խմբագրումները, ուղեցույցները և ՀՏՀ-ն։ */
const TABLES = ["content_edits", "guides", "guide_questions"] as const;
type Row = Record<string, unknown>;
export type ContentExport = { version: 1; exported_at: string; tables: Partial<Record<(typeof TABLES)[number], Row[]>> };

export async function exportContent(db: D1Database): Promise<ContentExport> {
  const tables: ContentExport["tables"] = {};
  for (const table of TABLES) tables[table] = (await db.prepare(`SELECT * FROM ${table}`).all<Row>().catch(() => ({ results: [] as Row[] }))).results;
  return { version: 1, exported_at: new Date().toISOString(), tables };
}

/** Ներմուծում. ամեն տող փոխարինում է նույն բանալիով տողը (մյուսները մնում են)։ Վերադարձնում է՝ քանի տող։ */
export async function importContent(db: D1Database, data: ContentExport) {
  if (data?.version !== 1 || !data.tables) throw new Error("Ֆայլը ճանաչված չէ");
  let count = 0;
  for (const table of TABLES) {
    const rows = data.tables[table];
    if (!Array.isArray(rows) || !rows.length) continue;
    const { results } = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
    const known = new Set(results.map((column) => column.name));
    const statements = rows.map((row) => {
      const columns = Object.keys(row).filter((column) => known.has(column));
      return db.prepare(`INSERT OR REPLACE INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`)
        .bind(...columns.map((column) => row[column] ?? null));
    });
    for (let start = 0; start < statements.length; start += 50) await db.batch(statements.slice(start, start + 50));
    count += rows.length;
  }
  return count;
}

// Ինչ է անում այս ֆայլը. content_edits աղյուսակի կարդալը/պահելը և «Կարգեր և վարքեր»-ի տեքստերի արտահանումը/ներմուծումը.
// կանչում են admin-texts.tsx, admin-text.tsx և բաժնի էջերի loader-ները։
