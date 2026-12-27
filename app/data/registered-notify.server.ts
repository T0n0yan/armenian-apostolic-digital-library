// Նոր գրանցում. ընթերցողը առաջին անգամ է մտնում կայք կամ Mini App (Google կամ Telegram), թիմը ստանում է
// հաղորդագրություն աջակցության խմբի «Գրանցվածներ» թեմայում։ Առաջ ծանուցումը գալիս էր միայն Telegram-ի
// ծառայողական նշանից, որը Google-ով մտնողների համար երբեք չէր գալիս։
import type { TelegramUserIdentity } from "../auth/telegram-user/state.server";
import { upsertAppUser } from "../auth/telegram-user.server";
import { callTelegram, settings } from "./telegram-bot-replies/telegram.server";

export type SignInVia = "Google" | "Telegram (կայք)" | "Mini App";

/** Թիմին՝ «🆕 Գրանցվեց». ձախողումը մուտքը չի կոտրում։ */
export async function notifyRegistered(user: TelegramUserIdentity, via: SignInVia) {
  const { token, relay } = settings();
  if (!token || !relay) return false;
  const who = [user.displayName, user.username ? (via === "Google" ? user.username : `@${user.username}`) : ""].filter(Boolean).join(" ") || "Անանուն";
  const text = `🆕 Գրանցվեց (${via}) · ${who} · #u${user.telegramId.replace(/^google:/u, "g")}`;
  const posted = await callTelegram(token, "sendMessage", { chat_id: relay.chat, message_thread_id: relay.registered, text });
  return Boolean(posted.ok || (relay.registered && (await callTelegram(token, "sendMessage", { chat_id: relay.chat, text })).ok));
}

/** Գրանցում/թարմացում app_users-ում. եթե ընթերցողը նոր է՝ ծանուցում թիմին։ Կանչվում է միայն մուտքի պահին։ */
export async function signInAppUser(database: D1Database, user: TelegramUserIdentity, via: SignInVia) {
  const known = await database.prepare("SELECT 1 FROM app_users WHERE id = ?").bind(user.id).first().catch(() => true);
  await upsertAppUser(database, user);
  if (!known) await notifyRegistered(user, via).catch(() => false);
}

// Ինչ է անում այս ֆայլը. մուտքի պահին գրանցում է ընթերցողին և նորերի մասին ծանուցում թիմին Telegram-ում.
// կանչում են auth-google-callback.ts, auth-telegram.tsx, telegram-session.ts։
