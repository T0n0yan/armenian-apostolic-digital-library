// Պատարագամատույցի տեքստը (միայն սերվերում, որ JSON-ը չընկնի բրաուզերի bundle-ի մեջ)։
// Հիմքը՝ patarag-book.json (node scripts/build-pataragamatuyc.mjs)։ Staging-ում (PATARAG_EDITOR=1) տերը խմբագրում է
// կայքում. ամեն պահպանում՝ նոր տարբերակ patarag_book_versions-ում, և էջը ցույց է տալիս վերջինը։
import { env } from "cloudflare:workers";
import saved from "./patarag-saved.json";
import { computeLandmarks, type PataragBook } from "../utils/patarag-book";
import { checkBook, diffRows, undoChange } from "../utils/patarag-edit";
import { applyPatches } from "../utils/patarag-patches";

/**
 * Տիրոջ ստուգած և հաստատած տարբերակը (staging-ի խմբագրիչից, 2026-12-11, `patarag-saved.json`)։ Production-ը միայն սա է
 * ցույց տալիս, staging-ը՝ սա, քանի դեռ խմբագրիչում նոր տարբերակ չկա։ Կապույտ գրքի հիմքը (`patarag-book.json`)
 * մնում է միայն թեստերի և `scripts/build-pataragamatuyc.mjs`-ի համար։ Production-ից առաջ նորից արտահանել staging-ից։
 */
const repoBook = saved as PataragBook;

/** Production-ում պահված JSON-ն է (Claude-ի նոր փոփոխությունները՝ հիշողության մեջ)։ */
export const getPataragBook = () => applyPatches(repoBook).book;

/** Խմբագրիչը միացվա՞ծ է այս կայքում (միայն staging)։ */
export const editorEnabled = () => (env as unknown as { PATARAG_EDITOR?: string }).PATARAG_EDITOR === "1";

/** Քանի տարբերակ է պահվում պատմության մեջ։ */
const KEEP = 300;

/**
 * Ցույց տրվող գիրքը և նրա տարբերակը։ Վերջին պահպանվածը, բացի այն դեպքից, երբ ռեպոյի JSON-ը արտահանվել է
 * այդ նույն (կամ ավելի նոր) տարբերակից և հետո փոխվել (editBase), այդ դեպքում ռեպոյինը։
 */
/**
 * Մեկանգամյա ուղղում (2026-12-09, տիրոջ խնդրանքով). 28–68 տարբերակները նկարը տեղափոխելիս սլաքների սխալից խառնեցին
 * հարևան տողերը. վերադարձնում ենք 27-ի վիճակը՝ միայն եթե վերջինը դեռ 68-ն է (հետո խմբագրած լինելու դեպքում՝ ոչինչ չի անում)։
 */
const REWIND = { to: 27, last: 68, note: "Claude. Վերադարձ տարբերակ 27-ին. 28–68 տեղափոխումները (նկար «Ողջոյն» և հարևան տողերը) չեղարկվեցին" };
async function rewindOnce(database: D1Database) {
  const latest = await database.prepare("SELECT MAX(id) AS id FROM patarag_book_versions").first<{ id: number | null }>();
  if (latest?.id !== REWIND.last) return;
  const first = await database.prepare("SELECT note FROM patarag_book_versions WHERE id = ?").bind(REWIND.to + 1).first<{ note: string }>();
  if (!first?.note.startsWith("Տեղափոխվեց")) return;
  const old = await getPataragVersion(database, REWIND.to);
  if (old) await savePataragBook(database, old, REWIND.last, REWIND.note, "Claude").catch(() => null);
}

export async function loadPataragBook(database: D1Database): Promise<{ book: PataragBook; version: number }> {
  if (!editorEnabled()) return { book: getPataragBook(), version: 0 };
  await rewindOnce(database).catch(() => null);
  const latest = await database.prepare("SELECT id, body FROM patarag_book_versions ORDER BY id DESC LIMIT 1")
    .first<{ id: number; body: string }>().catch(() => null);
  const version = latest?.id ?? 0;
  const stored = !latest || (repoBook.editBase !== undefined && repoBook.editBase >= latest.id) ? repoBook : JSON.parse(latest.body) as PataragBook;
  // Claude-ի նոր փոփոխությունները՝ տիրոջ վերջին տարբերակի վրա, որպես նոր տարբերակ (պատմության մեջ երևում է)
  const { book, notes } = applyPatches(stored);
  if (!notes.length) return { book: stored, version };
  try {
    const saved = await savePataragBook(database, book, version, notes.join(" · "), "Claude");
    return { book: saved.book, version: saved.id };
  } catch {
    return { book, version }; // մեկ այլ հարցում արդեն պահեց
  }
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

/** Ինչ է փոխվել այս տարբերակում նախորդի համեմատ (առաջինի համար՝ գրքի սկզբնականի)։ */
async function versionPair(database: D1Database, id: number) {
  const current = await getPataragVersion(database, id);
  if (!current) return null;
  const previous = await database.prepare("SELECT body FROM patarag_book_versions WHERE id < ? ORDER BY id DESC LIMIT 1").bind(id).first<{ body: string }>();
  return { before: previous ? (JSON.parse(previous.body) as PataragBook).rows : repoBook.rows, after: current.rows };
}
export async function pataragVersionChanges(database: D1Database, id: number) {
  const pair = await versionPair(database, id);
  return pair ? diffRows(pair.before, pair.after) : null;
}

/** Չեղարկում է միայն id տարբերակի փոփոխությունը ընթացիկ գրքում (հետագաները մնում են)։ */
export async function undoPataragVersion(database: D1Database, id: number, base: number, by: string) {
  const pair = await versionPair(database, id);
  const current = base ? await getPataragVersion(database, base) : repoBook;
  if (!pair || !current) return null;
  const { rows, at } = undoChange(pair.before, pair.after, current.rows);
  const first = diffRows(pair.before, pair.after)[0];
  const note = `Չեղարկվեց (${id})${first ? `. ${first.before ?? first.text}` : ""}`.slice(0, 200);
  const saved = await savePataragBook(database, { ...current, rows }, base, note, by);
  return { version: saved.id, at };
}

/** Ռեպոյի JSON-ը (առաջին պահպանումից առաջ վերադառնալու համար)։ */
export const repoPataragBook = () => repoBook;
