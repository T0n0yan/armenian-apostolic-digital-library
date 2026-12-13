import { pushKeysFrom, sendWebPush, type PushSubscriptionRow } from "../../app/data/web-push.server";
import { PRIVATE_CHAT_OPEN, type ChatSide } from "../../app/utils/private-chat";
import { parseLetter } from "../../app/utils/private-letter";
import { getState, memberIds, setState } from "./state";

export type ChatEnv = {
  DB: D1Database;
  TELEGRAM_BOT_TOKEN?: string;
  PUBLIC_URL?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_JWK?: string;
  VAPID_SUBJECT?: string;
};

/** Telegram-ում ուղարկված ծանուցումները, որ կարդալուց հետո ջնջվեն։ */
type Sent = { chat: number; message: number };

/** Այս կողմի բոլոր հաշիվները. մտածները (members) և ստացողի համար՝ նաև կարգավորման id-ները։ */
async function accountsOf(sql: SqlStorage, env: ChatEnv, side: ChatSide) {
  const ids = new Set(memberIds(sql, side));
  if (side === "b") {
    const row = await env.DB.prepare("SELECT value FROM site_settings WHERE key = 'private_letter'").first<{ value: string }>().catch(() => null);
    for (const id of parseLetter(row?.value).recipientIds) ids.add(id);
  }
  return [...ids].slice(0, 20);
}

/** Web Push՝ այս հաշիվների բոլոր սարքերին. չգործող բաժանորդագրությունները ջնջվում են։ */
async function pushTo(env: ChatEnv, ids: string[], marks: string, body: string, url: string, tag: string) {
  const keys = pushKeysFrom(env);
  if (!keys) return;
  const { results } = await env.DB.prepare(`SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id IN (${marks})`).bind(...ids).all<PushSubscriptionRow>();
  for (const subscription of results) {
    const outcome = await sendWebPush(subscription, { kind: "quiet", title: "Apostolic.am", body, url, tag }, keys).catch(() => "failed" as const);
    if (outcome === "gone") await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(subscription.endpoint).run();
  }
}

/** Լուռ Telegram հաղորդագրություն «Բացել» կոճակով. վերադարձնում է ուղարկվածները (հետո ջնջելու համար)։ */
async function telegramTo(env: ChatEnv, token: string, ids: string[], marks: string, text: string, url: string) {
  const people = await env.DB.prepare(`SELECT DISTINCT telegram_id FROM app_users WHERE id IN (${marks})`).bind(...ids).all<{ telegram_id: string }>();
  const sent: Sent[] = [];
  for (const { telegram_id: chat } of people.results) {
    if (!/^\d+$/u.test(chat)) continue;
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: Number(chat), text, disable_notification: true, protect_content: true,
        reply_markup: { inline_keyboard: [[{ text: "Բացել", web_app: { url } }]] },
      }),
    }).catch(() => null);
    const body = await response?.json<{ ok?: boolean; result?: { message_id?: number } }>().catch(() => null);
    if (body?.ok && body.result?.message_id) sent.push({ chat: Number(chat), message: body.result.message_id });
  }
  return sent;
}

async function deleteSent(token: string, value: string | null) {
  let sent: Sent[] = [];
  try { sent = JSON.parse(value ?? "[]") as Sent[]; } catch { sent = []; }
  for (const item of sent) {
    await fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: item.chat, message_id: item.message }),
    }).catch(() => null);
  }
}

const siteOf = (env: ChatEnv) => (env.PUBLIC_URL ?? "https://apostolic.am").replace(/\/$/u, "");

/**
 * Ծանուցում՝ առանց ձայնի և առանց տեքստի (ոչ ոք չի տեսնի, թե ինչ է գրված կամ ումից է)։
 * Մեկ անգամ՝ մինչև կարդալը. մյուս հաղորդագրությունները նոր ծանուցում չեն ուղարկում։
 */
export async function notify(sql: SqlStorage, env: ChatEnv, side: ChatSide) {
  if (getState(sql, `notified_${side}`) !== null) return;
  setState(sql, `notified_${side}`, "[]");
  const ids = await accountsOf(sql, env, side);
  if (!ids.length) return;
  const marks = ids.map(() => "?").join(",");
  await pushTo(env, ids, marks, "Նոր ծանուցում", "/namak", "quiet");
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  const sent = await telegramTo(env, token, ids, marks, "🔔 Նոր ծանուցում", `${siteOf(env)}/namak`);
  setState(sql, `notified_${side}`, JSON.stringify(sent));
}

/**
 * «Նա կայքում է»՝ միայն տիրոջը, առանց ձայնի և առանց անվան։ Նախորդ նման ծանուցումը Telegram-ից
 * ջնջվում է, որ զրույցում կուտակված չլինեն։
 */
export async function notifyPresence(sql: SqlStorage, env: ChatEnv) {
  const ids = await accountsOf(sql, env, "a");
  if (!ids.length) return;
  const marks = ids.map(() => "?").join(",");
  const text = "🟢 Նա հիմա կայքում է";
  // Չատը փակ է. ծանուցումը բացում է գլխավոր էջը, ոչ թե /namak-ը։
  const openPath = PRIVATE_CHAT_OPEN ? "/namak" : "/";
  await pushTo(env, ids, marks, text, openPath, "presence");
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await deleteSent(token, getState(sql, "presence_sent"));
  const sent = await telegramTo(env, token, ids, marks, text, `${siteOf(env)}${openPath}`);
  setState(sql, "presence_sent", JSON.stringify(sent));
}

/** Կարդալուց հետո Telegram-ի ծանուցումը ջնջվում է, և հաջորդ նոր հաղորդագրությունը նորից կծանուցի։ */
export async function clearNotifications(sql: SqlStorage, env: ChatEnv, side: ChatSide) {
  const value = getState(sql, `notified_${side}`);
  if (value === null) return;
  setState(sql, `notified_${side}`, null);
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await deleteSent(token, value);
}

// Ինչ է անում այս ֆայլը. անձնական չատի լուռ ծանուցումները (Web Push և Telegram)՝ «Նոր ծանուցում» և «Նա կայքում է»,
// և կարդալուց հետո դրանց ջնջումը։ Կանչում է workers/chat-room.ts-ը։
