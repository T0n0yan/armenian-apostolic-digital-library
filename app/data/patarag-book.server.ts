// Պատարագամատույցի տեքստը (միայն սերվերում, որ JSON-ը չընկնի բրաուզերի bundle-ի մեջ)։
// Հիմքը՝ patarag-book.json (node scripts/build-pataragamatuyc.mjs)։ Staging-ում (PATARAG_EDITOR=1) տերը խմբագրում է
// կայքում. ամեն պահպանում՝ նոր տարբերակ patarag_book_versions-ում, և էջը ցույց է տալիս վերջինը։
import { env } from "cloudflare:workers";
import book from "./patarag-book.json";
import { computeLandmarks, type PataragBook } from "../utils/patarag-book";
import { checkBook } from "../utils/patarag-edit";

const repoBook = book as PataragBook;

/** Production-ում միշտ ռեպոյի JSON-ն է։ */
export const getPataragBook = () => repoBook;

/** Խմբագրիչը միացվա՞ծ է այս կայքում (միայն staging)։ */
export const editorEnabled = () => (env as unknown as { PATARAG_EDITOR?: string }).PATARAG_EDITOR === "1";

/** Քանի տարբերակ է պահվում պատմության մեջ։ */
const KEEP = 300;

/**
 * Ցույց տրվող գիրքը և նրա տարբերակը։ Վերջին պահպանվածը, բացի այն դեպքից, երբ ռեպոյի JSON-ը արտահանվել է
 * այդ նույն (կամ ավելի նոր) տարբերակից և հետո փոխվել (editBase), այդ դեպքում ռեպոյինը։
 */
export async function loadPataragBook(database: D1Database): Promise<{ book: PataragBook; version: number }> {
  if (!editorEnabled()) return { book: repoBook, version: 0 };
  const latest = await database.prepare("SELECT id, body FROM patarag_book_versions ORDER BY id DESC LIMIT 1")
    .first<{ id: number; body: string }>().catch(() => null);
  if (!latest) return { book: repoBook, version: 0 };
  if (repoBook.editBase !== undefined && repoBook.editBase >= latest.id) return { book: repoBook, version: latest.id };
  return { book: JSON.parse(latest.body) as PataragBook, version: latest.id };
}

export class StaleVersionError extends Error {}

/** Պահում է նոր տարբերակը։ base՝ այն տարբերակը, որի վրա արվել է փոփոխությունը (այլապես՝ StaleVersionError)։ */
export async function savePataragBook(database: D1Database, input: unknown, base: number, note: string, by: string) {
  const checked = checkBook(input);
  const latest = await database.prepare("SELECT MAX(id) AS id FROM patarag_book_versions").first<{ id: number | null }>();
  if ((latest?.id ?? 0) !== base) throw new StaleVersionError();
  const next: PataragBook = { ...checked, landmarks: computeLandmarks(checked.rows) };
  delete next.editBase;
  const result = await database.prepare("INSERT INTO patarag_book_versions (body, note, created_by) VALUES (?, ?, ?)")
    .bind(JSON.stringify(next), note.slice(0, 200), by.slice(0, 120)).run();
  const id = Number(result.meta.last_row_id);
  await database.prepare("DELETE FROM patarag_book_versions WHERE id <= ?").bind(id - KEEP).run();
  return { id, book: next };
}

export async function listPataragVersions(database: D1Database) {
  const { results } = await database.prepare("SELECT id, note, created_by AS by, created_at AS at FROM patarag_book_versions ORDER BY id DESC LIMIT 100")
    .all<{ id: number; note: string; by: string; at: string }>();
  return results;
}

export async function getPataragVersion(database: D1Database, id: number) {
  const row = await database.prepare("SELECT body FROM patarag_book_versions WHERE id = ?").bind(id).first<{ body: string }>();
  return row ? JSON.parse(row.body) as PataragBook : null;
}

/** Ռեպոյի JSON-ը (առաջին պահպանումից առաջ վերադառնալու համար)։ */
export const repoPataragBook = () => repoBook;
