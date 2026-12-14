import { type AccessKey } from "../../utils/place-answers";
import { PLACE_TEXT, readerName } from "../../utils/support-relay";

/**
 * /place: a reader sends a church or shrine for the map, one question at a time — name, kind,
 * location, photos; for a church, monastery or complex whether it is working, and if so the Divine
 * Liturgy, the services and who serves there (by role); then opening hours, the way in, what they
 * know, and their name for the credit. Nothing reaches the team until the reader has seen the whole
 * of it and pressed «Ուղարկել»; every answer can be changed or added to from that review, and
 * «Չեղարկել» removes everything.
 */

export type Call = (method: string, body: unknown) => Promise<{ ok?: boolean; result?: unknown }>;
export type Reader = { id: number; first_name?: string; last_name?: string; username?: string };
export type Target = { chat_id: number; message_thread_id?: number };
export type Incoming = {
  chat: { id: number }; message_id: number; from: Reader; text?: string; caption?: string;
  location?: { latitude: number; longitude: number };
  photo?: Array<{ file_id: string; width?: number; height?: number }>;
  video?: { file_id: string };
};
export type Point = { latitude: number; longitude: number };
export type Query = { id: string; data?: string; from: Reader; message?: { chat: { id: number }; message_id: number } };

type TextStep = "liturgy" | "services" | "hours" | "history";
export type Step = "name" | "kind" | "location" | "region" | "photos" | "active" | TextStep | "clergy" | AccessKey | "credit" | "review";
/** null: the questions in order; otherwise one answer changed from the review, then back to it. */
export type Mode = null | "edit" | "append" | "replace";
export type Draft = { step: Step; mode: Mode; submission: number; pending: string | null };

export type Submission = {
  id: number; place_name: string; kind: string; kind_note: string; region: string; latitude: number | null; longitude: number | null; active: string; liturgy: string;
  services: string; clergy: string; open_hours: string; accessibility: string; notes: string; credit: number | null; credit_name: string;
  photos_json: string; videos_json: string;
};

// A draft left alone this long is dropped (with its unsent submission) by the nightly clean-up.
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
export const MAX_PICTURES = 10;
export const MAX_TEXT = 2000;

export const ORDER: Step[] = ["name", "kind", "location", "region", "photos", "active", "liturgy", "services", "clergy", "hours", "access", "road", "ramp", "entrance", "history", "credit", "review"];

/** Free-text questions: their column, question, ready answers and the hint in the input field. */
export const TEXTS: Record<TextStep, { column: keyof Submission; ask: string; quick: string[]; placeholder: string }> = {
  liturgy: { column: "liturgy", ask: PLACE_TEXT.askLiturgy, quick: ["Ամեն կիրակի"], placeholder: "Օրը և ժամը…" },
  services: { column: "services", ask: PLACE_TEXT.askServices, quick: [], placeholder: "Օրերը և ժամերը…" },
  hours: { column: "open_hours", ask: PLACE_TEXT.askHours, quick: ["Ամեն օր 09:00–18:00", "Միշտ բաց է"], placeholder: "Օրերը և ժամերը…" },
  history: { column: "notes", ask: PLACE_TEXT.askHistory, quick: [], placeholder: "Ինչ գիտեք այս տեղի մասին…" },
};
export const isTextStep = (step: Step): step is TextStep => step in TEXTS;

export const FIELD_LABELS: Array<[Step, string]> = [
  ["name", "Անունը"], ["kind", "Տեսակը"], ["location", "Տեղը"], ["region", "Մարզը"], ["photos", "Լուսանկարները"], ["active", "Գործո՞ղ է"],
  ["liturgy", "Սուրբ Պատարագ"], ["services", "Ժամերգություններ"], ["clergy", "Ծառայողներ"], ["hours", "Բաց ժամերը"],
  ["access", "Մեքենայով"], ["road", "Ճանապարհ"], ["ramp", "Թեքահարթակ"], ["entrance", "Մուտք"], ["history", "Պատմությունը"], ["credit", "Իմ անունը"],
];


/** Whether a question is asked for this place: the working-church ones only where they make sense. */
export function applies(step: Step, row: Submission): boolean {
  if (step === "active") return ["church", "monastery", "complex"].includes(row.kind);
  if (step === "liturgy" || step === "services" || step === "clergy") return applies("active", row) && row.active === "yes";
  // A place under renovation is closed to visitors; the region is asked only when the map didn't find it.
  if (step === "hours") return !(applies("active", row) && row.active === "renovation");
  if (step === "region") return !row.region;
  return true;
}

export const cancelRow = [{ text: PLACE_TEXT.cancel }];
export const replyKeyboard = (rows: string[][], placeholder?: string) => ({
  keyboard: [...rows.map((row) => row.map((text) => ({ text }))), cancelRow],
  resize_keyboard: true, is_persistent: true, ...(placeholder ? { input_field_placeholder: placeholder } : {}),
});
export const noKeyboard = { remove_keyboard: true };
export const isUnknown = (text: string) => text.toLocaleLowerCase("hy") === PLACE_TEXT.unknown.toLocaleLowerCase("hy");

export function list(json: string): string[] {
  try { const value = JSON.parse(json); return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []; } catch { return []; }
}

export function senderName(reader: Reader) {
  return readerName(reader) || reader.username || "";
}

export async function readDraft(db: D1Database, reader: number): Promise<Draft | null> {
  const row = await db.prepare("SELECT step, mode, pending, submission_id, updated_at, finished FROM bot_place_drafts WHERE telegram_id = ?")
    .bind(reader).first<{ step: string; mode: Mode; pending: string | null; submission_id: number | null; updated_at: number; finished: number }>();
  if (!row || row.finished || !row.submission_id || !ORDER.includes(row.step as Step) || Date.now() - row.updated_at > DRAFT_TTL_MS) return null;
  return { step: row.step as Step, mode: row.mode, submission: row.submission_id, pending: row.pending };
}

export function writeDraft(db: D1Database, reader: number, draft: Draft) {
  return db.prepare(
    `INSERT INTO bot_place_drafts (telegram_id, header_message_id, finished, updated_at, submission_id, step, mode, pending) VALUES (?, NULL, 0, ?, ?, ?, ?, ?)
     ON CONFLICT(telegram_id) DO UPDATE SET finished = 0, updated_at = excluded.updated_at, submission_id = excluded.submission_id,
       step = excluded.step, mode = excluded.mode, pending = excluded.pending`,
  ).bind(reader, Date.now(), draft.submission, draft.step, draft.mode, draft.pending).run();
}

export async function readSubmission(db: D1Database, id: number) {
  return db.prepare("SELECT * FROM place_submissions WHERE id = ?").bind(id).first<Submission>();
}

/** Removes the reader's draft and, unless it was sent, what they had entered. */
export async function discard(db: D1Database, reader: number, draft: Draft | null) {
  await db.prepare("DELETE FROM bot_place_drafts WHERE telegram_id = ?").bind(reader).run();
  if (draft) await db.prepare("DELETE FROM place_submissions WHERE id = ? AND submitted_at IS NULL").bind(draft.submission).run();
}

// Ինչ է անում այս ֆայլը. /place-ի հարցաշարի տիպերը, հարցերի հերթականությունը, կոճակների ձևերը և սևագրի (draft) պահելը բազայում։
// Կանչում են place-intake/ թղթապանակի մյուս մասերը և place-intake.server.ts մուտքը։
