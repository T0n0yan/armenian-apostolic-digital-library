/** Հիշեցումները բազայում. պահել, կարդալ, ջնջել, «զանգեց» նշել, հետաձգել։ */

import { createMaterialId } from "../../../shared/telegram-bridge-contract";
import { MINUTE, nextOccurrence, type Reminder, type ReminderChannel, type ReminderRepeat, type UpcomingReminder } from "./rules.server";

export async function getReminder(database: D1Database, userId: string, chatId: string, messageId: number): Promise<Reminder | null> {
  const row = await database.prepare(
    "SELECT remind_at, repeat, channel FROM reading_reminders WHERE user_id = ? AND chat_id = ? AND message_id = ?",
  ).bind(userId, chatId, messageId).first<{ remind_at: string; repeat: ReminderRepeat; channel: ReminderChannel }>();
  return row ? { materialId: createMaterialId(chatId, messageId), remindAt: row.remind_at, repeat: row.repeat, channel: row.channel } : null;
}

export async function setReminder(database: D1Database, reminder: {
  userId: string; telegramId: string; chatId: string; messageId: number; remindAt: string; repeat: ReminderRepeat; channel?: ReminderChannel;
}) {
  await database.prepare(
    `INSERT INTO reading_reminders (user_id, telegram_id, chat_id, message_id, remind_at, repeat, channel)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, chat_id, message_id) DO UPDATE SET
       telegram_id = excluded.telegram_id, remind_at = excluded.remind_at, repeat = excluded.repeat,
       channel = excluded.channel, snoozed_until = NULL, last_sent_at = NULL`,
  ).bind(reminder.userId, reminder.telegramId, reminder.chatId, reminder.messageId, reminder.remindAt, reminder.repeat, reminder.channel ?? "push").run();
}

/**
 * When the next server-sent reminder (or snooze) is due, in milliseconds; null when none is set.
 * Calendar reminders ring on the phone, so the server never wakes for them.
 */
export async function nextReminderTime(database: D1Database) {
  const row = await database.prepare(
    `SELECT MIN(CASE WHEN snoozed_until IS NOT NULL AND snoozed_until < remind_at THEN snoozed_until ELSE remind_at END) AS next
     FROM reading_reminders WHERE channel = 'push'`,
  ).first<{ next: string | null }>();
  return row?.next ? Date.parse(row.next) : null;
}

export async function deleteReminder(database: D1Database, userId: string, chatId: string, messageId: number) {
  await database.prepare("DELETE FROM reading_reminders WHERE user_id = ? AND chat_id = ? AND message_id = ?")
    .bind(userId, chatId, messageId).run();
}

/** The reader's reminders that ring within the next `hours` (for the in-app alarm). */
export async function listUpcomingReminders(database: D1Database, userId: string, hours = 24, now = Date.now()): Promise<UpcomingReminder[]> {
  const until = new Date(now + hours * 3_600_000).toISOString();
  const { results } = await database.prepare(
    `SELECT reminders.chat_id, reminders.message_id, reminders.remind_at, reminders.repeat, reminders.snoozed_until,
       materials.title, topics.title AS category_name
     FROM reading_reminders AS reminders
     LEFT JOIN library_materials AS materials
       ON materials.chat_id = reminders.chat_id AND materials.message_id = reminders.message_id
     LEFT JOIN library_topics AS topics ON topics.id = materials.topic_key
     WHERE reminders.user_id = ? AND reminders.channel = 'push' AND (reminders.remind_at <= ? OR reminders.snoozed_until <= ?)
     ORDER BY reminders.remind_at LIMIT 50`,
  ).bind(userId, until, until).all<{ chat_id: string; message_id: number; remind_at: string; repeat: ReminderRepeat; snoozed_until: string | null; title: string | null; category_name: string | null }>();
  return results.map((row) => ({
    materialId: createMaterialId(row.chat_id, row.message_id),
    remindAt: row.remind_at,
    repeat: row.repeat,
    at: row.snoozed_until && row.snoozed_until < row.remind_at ? row.snoozed_until : row.remind_at,
    title: row.title?.trim() || "Apostolic.am",
    categoryName: row.category_name,
  }));
}

type ReminderKey = { userId: string; chatId: string; messageId: number };

export type MissedReminder = { materialId: string; rangAt: string; title: string; categoryName: string | null };

