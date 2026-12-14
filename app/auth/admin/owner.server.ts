/** Տիրոջ հաշիվները (OWNER_ACCOUNTS) և դրանց կապված հաշիվները (alias)։ */

import { env } from "cloudflare:workers";

/**
 * OWNER_ACCOUNTS. ստորակետով՝ Google էլ. հասցեներ և @Telegram username-ներ։ Google-ի էլ. հասցեն
 * հաստատված է Google-ի կողմից, Telegram-ի username-ը՝ Telegram-ի ստորագրված մուտքով։
 */
export function accountList(name: "OWNER_ACCOUNTS" | "CHAT_OWNER_ACCOUNTS") {
  return (((env as unknown as Record<string, unknown>)[name] as string | undefined) ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);
}

export function isOwnerAccount(user: { id: string; username: string | null; source: string }, list = accountList("OWNER_ACCOUNTS")) {
  if (!list.length) return false;
  // Անփոփոխ ինքնությամբ. user.id-ն «telegram:<թիվ>» կամ «google:<sub>» է, երբեք չի փոխվում (A-03)։
  if (list.includes(user.id.toLowerCase())) return true;
  // Google-ի էլ. հասցեն հաստատված է Google-ի կողմից, ապահով է։ (Telegram username-ը փոփոխելի է՝ այլևս չի ընդունվում։)
  if (user.source === "google" && user.username && list.includes(user.username.toLowerCase())) return true;
  return false;
}

/** Այս հաշվին կապված մյուս հաշիվները (օր.՝ Telegram-ին կապված Google). մեկ հարցման մեջ մեկ անգամ։ */
const aliasCache = new WeakMap<Request, Promise<{ id: string; username: string | null }[]>>();
export function linkedAliases(request: Request, database: D1Database, userId: string) {
  const cached = aliasCache.get(request);
  if (cached) return cached;
  const promise = database
    .prepare("SELECT users.id, users.username FROM account_links AS links JOIN app_users AS users ON users.id = links.alias_id WHERE links.user_id = ?")
    .bind(userId).all<{ id: string; username: string | null }>()
    .then((result) => result.results)
    .catch(() => []);
  aliasCache.set(request, promise);
  return promise;
}

/**
 * OWNER_ACCOUNTS-ի հաշիվ է՝ ինքը կամ դրան կապվածը։ Google-ը Telegram-ին կապելուց հետո Google-ով մտնելիս
 * բացվում է Telegram հաշիվը, իսկ Gmail-ը մնում է կապված (alias) հաշվում. առանց սրա տերը կկորցներ իր իրավունքը։
 */
export async function isOwnerIdentity(request: Request, database: D1Database, user: { id: string; username: string | null; source: string }, list = accountList("OWNER_ACCOUNTS")) {
  if (isOwnerAccount(user, list)) return true;
  if (!list.length) return false;
  const aliases = await linkedAliases(request, database, user.id);
  return aliases.some((alias) => isOwnerAccount({ id: alias.id, username: alias.username, source: alias.id.startsWith("google:") ? "google" : "telegram" }, list));
}

// Ինչ է անում այս ֆայլը. որոշում է՝ հաշիվը տիրոջն է՞ (ինքը կամ դրան կապված Google/Telegram հաշիվը)։
// Կանչում են `require.server.ts`-ը և `admin.server.ts` մուտքի միջոցով այլ ֆայլեր (օր.՝ անձնական չատը)։
