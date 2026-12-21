import { env } from "cloudflare:workers";
import { type SupportKind, type WriteAccess } from "../../utils/support-relay";

type BotEnv = {
  TELEGRAM_BOT_TOKEN?: string; PUBLIC_URL?: string; SUPPORT_URL?: string;
  SUPPORT_CHAT_ID?: string; SUPPORT_TOPIC_SUPPORT?: string; SUPPORT_TOPIC_CONTACT?: string; SUPPORT_TOPIC_PLACES?: string; SUPPORT_TOPIC_REGISTERED?: string;
  DB?: D1Database;
};
type User = { id: number; is_bot?: boolean; first_name?: string; last_name?: string; username?: string; language_code?: string };
export type Message = {
  message_id: number;
  message_thread_id?: number;
  is_topic_message?: boolean;
  chat: { id: number; type: string };
  from?: User;
  text?: string;
  caption?: string;
  photo?: Array<{ file_id: string; width?: number; height?: number }>; video?: { file_id: string };
  document?: unknown; audio?: unknown; voice?: unknown; animation?: unknown;
  location?: { latitude: number; longitude: number };
  reply_to_message?: Message;
  write_access_allowed?: WriteAccess;
  /** Կայքում Telegram-ով մուտք (oauth.telegram.org, request_access=write)՝ դոմենը։ */
  connected_website?: string;
};
type CallbackQuery = { id: string; data?: string; from: User; message?: { chat: { id: number }; message_id: number } };
export type Update = { message?: Message; callback_query?: CallbackQuery };


export function settings() {
  const { TELEGRAM_BOT_TOKEN: token, PUBLIC_URL: site, SUPPORT_URL: support, SUPPORT_CHAT_ID: supportChat, SUPPORT_TOPIC_SUPPORT: supportTopic, SUPPORT_TOPIC_CONTACT: contactTopic, SUPPORT_TOPIC_PLACES: placesTopic, SUPPORT_TOPIC_REGISTERED: registeredTopic, DB: db } = env as BotEnv;
  const topic = (value?: string) => Number(value?.trim()) || undefined;
  return {
    token: token?.trim() || null,
    site: (site || "https://apostolic.am").replace(/\/+$/u, ""),
    support: support?.trim() || null,
    // The private group where readers' messages arrive (empty: the relay is off).
    relay: Number(supportChat?.trim()) ? { chat: Number(supportChat), topics: { support: topic(supportTopic), contact: topic(contactTopic) } as Record<SupportKind, number | undefined>, places: topic(placesTopic), registered: topic(registeredTopic) } : null,
    db: db ?? null,
  };
}

export async function callTelegram(token: string, method: string, body: unknown) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  return (await response?.json().catch(() => null) as { ok?: boolean; result?: unknown; description?: string } | null) ?? { ok: false };
}

/**
 * Հաղորդագրություն թիմին՝ աջակցության խմբի թեմայում (places՝ սրբավայրերի ձևից, contact՝ /church/questions-ի հարցերից).
 * թեման չկա՝ խմբի General-ում։ Բոտը կամ խումբը կարգավորված չէ՝ ոչինչ չի արվում։
 */
export async function notifyTeam(text: string, where: "places" | "contact") {
  const { token, relay } = settings();
  if (!token || !relay) return false;
  const thread = where === "places" ? relay.places : relay.topics.contact;
  const send = (target: { chat_id: number; message_thread_id?: number }) =>
    callTelegram(token, "sendMessage", { ...target, text: text.slice(0, 4096), link_preview_options: { is_disabled: true } });
  const posted = await send({ chat_id: relay.chat, message_thread_id: thread });
  return Boolean(posted.ok || (thread && (await send({ chat_id: relay.chat })).ok));
}

/** Հաղորդագրություն թիմի խմբի «General» թեմայում (օր.՝ կասկածելի արտաքին հղման մասին)։ */
export async function notifyTeamGeneral(text: string) {
  const { token, relay } = settings();
  if (!token || !relay) return false;
  const posted = await callTelegram(token, "sendMessage", { chat_id: relay.chat, text: text.slice(0, 4096), link_preview_options: { is_disabled: true } });
  return Boolean(posted.ok);
}

/** The secret Telegram sends with every webhook call, derived from the bot token. */
export async function webhookSecret(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`library-webhook:${token}`));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 48);
}

// Ինչ է անում այս ֆայլը. բոտի կարգավորումները (token, կայքի հասցե, աջակցության խումբ), Telegram API-ի կանչը,
// թիմին հաղորդագրություն (սրբավայրեր, ընթերցողների հարցեր) և webhook-ի գաղտնի բանալին։ Կանչում են telegram-bot-replies/ մյուս մասերը և մուտքը։
