/** Ստորագրված session cookie-ն. ստեղծել, կարդալ, ջնջել, «Ելք բոլոր սարքերից»։ */

import { env } from "cloudflare:workers";

import { readCookie, toHex, constantTimeEqual } from "../auth-helpers";
import { decodeBase64Url, encodeBase64Url, encoder, getBotToken, getSessionKey, signHmac } from "./crypto.server";

export type SessionPayload = {
  id: string;
  /** Telegram user id; for Google accounts "google:<sub>" (no bot can message them). */
  telegramId: string;
  displayName: string;
  username: string | null;
  provider?: "telegram" | "google";
  /** «Ելք բոլոր սարքերից». cookie-ի թիվը պետք է համընկնի app_users.session_epoch-ին (A-08)։ */
  epoch?: number;
  expiresAt: number;
};

export const SESSION_COOKIE = "library_telegram_session";
const SESSION_SECONDS = 60 * 60 * 24 * 30;

export async function readSignedSession(request: Request, botToken: string) {
  const cookie = readCookie(request, SESSION_COOKIE);
  if (!cookie) return null;
  const separator = cookie.lastIndexOf(".");
  if (separator < 1) return null;

  const encodedPayload = cookie.slice(0, separator);
  const receivedSignature = cookie.slice(separator + 1);
  const sessionKey = await getSessionKey(botToken);
  const calculatedSignature = toHex(
    await signHmac(sessionKey, encoder.encode(encodedPayload)),
  );
  if (!constantTimeEqual(receivedSignature, calculatedSignature)) return null;

  try {
    const payload = JSON.parse(decodeBase64Url(encodedPayload)) as SessionPayload;
    if (
      typeof payload.id !== "string" ||
      typeof payload.telegramId !== "string" ||
      typeof payload.displayName !== "string" ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/** A signed session cookie for a signed-in reader (Telegram or Google). */
export async function createSessionCookie(request: Request, identity: Omit<SessionPayload, "expiresAt">) {
  const botToken = getBotToken();
  if (!botToken) return null;
  const row = await env.DB.prepare("SELECT session_epoch FROM app_users WHERE id = ?").bind(identity.id).first<{ session_epoch: number }>().catch(() => null);
  const payload: SessionPayload = { ...identity, epoch: row?.session_epoch ?? 0, expiresAt: Date.now() + SESSION_SECONDS * 1000 };
  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const signature = toHex(
    await signHmac(await getSessionKey(botToken), encoder.encode(encodedPayload)),
  );
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodedPayload}.${signature}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; SameSite=Lax${secure}`;
}

/** «Ելք բոլոր սարքերից». բարձրացնում է session_epoch-ը, բոլոր հին cookie-ները դադարում են գործել։ */
export async function revokeAllSessions(userId: string) {
  await env.DB.prepare("UPDATE app_users SET session_epoch = session_epoch + 1 WHERE id = ?").bind(userId).run().catch(() => undefined);
}

/** Signs the reader out. */
export function clearSessionCookie(request: Request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure}`;
}

// Ինչ է անում այս ֆայլը. ընթերցողի session cookie-ն (`library_telegram_session`)՝ ստորագրված բոտի token-ից ստացված բանալիով,
// 30 օր, `session_epoch`-ով։ Կանչում են `state.server.ts`-ը, `login.server.ts`-ը և `telegram-user.server.ts` մուտքը։
