import { normalizeLinks, parseJson, type GuideStatus } from "../utils/guides";
import { isQuestionTopic, SUBMISSION_LIMITS, type GuideQuestion, type QuestionSubmission } from "../utils/questions";

type Row = { id: number; topic: string; question: string; answer: string; status: string; sort: number; links_json: string };
const toQuestion = ({ links_json, ...row }: Row): GuideQuestion => ({
  ...row,
  links: normalizeLinks(parseJson(links_json)),
  topic: isQuestionTopic(row.topic) ? row.topic : "faith",
  status: (["draft", "review", "published"].includes(row.status) ? row.status : "draft") as GuideStatus,
});

export async function listQuestions(db: D1Database, withDrafts = false) {
  const { results } = await db.prepare(`SELECT id, topic, question, answer, status, sort, links_json FROM guide_questions ${withDrafts ? "" : "WHERE status != 'draft'"} ORDER BY topic, sort, id`).all<Row>();
  return results.map(toQuestion);
}

export async function saveQuestion(db: D1Database, input: Omit<GuideQuestion, "id"> & { id?: number }, userId: string) {
  if (input.id) {
    await db.prepare("UPDATE guide_questions SET topic = ?, question = ?, answer = ?, status = ?, sort = ?, links_json = ?, updated_by = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
      .bind(input.topic, input.question, input.answer, input.status, input.sort, JSON.stringify(input.links), userId, input.id).run();
  } else {
    await db.prepare("INSERT INTO guide_questions (topic, question, answer, status, sort, links_json, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(input.topic, input.question, input.answer, input.status, input.sort, JSON.stringify(input.links), userId).run();
  }
}

export function deleteQuestion(db: D1Database, id: number) {
  return db.prepare("DELETE FROM guide_questions WHERE id = ?").bind(id).run();
}

/** Վերջին 90 օրում ամենաշատ փնտրված և չգտնված բառերը։ */
export async function topMisses(db: D1Database, limit = 100) {
  const { results } = await db.prepare(`SELECT query, source, SUM(count) AS total, MAX(day) AS last FROM search_misses
    WHERE day >= date('now', '-90 days') GROUP BY query, source ORDER BY total DESC, last DESC LIMIT ?`).bind(limit).all<{ query: string; source: string; total: number; last: string }>();
  return results;
}

export function forgetMiss(db: D1Database, query: string) {
  return db.prepare("DELETE FROM search_misses WHERE query = ?").bind(query).run();
}

/** Վերջին ժամում քանի՞ հարց է եկել, և նույն հարցն արդեն ուղարկե՞լ են վերջին օրում։ */
export async function recentSubmissions(db: D1Database, question: string) {
  const row = await db.prepare(`SELECT COUNT(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour') THEN 1 END) AS hour,
    COUNT(CASE WHEN question = ? THEN 1 END) AS same FROM question_submissions WHERE created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')`)
    .bind(question.slice(0, SUBMISSION_LIMITS.question)).first<{ hour: number; same: number }>();
  return { hour: row?.hour ?? 0, same: (row?.same ?? 0) > 0 };
}

/** Ընթերցողի հարցը (անանուն, կապը՝ կամավոր)։ */
export function addSubmission(db: D1Database, question: string, contact: string) {
  return db.prepare("INSERT INTO question_submissions (question, contact) VALUES (?, ?)")
    .bind(question.trim().slice(0, SUBMISSION_LIMITS.question), contact.trim().slice(0, SUBMISSION_LIMITS.contact)).run();
}

export async function listSubmissions(db: D1Database, limit = 200): Promise<QuestionSubmission[]> {
  const { results } = await db.prepare("SELECT id, question, contact, status, created_at FROM question_submissions ORDER BY status = 'done', created_at DESC LIMIT ?")
    .bind(limit).all<{ id: number; question: string; contact: string; status: string; created_at: string }>();
  return results.map((row) => ({ id: row.id, question: row.question, contact: row.contact, status: row.status === "done" ? "done" : "new", createdAt: row.created_at }));
}

export function setSubmission(db: D1Database, id: number, action: "done" | "delete") {
  return action === "delete"
    ? db.prepare("DELETE FROM question_submissions WHERE id = ?").bind(id).run()
    : db.prepare("UPDATE question_submissions SET status = 'done' WHERE id = ?").bind(id).run();
}

// Ինչ է անում այս ֆայլը. «Հարց ու պատասխան»-ի հարցերը, ընթերցողների ուղարկածները և չգտնված որոնումների ցանկը բազայում։
