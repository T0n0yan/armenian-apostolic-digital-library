// Կայքից եկած հարցը (/church/questions) թիմին՝ աջակցության խմբի «Հարցեր հոգևորականին» թեմայում։
// Թեման ստեղծվում է առաջին հարցի ժամանակ (տիրոջ խնդրանքով, 2026-12-17), նրա համարը պահվում է site_settings-ում։
// Չստացվի՝ հարցը գնում է «Կապ» թեմա, ինչպես առաջ։
import { callTelegram, notifyTeam, settings } from "./telegram-bot-replies/telegram.server";

const KEY = "questions_topic";
const TOPIC_NAME = "Հարցեր հոգևորականին";

async function questionsTopic(db: D1Database, token: string, chat: number) {
  const row = await db.prepare("SELECT value FROM site_settings WHERE key = ?").bind(KEY).first<{ value: string }>().catch(() => null);
  if (Number(row?.value)) return Number(row?.value);
  const made = await callTelegram(token, "createForumTopic", { chat_id: chat, name: TOPIC_NAME });
  const id = (made.result as { message_thread_id?: number } | undefined)?.message_thread_id;
  if (!made.ok || !id) return undefined;
  await db.prepare("INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
    .bind(KEY, String(id)).run().catch(() => null);
  return id;
}

/** Ուղարկում է հարցը թիմին. վերադարձնում է՝ հասա՞վ։ */
export async function notifyClergyQuestion(text: string) {
  const { token, relay, db } = settings();
  if (!token || !relay || !db) return false;
  const thread = await questionsTopic(db, token, relay.chat).catch(() => undefined);
  if (thread) {
    const posted = await callTelegram(token, "sendMessage", { chat_id: relay.chat, message_thread_id: thread, text: text.slice(0, 4096), link_preview_options: { is_disabled: true } });
    if (posted.ok) return true;
    // Թեման ջնջել են. հաջորդ անգամ նորը կստեղծվի
    await db.prepare("DELETE FROM site_settings WHERE key = ?").bind(KEY).run().catch(() => null);
  }
  return notifyTeam(text, "contact");
}

// Ինչ է անում այս ֆայլը. կայքի հարցերը Telegram-ի «Հարցեր հոգևորականին» թեմա (չկա՝ ստեղծում է). կանչում է church-questions.tsx-ը։
