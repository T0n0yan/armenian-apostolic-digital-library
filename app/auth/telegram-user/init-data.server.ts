/** Telegram Mini App-ի initData-ի ստուգումը (Telegram-ի ստորագրություն, ժամկետ, օգտատեր)։ */

import { constantTimeEqual, toHex } from "../auth-helpers";
import { encoder, signHmac } from "./crypto.server";

type TelegramInitUser = {
  id?: number | string;
  first_name?: string;
  last_name?: string;
  username?: string;
};

const INIT_DATA_MAX_AGE_SECONDS = 60 * 60 * 24;

export async function validateTelegramInitData(initData: string, botToken: string) {
  if (!initData || initData.length > 16_384) return null;

  const parameters = new URLSearchParams(initData);
  const receivedHash = parameters.get("hash")?.toLowerCase();
  const authDate = Number(parameters.get("auth_date"));
  const userJson = parameters.get("user");
  if (!receivedHash || !/^[a-f0-9]{64}$/.test(receivedHash) || !userJson) return null;

  const now = Math.floor(Date.now() / 1000);
  if (
    !Number.isInteger(authDate) ||
    authDate > now + 300 ||
    now - authDate > INIT_DATA_MAX_AGE_SECONDS
  ) {
    return null;
  }

  parameters.delete("hash");
  const dataCheckString = Array.from(parameters.entries())
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = await signHmac(
    encoder.encode("WebAppData"),
    encoder.encode(botToken),
  );
  const calculatedHash = toHex(
    await signHmac(secretKey, encoder.encode(dataCheckString)),
  );
  if (!constantTimeEqual(receivedHash, calculatedHash)) return null;

  try {
    const user = JSON.parse(userJson) as TelegramInitUser;
    const telegramId = String(user.id ?? "");
    if (!/^\d{1,20}$/.test(telegramId)) return null;
    const displayName = [user.first_name, user.last_name]
      .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
      .join(" ")
      .trim()
      .slice(0, 160);
    if (!displayName) return null;

    return {
      id: `telegram:${telegramId}`,
      telegramId,
      displayName,
      username:
        typeof user.username === "string" && user.username.trim()
          ? user.username.trim().slice(0, 64)
          : null,
    };
  } catch {
    return null;
  }
}

// Ինչ է անում այս ֆայլը. ստուգում է Mini App-ից եկած initData-ն (hash, auth_date ≤ 24 ժամ, user) և տալիս ընթերցողին։
// Կանչում է `login.server.ts`-ի `createTelegramSession`-ը։
