// Ընթերցողի մուտքի կետ. մասերը՝ app/auth/telegram-user/ թղթապանակում (`state`, `session`, `login`, `init-data`, `crypto`)։
export { type TelegramUserIdentity, type TelegramUserState, getTelegramUserCacheScope, getOptionalTelegramUser, getTelegramUserState, requireTelegramUser, requireSameOriginUserRequest } from "./telegram-user/state.server";
export { createSessionCookie, revokeAllSessions, clearSessionCookie } from "./telegram-user/session.server";
export { telegramBotId, createTelegramLoginSession, createTelegramSession, upsertAppUser } from "./telegram-user/login.server";

// Ինչ է անում այս ֆայլը. ընթերցողի մուտքը (Telegram Mini App, Telegram Login, Google)՝ ստորագրված session cookie,
// ստուգում, ելք և app_users աղյուսակը։ Կանչում են root.tsx-ը, մուտքի route-երը և բոլոր այն էջերը, որ ճանաչում են ընթերցողին։
