/** Մուտքի գաղտնագրության օգնականներ. բոտի token, HMAC ստորագրություն, base64url։ */

import { env } from "cloudflare:workers";

type TelegramEnvironment = Env & {
  TELEGRAM_BOT_TOKEN?: string;
};

export const encoder = new TextEncoder();

export function getBotToken() {
  return (env as TelegramEnvironment).TELEGRAM_BOT_TOKEN?.trim() || null;
}

export async function signHmac(key: Uint8Array, value: Uint8Array) {
  const keyBuffer = Uint8Array.from(key).buffer;
  const valueBuffer = Uint8Array.from(value).buffer;
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, valueBuffer));
}

export function encodeBase64Url(value: string) {
  const bytes = encoder.encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeBase64Url(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return new TextDecoder().decode(
    Uint8Array.from(binary, (character) => character.charCodeAt(0)),
  );
}

export async function getSessionKey(botToken: string) {
  return signHmac(encoder.encode("LibraryTelegramSession"), encoder.encode(botToken));
}

// Ինչ է անում այս ֆայլը. բոտի token-ը կարդալը, HMAC-SHA256 ստորագրությունը և session-ի բանալին, base64url կոդավորումը։
// Կանչում են `session.server.ts`, `init-data.server.ts`, `state.server.ts` և `login.server.ts` ֆայլերը։
