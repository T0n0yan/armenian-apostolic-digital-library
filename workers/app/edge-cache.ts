import { contentVersion } from "../../app/data/content-version.server";
import { CHURCH_JSON, CHURCH_ROUTE } from "./church-pages";
import { editorEnabled } from "../../app/data/patarag-book.server";
import { CONTENT_VERSION_KEY } from "../../app/data/site-refresh.server";

/**
 * Էջերի տվյալներ (<էջ>.data), որոնց loader-ները կայքի ներսում նավարկելիս ընթերցողին չեն կարդում
 * (անձնականը՝ /api/personal, app/utils/personal-data.ts). մուտք գործածներն էլ (Mini App) ստանում են
 * նույն պատրաստ պատասխանը cache-ից։ Նոր route ավելացնելիս՝ միայն եթե նրա loader-ը .data-ի համար
 * cookie չի կարդում (tests/telegram-bridge.test.ts-ը ստուգում է)։
 */
const PUBLIC_DATA_ROUTES = new Set(["routes/home", "section", "routes/category", "section-item", "routes/material", "routes/verse", "routes/places", "routes/place"]);

export function isPublicRouteData(url: URL) {
  if (!url.pathname.endsWith(".data")) return false;
  const routes = url.searchParams.get("_routes");
  // Պատարագամատույցը ընթերցողին նույնն է. միայն որտեղ խմբագրիչը միացված է (staging), տերը այլ տարբերակ է տեսնում
  if (routes === "routes/patarag") return !editorEnabled();
  return Boolean(routes) && routes!.split(",").every((id) => PUBLIC_DATA_ROUTES.has(id) || id === CHURCH_ROUTE);
}

export function hasCredentials(request: Request) {
  return request.headers.has("cookie") || request.headers.has("authorization") || request.headers.has("x-telegram-init-data");
}

/** These JSON endpoints carry no per-user data, so signed-in Mini App users share their cache too. */
export const SHARED_JSON = new Set(["/api/glossary", "/api/places-search", "/api/search-page", "/api/search-suggestions", "/api/search-index", "/api/search-texts", ...CHURCH_JSON]);
/**
 * Բովանդակության տարբերակը՝ Cloudflare-ի տեղական cache-ից (15 վ)։ Առանց սրա cache-ից տրվող ամեն էջ
 * նախ գնում էր D1 բազա (150–250 մվ). հիմա բազային հարցնում է 15 վայրկյանը մեկ անգամ։
 */
export async function edgeContentVersion(cache: Cache, context: ExecutionContext, database: D1Database) {
  const key = new Request(CONTENT_VERSION_KEY);
  const hit = await cache.match(key).catch(() => undefined);
  if (hit) return hit.text();
  const value = await contentVersion(database);
  context.waitUntil(cache.put(key, new Response(value, { headers: { "Cache-Control": "public, max-age=15" } })).catch(() => undefined));
  return value;
}

let build: Promise<string> | null = null;
/** React Router-ի build-ի տարբերակը (փոխվում է, երբ փոխվում են JS/CSS ֆայլերը)։ */
export function buildVersion() {
  build ??= import("virtual:react-router/server-build").then((server) => server.assets.version).catch(() => "0");
  return build;
}

/** Today's date in Yerevan (UTC+4, no daylight saving), e.g. 2026-11-08. */
export function yerevanDay() {
  return new Date(Date.now() + 4 * 60 * 60_000).toISOString().slice(0, 10);
}

/** A cached page counts as fresh this long (as before: a new post shows within five minutes). */
export const FRESH_MS = 5 * 60_000;
/** A library page is kept this long and shown at once while a fresh copy is made. */
export const KEEP_MS = 24 * 60 * 60_000;
export const STORED_AT = "X-Stored-At";
/** Պահված էջի բովանդակության տարբերակը (cache-ի բանալու փոխարեն)։ */
export const STORED_VERSION = "X-Stored-Version";
/** Pages whose fresh copy is already being made by this instance (one refresh at a time). */
export const refreshing = new Set<string>();

/** Puts a page into the edge cache (when it may be shared) and returns what the reader gets. */
export function store(cache: Cache, cacheKey: Request, url: URL, request: Request, response: Response, context: ExecutionContext, version: string) {
  if (response.status !== 200 || response.headers.has("set-cookie") || /private|no-store/iu.test(response.headers.get("cache-control") ?? "")) return response;
  // The title index's address carries its version, so it is kept for good, everywhere; without
  // a version it is not cached.
  const phoneIndex = url.pathname === "/api/search-index" || url.pathname === "/api/search-texts";
  const versioned = phoneIndex && response.headers.get("Cache-Control")?.includes("immutable");
  if (phoneIndex && !versioned) return response;
  const copy = new Response(response.body, response);
  const sharedJson = SHARED_JSON.has(url.pathname) || url.pathname.startsWith("/api/categories/");
  if (!import.meta.env.DEV && (sharedJson || isPublicRouteData(url) || !hasCredentials(request))) copy.headers.set("X-Offline-Public", "1");
  copy.headers.set("Cache-Control", versioned ? "public, max-age=31536000, immutable" : `public, max-age=30, s-maxage=${KEEP_MS / 1000}`);
  copy.headers.set(STORED_AT, String(Date.now()));
  copy.headers.set(STORED_VERSION, version);
  context.waitUntil(cache.put(cacheKey, copy.clone()));
  return forClient(copy);
}

/** What the reader's browser gets: its own short lifetime, without the edge's bookkeeping. */
export function forClient(response: Response) {
  const copy = new Response(response.body, response);
  // Երբ է պատրաստվել էջը (սերվերի ժամով). հեռախոսը դրանով է համեմատում՝ փոխվե՞լ է արդյոք հետո։
  const madeAt = copy.headers.get(STORED_AT);
  if (madeAt) copy.headers.set("X-Made-At", madeAt);
  copy.headers.delete(STORED_AT);
  copy.headers.delete(STORED_VERSION);
  if (!copy.headers.get("Cache-Control")?.includes("immutable")) copy.headers.set("Cache-Control", "public, max-age=30");
  return copy;
}

/** Բովանդակության և build-ի տարբերակները. service worker-ը դրանցով է իմանում, որ պահված էջերը հնացել են։ */
export function withVersions(response: Response, version: string, build: string) {
  const copy = new Response(response.body, response);
  copy.headers.set("X-Content-Version", version);
  copy.headers.set("X-Build", build);
  return copy;
}

/** Server-Timing՝ բրաուզերի DevTools-ում և smoke ստուգման մեջ երևում է՝ էջը cache-ից էր, թե ոչ, և քանի մվ։ */
export function timed(response: Response, cacheState: "hit" | "stale" | "miss" | "bypass", started: number) {
  const copy = new Response(response.body, response);
  copy.headers.append("Server-Timing", `edge;desc="${cacheState}", app;dur=${Date.now() - started}`);
  return copy;
}

// Ինչ է անում այս ֆայլը. էջերի պահումը Cloudflare-ի edge cache-ում. ինչ կարելի է կիսել բոլորի հետ, բովանդակության և build-ի տարբերակը,
// Երևանի օրը, պահելն ու ընթերցողին տալը։ Կանչում է workers/app/handle.ts-ը։
