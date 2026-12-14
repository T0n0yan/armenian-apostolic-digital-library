/** Ով է մուտք գործած այս հարցման մեջ (մեկ անգամ հաշվված), պարտադիր մուտք, նույն կայքից կանչ։ */

import { env } from "cloudflare:workers";

import { cacheEpoch } from "../../data/site-refresh.server";
import { readCookie, toHex } from "../auth-helpers";
import { encoder, getBotToken, getSessionKey, signHmac } from "./crypto.server";
import { readSignedSession, SESSION_COOKIE, type SessionPayload } from "./session.server";

export type TelegramUserIdentity = Omit<SessionPayload, "expiresAt"> & {
  source: "telegram" | "google" | "local-development";
};

export type TelegramUserState =
  | { status: "authenticated"; user: TelegramUserIdentity }
  | { status: "guest" | "invalid" | "unavailable"; user: null };

export async function getTelegramUserCacheScope(user: TelegramUserIdentity | null) {
  // The site's cache version is part of the scope, so "refresh now" also clears what open pages
  // keep in memory.
  const epoch = await cacheEpoch(env.DB).catch(() => "0");
  if (!user) return `guest:${epoch}`;
  const botToken = getBotToken();
  if (!botToken) return `guest:${epoch}`;
  const key = await getSessionKey(botToken);
  const signature = await signHmac(key, encoder.encode(user.id));
  return `telegram:${toHex(signature).slice(0, 32)}:${epoch}`;
}

// Միայն ծրագրավորողի համակարգչում (`pnpm dev`)՝ localhost կամ տան Wi-Fi-ի հասցե (հեռախոսից փորձելու համար)։
// Պռոդի build-ում DEV=false է, ֆունկցիան միշտ false է վերադարձնում։
export function isLocalDevelopmentRequest(request: Request) {
  if (!import.meta.env.DEV) return false;
  const hostname = new URL(request.url).hostname.replace(/^\[|\]$/g, "");
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") {
    return true;
  }

  const octets = hostname.split(".").map(Number);
  if (
    octets.length !== 4 ||
    octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
  ) {
    return false;
  }

  const [first, second] = octets;
  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

export async function getOptionalTelegramUser(
  request: Request,
): Promise<TelegramUserIdentity | null> {
  return (await getTelegramUserState(request)).user;
}

const stateCache = new WeakMap<Request, Promise<TelegramUserState>>();
export function getTelegramUserState(request: Request): Promise<TelegramUserState> {
  // Memoize per request. մեկ հարցման մեջ մուտքի ստուգումը (և նրա DB-ընթերցումը) միայն մեկ անգամ։
  const cached = stateCache.get(request);
  if (cached) return cached;
  const promise = resolveTelegramUserState(request);
  stateCache.set(request, promise);
  return promise;
}

async function resolveTelegramUserState(request: Request): Promise<TelegramUserState> {
  if (isLocalDevelopmentRequest(request)) {
    return { status: "authenticated", user: {
      id: "local-development",
      telegramId: "local-development",
      displayName: "Փորձնական օգտվող",
      username: null,
      source: "local-development",
    } };
  }

  const botToken = getBotToken();
  if (!botToken) return { status: "unavailable", user: null };
  if (!readCookie(request, SESSION_COOKIE)) return { status: "guest", user: null };
  const payload = await readSignedSession(request, botToken);
  if (!payload) return { status: "invalid", user: null };
  // «Ելք բոլոր սարքերից». եթե cookie-ի թիվը հին է, մուտքը չեղյալ է։ Հին cookie-ներ (առանց epoch)՝ բաց թողնել։
  if (typeof payload.epoch === "number") {
    const row = await env.DB.prepare("SELECT session_epoch FROM app_users WHERE id = ?").bind(payload.id).first<{ session_epoch: number }>().catch(() => null);
    if (row && row.session_epoch !== payload.epoch) return { status: "invalid", user: null };
  }

  return { status: "authenticated", user: { ...payload, source: payload.provider ?? "telegram" } };
}

export async function requireTelegramUser(request: Request) {
  const user = await getOptionalTelegramUser(request);
  if (!user) {
    throw new Response("Telegram authentication is required.", {
      status: 401,
      statusText: "Unauthorized",
    });
  }
  return user;
}

export function requireSameOriginUserRequest(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  if (request.headers.get("origin") !== requestOrigin) {
    throw new Response("Cross-origin request is not allowed.", {
      status: 403,
      statusText: "Forbidden",
    });
  }
}

// Ինչ է անում այս ֆայլը. cookie-ից գտնում է մուտք գործած ընթերցողին (կամ guest/invalid/unavailable), պահում հարցման համար,
// տալիս cache-ի շրջանակը և պահանջում մուտք։ Կանչվում է `telegram-user.server.ts` մուտքի միջոցով (root.tsx, API-ներ, էջեր)։