/** Reminders that rang and wait for the reader's "Կարդացել եմ". */
export async function listMissedReminders(database: D1Database, userId: string): Promise<MissedReminder[]> {
  const { results } = await database.prepare(
    `SELECT inbox.chat_id, inbox.message_id, inbox.rang_at, materials.title, topics.title AS category_name
     FROM reminder_inbox AS inbox
     LEFT JOIN library_materials AS materials ON materials.chat_id = inbox.chat_id AND materials.message_id = inbox.message_id
     LEFT JOIN library_topics AS topics ON topics.id = materials.topic_key
     WHERE inbox.user_id = ? ORDER BY inbox.rang_at DESC LIMIT 30`,
  ).bind(userId).all<{ chat_id: string; message_id: number; rang_at: string; title: string | null; category_name: string | null }>();
  return results.map((row) => ({ materialId: createMaterialId(row.chat_id, row.message_id), rangAt: row.rang_at, title: row.title?.trim() || "Apostolic.am", categoryName: row.category_name }));
}

export async function markReminderRead(database: D1Database, key: ReminderKey) {
  await database.prepare("DELETE FROM reminder_inbox WHERE user_id = ? AND chat_id = ? AND message_id = ?").bind(key.userId, key.chatId, key.messageId).run();
}

/**
 * Marks a reminder as rung (by the in-app alarm or the bot): a snooze is cleared, a one-off
 * reminder is removed and a repeating one moves to its next time.
 */
export async function completeReminder(database: D1Database, key: ReminderKey, now = Date.now()) {
  const row = await database.prepare(
    "SELECT remind_at, repeat, snoozed_until FROM reading_reminders WHERE user_id = ? AND chat_id = ? AND message_id = ?",
  ).bind(key.userId, key.chatId, key.messageId).first<{ remind_at: string; repeat: ReminderRepeat; snoozed_until: string | null }>();
  if (!row) return;
  const nowIso = new Date(now).toISOString();
  // It stays in the bell's list until the reader marks it read.
  await database.prepare("INSERT OR REPLACE INTO reminder_inbox (user_id, chat_id, message_id, rang_at) VALUES (?, ?, ?, ?)")
    .bind(key.userId, key.chatId, key.messageId, nowIso).run();
  const regularDue = row.remind_at <= nowIso;
  if (!regularDue) {
    // Only the snooze rang; the regular time stays.
    await database.prepare("UPDATE reading_reminders SET snoozed_until = NULL, last_sent_at = ? WHERE user_id = ? AND chat_id = ? AND message_id = ?")
      .bind(nowIso, key.userId, key.chatId, key.messageId).run();
  } else if (row.repeat === "none") {
    await deleteReminder(database, key.userId, key.chatId, key.messageId);
  } else {
    await database.prepare("UPDATE reading_reminders SET remind_at = ?, snoozed_until = NULL, last_sent_at = ? WHERE user_id = ? AND chat_id = ? AND message_id = ?")
      .bind(nextOccurrence(row.remind_at, row.repeat, now), nowIso, key.userId, key.chatId, key.messageId).run();
  }
}

/**
 * Rings again in a few minutes; a one-off that already rang is kept as a one-off for then. It
 * leaves the bell's list until then, since it is no longer waiting to be read.
 */
export async function snoozeReminder(database: D1Database, key: ReminderKey & { telegramId: string }, minutes: number, now = Date.now()) {
  const at = new Date(now + minutes * MINUTE).toISOString();
  await database.prepare(
    `INSERT INTO reading_reminders (user_id, telegram_id, chat_id, message_id, remind_at, repeat)
     VALUES (?, ?, ?, ?, ?, 'none')
     ON CONFLICT(user_id, chat_id, message_id) DO UPDATE SET snoozed_until = ?`,
  ).bind(key.userId, key.telegramId, key.chatId, key.messageId, at, at).run();
  await markReminderRead(database, key);
}

// Ինչ է անում այս ֆայլը. `reading_reminders` և `reminder_inbox` աղյուսակների հետ աշխատանքը (ընթերցողի հիշեցումները, զանգի ցանկը)։
// Կանչում են `send.server.ts`-ը (`completeReminder`) և `reminders.server.ts` մուտքը (route-ը, թեստերը)։
