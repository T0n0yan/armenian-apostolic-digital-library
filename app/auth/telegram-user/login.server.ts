/** Մուտքի ստեղծում (Mini App, Telegram Login) և ընթերցողի գրառումը `app_users`-ում։ */

import { validateTelegramLoginData } from "../telegram-login";
import { getBotToken } from "./crypto.server";
import { validateTelegramInitData } from "./init-data.server";
import { createSessionCookie } from "./session.server";
import { isLocalDevelopmentRequest, type TelegramUserIdentity } from "./state.server";

/** The bot's numeric id (the token's first part), which Telegram's sign-in page asks for. */
export function telegramBotId() {
  return getBotToken()?.split(":")[0] || null;
}

/** Signs a browser reader in with the Telegram Login result; the same account as in the Mini App. */
export async function createTelegramLoginSession(request: Request, data: Record<string, unknown>) {
  const botToken = getBotToken();
  if (!botToken) return null;
  const user = await validateTelegramLoginData(data, botToken);
  if (!user) return null;
  const cookie = await createSessionCookie(request, { ...user, provider: "telegram" });
  if (!cookie) return null;
  return { user: { ...user, source: "telegram" as const }, cookie };
}

export async function createTelegramSession(request: Request, initData: string) {
  const botToken = getBotToken();
  if (!botToken || isLocalDevelopmentRequest(request)) return null;
  const user = await validateTelegramInitData(initData, botToken);
  if (!user) return null;
  const cookie = await createSessionCookie(request, { ...user, provider: "telegram" });
  if (!cookie) return null;
  return { user: { ...user, source: "telegram" as const }, cookie };
}

export async function upsertAppUser(
  database: D1Database,
  user: TelegramUserIdentity,
) {
  await database
    .prepare(
      `INSERT INTO app_users (id, telegram_id, display_name, username)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         display_name = excluded.display_name,
         username = excluded.username,
         last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       -- D1 bills row writes: touch the row only when something changed or a few hours passed.
       WHERE app_users.display_name IS NOT excluded.display_name
         OR app_users.username IS NOT excluded.username
         OR app_users.last_seen_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 hours')`,
    )
    .bind(user.id, user.telegramId, user.displayName, user.username)
    .run();
}

// Ինչ է անում այս ֆայլը. ստեղծում է մուտքը Mini App-ի initData-ով կամ Telegram Login-ով, տալիս բոտի id-ն և գրանցում/թարմացնում
// ընթերցողին `app_users`-ում։ Կանչվում է `telegram-user.server.ts` մուտքի միջոցով (մուտքի route-եր)։
