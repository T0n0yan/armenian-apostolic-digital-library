/** Ժամը եկած հիշեցումների ուղարկումը՝ բոտով (Telegram) և բրաուզերի ծանուցումներով։ */

import { createMaterialId } from "../../../shared/telegram-bridge-contract";
import { sendWebPush, type PushKeys, type PushSubscriptionRow } from "../web-push.server";
import { materialPath } from "../../utils/material-path";
import { canMessage } from "./rules.server";
import { completeReminder } from "./store.server";

// Each reminder may take a bot message and a few notifications; the free plan allows 50 such
// requests per run, so the clock sends 15 at a time and comes back for the rest.
const BATCH = 15;

type TelegramResult = { ok: boolean; error_code?: number; description?: string };

async function callBot(token: string, method: string, body: unknown): Promise<TelegramResult> {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  return (await response?.json().catch(() => null) as TelegramResult | null) ?? { ok: false };
}

/**
 * Sends the church bell once per Telegram reader, with how to make it the sound of the bot's
 * messages (Telegram plays the sound a reader picks for a chat; a bot cannot choose it).
 */
export async function sendBellSoundOnce(database: D1Database, token: string, telegramId: string, publicUrl: string) {
  if (!canMessage(telegramId)) return;
  const inserted = await database.prepare("INSERT OR IGNORE INTO reminder_sound_sent (telegram_id) VALUES (?)").bind(telegramId).run();
  if (!inserted.meta.changes) return;
  const result = await callBot(token, "sendAudio", {
    chat_id: Number(telegramId),
    audio: `${publicUrl}/sounds/church-bell.mp3`,
    title: "Եկեղեցու զանգ",
    performer: "Apostolic.am",
    caption: "🔔 Որ հիշեցումները գան եկեղեցու զանգով՝\n1. Սեղմիր այս ձայնի ⋮ → «Save for notifications»։\n2. Այս չատում՝ վերևի անունը → Notifications → Sound → «Եկեղեցու զանգ»։",
  });
  if (!result.ok) await database.prepare("DELETE FROM reminder_sound_sent WHERE telegram_id = ?").bind(telegramId).run();
}

type DueRow = { user_id: string; telegram_id: string; chat_id: string; message_id: number; title: string | null; category_name: string | null; question: string | null };

/** Եթե նյութում մարդն ունի չպատասխանված հարց (highlights), հիշեցումը նրա մասին է՝ հարցնել հոգևորականին։ */
function questionOf(row: DueRow) {
  if (!row.question) return null;
  try {
    const value = JSON.parse(row.question) as { quote?: string; note?: string };
    return { quote: (value.quote ?? "").replace(/\s+/g, " ").trim(), note: (value.note ?? "").trim() };
  } catch { return null; }
}

function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Sends a reminder to every browser the reader allowed notifications in; true if any got it. */
async function pushToBrowsers(database: D1Database, keys: PushKeys, row: DueRow, publicUrl: string) {
  const { results } = await database.prepare("SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?")
    .bind(row.user_id).all<PushSubscriptionRow>();
  const materialId = createMaterialId(row.chat_id, row.message_id);
  let delivered = false;
  for (const subscription of results) {
    const question = questionOf(row);
    const outcome = await sendWebPush(subscription, {
      title: question ? "❓ Հարցրեք հոգևորականին" : "🔔 Ժամանակն է կարդալու",
      body: question ? clip(question.note || `«${question.quote}»`, 180) : row.title?.trim() || "Apostolic.am",
      url: `${publicUrl}${materialPath(materialId, row.category_name, { title: row.title })}?reminder=1`,
      tag: `reminder-${materialId}`,
      category: row.category_name,
      // Մեկ սարքի փչացած բանալին չպետք է կանգնեցնի մյուսների հիշեցումները։
    }, keys).catch((error: unknown) => { console.error("reminder push", error); return "failed" as const; });
    if (outcome === "sent") delivered = true;
    console.log(JSON.stringify({ event: "reminder_push", outcome, service: new URL(subscription.endpoint).hostname }));
    if (outcome === "gone") await database.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(subscription.endpoint).run();
  }
  return { delivered, browsers: results.length };
}

/**
 * Sends every reminder (or snooze) that is due, by the bot (Telegram readers) and to the browsers
 * where the reader allowed notifications, then marks it rung.
 */
export async function sendDueReminders(database: D1Database, options: { token: string | null; publicUrl: string; pushKeys: PushKeys | null }, now = Date.now()) {
  const nowIso = new Date(now).toISOString();
  const { results } = await database.prepare(
    `SELECT reminders.user_id, reminders.telegram_id, reminders.chat_id, reminders.message_id, materials.title,
       topics.title AS category_name,
       (SELECT json_object('quote', h.quote, 'note', h.note) FROM highlights AS h
         WHERE h.user_id = reminders.user_id AND h.chat_id = reminders.chat_id AND h.message_id = reminders.message_id
           AND h.kind = 'question' AND h.answered_at IS NULL ORDER BY h.created_at DESC LIMIT 1) AS question
     FROM reading_reminders AS reminders
     LEFT JOIN library_materials AS materials
       ON materials.chat_id = reminders.chat_id AND materials.message_id = reminders.message_id
     LEFT JOIN library_topics AS topics ON topics.id = materials.topic_key
     WHERE reminders.channel = 'push' AND (reminders.remind_at <= ? OR reminders.snoozed_until <= ?)
     ORDER BY reminders.remind_at LIMIT ${BATCH}`,
  ).bind(nowIso, nowIso).all<DueRow>();
  let retried = false;

  for (const row of results) {
    const key = { userId: row.user_id, chatId: row.chat_id, messageId: row.message_id };
    let delivered = false;
    let retry = false;
    if (options.pushKeys) {
      const push = await pushToBrowsers(database, options.pushKeys, row, options.publicUrl);
      delivered ||= push.delivered;
    }
    // Google accounts have no Telegram chat: their reminders ring in the app or the browser only.
    if (options.token && canMessage(row.telegram_id)) {
      const materialId = createMaterialId(row.chat_id, row.message_id);
      const title = row.title?.trim() || "Apostolic.am";
      const question = questionOf(row);
      const text = question
        ? `❓ Հիշեցում. հարցրեք հոգևորականին\n\n«${clip(question.quote, 600)}»${question.note ? `\n\nՁեր հարցը՝ ${clip(question.note, 1500)}` : ""}\n\n${title}`
        : `🔔 Ժամանակն է կարդալու\n\n${title}`;
      const result = await callBot(options.token, "sendMessage", {
        chat_id: Number(row.telegram_id),
        text,
        reply_markup: { inline_keyboard: [[{ text: "📖 Կարդալ", web_app: { url: `${options.publicUrl}${materialPath(materialId, row.category_name, { title: row.title })}` } }]] },
      });
      // A blocked bot or a missing chat can never deliver; anything else is retried next minute.
      if (result.ok) delivered = true;
      else if (!(result.error_code === 403 || result.error_code === 400) && !delivered) retry = true;
    }
    if (retry) { retried = true; continue; }
    await completeReminder(database, key, now);
  }
  // What the clock should do next: a full batch may have left more due; a failed send is retried.
  const remaining: false | "more" | "retry" = retried ? "retry" : results.length === BATCH ? "more" : false;
  return { remaining };
}

// Ինչ է անում այս ֆայլը. ուղարկում է ժամը եկած հիշեցումները (բոտ + բրաուզերի ծանուցումներ, 15-ական) և մեկ անգամ՝ զանգի ձայնը։
// Կանչում է `reminders.server.ts` մուտքը (`workers/clock.ts`, `app/routes/reminders.ts`)։
