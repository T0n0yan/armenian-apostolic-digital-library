import { createRequestHandler } from "react-router";

import { contentVersion } from "../app/data/content-version.server";
import { CONTENT_VERSION_KEY } from "../app/data/site-refresh.server";
import { dispatchCloudSync } from "../app/data/site-refresh.server";
import { ensureWebhookUpdates } from "../app/data/telegram-bot-replies.server";
import { removeOldData } from "../app/data/retention.server";
import { removeOldStories } from "../app/data/stories.server";
import { removeStalePendingPhotos } from "../app/data/place-web.server";
import { openChatSocket, readChatBackground, readChatFile, uploadChatFile } from "../app/data/private-chat.server";
import { CHAT_BACKGROUND_PATH, CHAT_SOCKET_PATH, CHAT_UPLOAD_PATH, PRIVATE_CHAT_OPEN } from "../app/utils/private-chat";
import { isLibraryPath } from "../app/utils/material-path";
import { detectBot } from "../app/utils/bots";
import { recordBotHit } from "../app/data/visitors.server";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export { Clock } from "./clock";
export { ChatRoom } from "./chat-room";

/** Կիրակի 09:07 UTC = 13:07 Երևան։ */
const SUNDAY_CRON = "7 9 * * SUN";

type SyncEnv = { GITHUB_SYNC_TOKEN?: string; GITHUB_SYNC_REPO?: string; SYNC_ON_POSTS?: string };
type ClockEnv = { CLOCK?: DurableObjectNamespace<import("./clock").Clock> };

// Nothing wakes the Worker every minute any more (each wake-up counts against the free plan):
// new posts start the sync through the bot's webhook and the Clock, reminders wake the Clock at
// their own minute, and a cron once a night does what no event announces (workers/clock.ts).

const MEDIA_EDGE_SECONDS = 86_400;
const MEDIA_WARM_MAX_BYTES = 40 * 1024 * 1024;

/**
 * Pictures and recordings from R2, kept in Cloudflare's edge cache: a repeat request (another
 * reader, or the next part of a recording) is answered there without D1 or R2. Versioned URLs
 * (?v=…) change when the file changes, so browsers may keep them for a year. A deleted post's
 * file leaves the edge within a day.
 */
async function serveMedia(request: Request, context: ExecutionContext): Promise<Response> {
  const cache = (caches as CacheStorage & { default: Cache }).default;
  const url = new URL(request.url);
  const key = new Request(url.toString(), { method: "GET" });
  const range = request.headers.get("Range");
  // The edge cache answers a Range request from a whole cached file with the right 206 part.
  const cached = await cache.match(range ? new Request(key, { headers: { Range: range } }) : key);
  if (cached) return withBrowserCache(cached, url);
  const response = await requestHandler(request);
  if (response.status === 200) {
    context.waitUntil(cache.put(key, forEdge(response.clone())));
  } else if (response.status === 206) {
    // A recording played in parts: fetch it whole once in the background, so the following
    // parts and other listeners come from the edge.
    const total = Number(response.headers.get("Content-Range")?.split("/")[1] ?? 0);
    if (total > 0 && total <= MEDIA_WARM_MAX_BYTES) {
      context.waitUntil(requestHandler(new Request(key)).then((whole) => whole.status === 200 ? cache.put(key, forEdge(whole)) : undefined).catch(() => undefined));
    }
  }
  return withBrowserCache(response, url);
}

function forEdge(response: Response) {
  const copy = new Response(response.body, response);
  copy.headers.set("Cache-Control", `public, max-age=${MEDIA_EDGE_SECONDS}`);
  return copy;
}

function withBrowserCache(response: Response, url: URL) {
  if (!url.searchParams.has("v") || (response.status !== 200 && response.status !== 206)) return response;
  const copy = new Response(response.body, response);
  copy.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return copy;
}

/** Content-Security-Policy. inline boot-script-ը թույլատրվում է միայն իր հաշով, script-ը՝ միայն մեր և Telegram-ի։ */
function contentSecurityPolicy(env: Env) {
  const media = ((env as unknown as { MEDIA_BASE_URL?: string }).MEDIA_BASE_URL ?? "").trim();
  const mediaSrc = media ? ` ${media}` : "";
  // Անձնական չատի socket-ը (Safari-ի որոշ տարբերակներ 'self'-ով wss չեն թույլատրում)։
  const home = ((env as unknown as { PUBLIC_URL?: string }).PUBLIC_URL ?? "").trim();
  const socketSrc = /^https:\/\//u.test(home) ? ` wss://${new URL(home).host}` : "";
  return [
    "default-src 'self'",
    // 'unsafe-inline'. էջերը edge cache-ում ընդհանուր են, ուստի ամեն հարցման nonce հնարավոր չէ, իսկ
    // React Router-ի տվյալների script-ը ամեն էջում տարբեր է (հաշով չի ծածկվում)։ Ներարկված script-ի
    // տվյալների արտահոսքը փակ է connect-src/img-src/form-action կանոններով։
    // static.cloudflareinsights.com / cloudflareinsights.com՝ Cloudflare Web Analytics (անանուն, առանց cookie)։
    "script-src 'self' 'unsafe-inline' https://telegram.org https://static.cloudflareinsights.com 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${mediaSrc} https://tiles.openfreemap.org`,
    "font-src 'self' data:",
    `connect-src 'self'${socketSrc}${mediaSrc} https://tiles.openfreemap.org https://api.github.com https://cloudflareinsights.com`,
    "worker-src 'self' blob:",
    `media-src 'self' blob:${mediaSrc}`,
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** Security headers on every response. Telegram Web shows the Mini App in a frame, so only it may frame the site. */
function secure(response: Response, env: Env) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(self), payment=(), usb=(), geolocation=(self)");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("Content-Security-Policy", contentSecurityPolicy(env));
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async scheduled(controller, env, context) {
    // Կիրակի 13:07 (Երևան)՝ կիրակնօրյա ծանուցում (առանձին cron, wrangler.jsonc)։
    if (controller.cron === SUNDAY_CRON) {
      const clock = (env as unknown as ClockEnv).CLOCK;
      if (clock) context.waitUntil(clock.get(clock.idFromName("sunday")).startSunday().catch((error: unknown) => console.error("sunday clock", error)));
      return;
    }
    // Once a night: posts deleted in Telegram send no update, so a full sync takes them down;
    // the reminders' clock is set again in case it was lost; the webhook asks for every update; old
    // data is removed (app/data/retention.server.ts).
    const sync = env as unknown as SyncEnv;
    if (sync.SYNC_ON_POSTS === "1") context.waitUntil(dispatchCloudSync(sync));
    const clock = (env as unknown as ClockEnv).CLOCK;
    if (clock) context.waitUntil(clock.get(clock.idFromName("reminders")).scheduleReminders().catch((error: unknown) => console.error("reminder clock", error)));
    context.waitUntil(ensureWebhookUpdates().catch((error: unknown) => console.error("webhook", error)));
    const data = env as unknown as { DB: D1Database; TEST_DATA_DAYS?: string; MEDIA: R2Bucket };
    context.waitUntil(removeOldData(data.DB, data.TEST_DATA_DAYS).catch((error: unknown) => console.error("clean-up", error)));
    // Mini App-ի story-ի ժամանակավոր նկարները (app/data/stories.server.ts)։
    context.waitUntil(removeOldStories(data.MEDIA).catch((error: unknown) => console.error("stories clean-up", error)));
    // «Ավելացնել սրբավայր»-ում ընտրված, բայց չուղարկված նկարները (app/data/place-web.server.ts)։
    context.waitUntil(removeStalePendingPhotos(data.MEDIA).catch((error: unknown) => console.error("pending photos clean-up", error)));
  },
  async fetch(request, env, context) {
    // Անձնական չատի socket-ը (101 պատասխանը չպետք է վերափաթաթվի secure()-ով)։
    const chatPath = new URL(request.url).pathname;
    countBotPage(request, chatPath, env, context);
    if (chatPath === CHAT_SOCKET_PATH) return openChatSocket(request);
    // Չատը փակ է (PRIVATE_CHAT_OPEN). ֆայլերն ու ֆոնը՝ 404։
    if (!PRIVATE_CHAT_OPEN && chatPath.startsWith("/namak/") && chatPath !== CHAT_SOCKET_PATH) return new Response("Not found.", { status: 404 });
    if (chatPath === CHAT_UPLOAD_PATH) return uploadChatFile(request);
    if (chatPath === CHAT_BACKGROUND_PATH) return readChatBackground(request);
    const chatFile = /^\/namak\/file\/(\d{1,12})$/u.exec(chatPath);
    if (chatFile) return readChatFile(request, Number(chatFile[1]));
    // A failure outside the app's own error pages (the database or the platform) still gets a
    // calm page in Armenian instead of the platform's English one.
    const response = secure(await handleWithRetry(request, env, context).catch((error: unknown) => {
      console.error("request failed twice", request.method, new URL(request.url).pathname, error);
      return failurePage(request);
    }), env);
    // Only the real address is indexed; staging and old addresses stay out of search results.
    // Վերահղմանը (www → apostolic.am) noindex չենք դնում. 301-ը բավական է, իսկ noindex-ը շփոթեցնում էր Search Console-ին։
    const isRedirect = response.status >= 300 && response.status < 400;
    if (new URL(request.url).hostname !== "apostolic.am" && !isRedirect) response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  },
} satisfies ExportedHandler<Env>;

/**
 * Ռոբոտների «ման գալը». ամեն էջ (ոչ նկար, ոչ API), որ բացում է ռոբոտը (Google, Bing, GPTBot…), մեկ հաշիվ
 * bot_hits-ում։ Մարդու բրաուզերի հարցումները չեն գրվում։ Քեշից առաջ, որ քեշից տրված էջերն էլ հաշվվեն։
 */
function countBotPage(request: Request, path: string, env: Env, context: ExecutionContext) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  if (/^\/(api|media|assets|og|help-media|thumbs|namak|__)\//u.test(path) || path.endsWith(".data")) return;
  // Ֆայլեր (նկար, js, css)՝ ոչ. robots.txt-ը, sitemap-ը և RSS-ը՝ այո (ռոբոտների համար են)։
  if (/\.[a-z0-9]{2,5}$/iu.test(path) && !/\.(xml|txt)$/iu.test(path)) return;
  const bot = detectBot(request.headers.get("user-agent"));
  if (!bot) return;
  const database = (env as unknown as { DB?: D1Database }).DB;
  if (database) context.waitUntil(recordBotHit(database, bot.id).catch(() => undefined));
}

/**
 * D1 and the platform sometimes fail a request for a moment (a dropped connection, a storage
 * reset, an overloaded database), which Cloudflare advises to simply retry. A read is tried once
 * more before the reader sees an error page; writes are never repeated.
 */
async function handleWithRetry(request: Request, env: Env, context: ExecutionContext) {
  if (request.method !== "GET" && request.method !== "HEAD") return handle(request, env, context);
  try {
    return await handle(request, env, context);
  } catch (error) {
    console.error("request failed, retrying", new URL(request.url).pathname, error);
    await new Promise((resolve) => setTimeout(resolve, 200));
    return handle(request, env, context);
  }
}

function failurePage(request: Request) {
  const accept = request.headers.get("accept") ?? "";
  if (!accept.includes("text/html")) return new Response("Service unavailable", { status: 503, headers: { "Retry-After": "60" } });
  const html = `<!doctype html><html lang="hy"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Կայքը կարճ ժամանակով անհասանելի է — Apostolic.am</title>
<style>:root{color-scheme:light dark;--bg:#f4ead6;--ink:#2a1633;--muted:#6b5a52;--gold:#9a6b1f}@media (prefers-color-scheme:dark){:root{--bg:#120a17;--ink:#f4ead6;--muted:#bfb2a5;--gold:#d9b56f}}
body{margin:0;min-height:100svh;display:grid;place-items:center;background:var(--bg);color:var(--ink);font:16px/1.7 system-ui,sans-serif;padding:16px;box-sizing:border-box}
main{max-width:460px;text-align:center}img{display:block;margin:0 auto;border-radius:16px}h1{font-size:22px;margin:12px 0 6px}p{color:var(--muted);margin:0 0 18px}
a,button{display:inline-block;min-height:44px;padding:10px 18px;border-radius:12px;border:1px solid var(--gold);color:var(--gold);background:none;font:600 14px system-ui,sans-serif;text-decoration:none;cursor:pointer;margin:4px}</style>
<main><img src="/icon-192.png" width="64" height="64" alt="" aria-hidden="true"><h1>Կայքը կարճ ժամանակով անհասանելի է</h1><p>Խնդրում ենք փորձել մի քանի րոպեից։ Եթե խնդիրը կրկնվում է, գրեք մեզ՝ support@apostolic.am</p>
<a href="/">Գլխավոր էջ</a></main></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "60", "Cache-Control": "no-store" } });
}

/**
 * Էջերի տվյալներ (<էջ>.data), որոնց loader-ները կայքի ներսում նավարկելիս ընթերցողին չեն կարդում
 * (անձնականը՝ /api/personal, app/utils/personal-data.ts). մուտք գործածներն էլ (Mini App) ստանում են
 * նույն պատրաստ պատասխանը cache-ից։ Նոր route ավելացնելիս՝ միայն եթե նրա loader-ը .data-ի համար
 * cookie չի կարդում (tests/telegram-bridge.test.ts-ը ստուգում է)։
 */
const PUBLIC_DATA_ROUTES = new Set(["routes/home", "section", "routes/category", "section-item", "routes/material", "routes/verse"]);

function isPublicRouteData(url: URL) {
  if (!url.pathname.endsWith(".data")) return false;
  const routes = url.searchParams.get("_routes");
  return Boolean(routes) && routes!.split(",").every((id) => PUBLIC_DATA_ROUTES.has(id));
}

function hasCredentials(request: Request) {
  return request.headers.has("cookie") || request.headers.has("authorization") || request.headers.has("x-telegram-init-data");
}

/** These JSON endpoints carry no per-user data, so signed-in Mini App users share their cache too. */
const SHARED_JSON = new Set(["/api/glossary", "/api/places-search", "/api/search-page", "/api/search-suggestions", "/api/search-index"]);

async function handle(request: Request, env: Env, context: ExecutionContext): Promise<Response> {
  const started = Date.now();
  // The site lives at its own address (PUBLIC_URL: apostolic.am, staging.apostolic.am). The old
  // workers.dev address and www. move there, keeping the path, so shared links keep working.
  {
    const url = new URL(request.url);
    const home = (env as unknown as { PUBLIC_URL?: string }).PUBLIC_URL;
    if (home) {
      const target = new URL(home);
      // Plain http:// on the site's own address also moves to https://.
      const insecure = url.protocol === "http:" && target.protocol === "https:" && url.hostname === target.hostname;
      // Armenian resolvers kept the domain's first (registrar parking) DNS for up to 12 hours after
      // the move to Cloudflare, so the old address keeps serving the site until that has passed.
      const oldAddressMoves = Date.now() >= Date.parse("2026-10-22T04:00:00Z");
      if (insecure || url.hostname !== target.hostname && (url.hostname.endsWith(".workers.dev") && oldAddressMoves || url.hostname === `www.${target.hostname}`)) {
        url.protocol = target.protocol;
        url.host = target.host;
        return Response.redirect(url.toString(), request.method === "GET" || request.method === "HEAD" ? 301 : 308);
      }
    }
  }
  // Only versioned media (?v=…, which changes with the file) is cached at the edge.
  if (request.method === "GET" && new URL(request.url).pathname.startsWith("/media/") && new URL(request.url).searchParams.has("v")) return serveMedia(request, context);
  {
    const url = new URL(request.url);
    // Moving between pages inside the site fetches "<page>.data" (the home page: "/_root.data");
    // those are cached like the pages themselves, so searching or opening a section from inside
    // the site avoids repeated SSR/SQL work (it still counts as a Worker invocation).
    const page = url.pathname.replace(/\.data$/u, "").replace(/^\/_root$/u, "/");
    const sharedJson = SHARED_JSON.has(url.pathname) || url.pathname.startsWith("/api/categories/");
    const cacheable = request.method === "GET"
      && (sharedJson || isPublicRouteData(url) || !hasCredentials(request))
      && !url.searchParams.has("refresh")
      && (page === "/"
        || page === "/search"
        || page.startsWith("/categories/")
        || page.startsWith("/materials/")
        || isLibraryPath(page)
        || page === "/places" || page.startsWith("/places/")
        || ["/mer-masin", "/kap", "/privacy"].includes(page)
        || url.pathname.startsWith("/api/categories/")
        || url.pathname === "/api/search-page"
        || url.pathname === "/api/places-search"
        || url.pathname === "/api/search-index"
        || url.pathname === "/api/search-suggestions");
    if (!cacheable) return timed(await requestHandler(request), "bypass", started);
    const cache = (caches as CacheStorage & { default: Cache }).default;
    // Cache by URL only, so a cookie never splits or leaks into the shared entry. The key carries
    // the library's content version (a new or changed post, or an admin's «Թարմացնել հիմա»), so a
    // change makes every page fresh at once, while unchanged pages can be kept long.
    const keyUrl = new URL(url);
    // Բովանդակության տարբերակը բանալու մեջ չէ (header է). առաջ ամեն նոր գրառում բոլոր էջերը դարձնում էր
    // «miss», և ամեն քաղաքում առաջին ընթերցողը 1–2 վ սպասում էր։ Հիմա նա ստանում է պատրաստի էջը,
    // իսկ նորը պատրաստվում է հետևում։ Ադմինի «Թարմացնել հիմա»-ն (epoch) դեռ միանգամից թարմացնում է։
    const version = await edgeContentVersion(cache, context, (env as unknown as { DB: D1Database }).DB);
    // Pages that show "today" (the day's verse, saint, readings) change at midnight in Yerevan.
    keyUrl.searchParams.set("__day", yerevanDay());
    // Ամեն deploy-ի JS/CSS ֆայլերը նոր անուններ ունեն, իսկ հինները այլևս չկան. նախորդ build-ի
    // պատրաստ էջը (հին ֆայլերի հղումներով) նոր build-ից հետո չի տրվում։
    keyUrl.searchParams.set("__build", await buildVersion());
    const cacheKey = new Request(keyUrl.toString(), { method: "GET" });
    // Only the library's own pages, which the content version covers, may be shown from an older
    // copy while a fresh one is made; places and other pages stay at most five minutes old.
    const keepStale = isLibraryPath(page) || page === "/" || page.startsWith("/categories/") || page.startsWith("/materials/") || url.pathname.startsWith("/api/categories/");
    const cached = await cache.match(cacheKey);
    if (cached) {
      const age = Date.now() - Number(cached.headers.get(STORED_AT) ?? 0);
      const storedVersion = cached.headers.get(STORED_VERSION) ?? "";
      const sameVersion = storedVersion === version;
      // epoch-ը (տարբերակի առաջին մասը) փոխվում է միայն ադմինի «Թարմացնել հիմա»-ով. այդ դեպքում հինը չի տրվում։
      const sameEpoch = storedVersion.split(".")[0] === version.split(".")[0];
      if (sameVersion && age <= FRESH_MS) return timed(forClient(cached), "hit", started);
      if (keepStale && sameEpoch && age <= KEEP_MS) {
        // Stale-while-revalidate: the reader gets the page at once, a fresh copy is made behind it.
        if (!refreshing.has(cacheKey.url)) {
          refreshing.add(cacheKey.url);
          context.waitUntil(requestHandler(new Request(request.url, { headers: request.headers }))
            .then((fresh) => store(cache, cacheKey, url, request, fresh, context, version))
            .catch((error: unknown) => console.error("cache refresh failed", url.pathname, error))
            .finally(() => refreshing.delete(cacheKey.url)));
        }
        return timed(forClient(cached), "stale", started);
      }
    }
    const response = await requestHandler(request);
    return timed(store(cache, cacheKey, url, request, response, context, version), "miss", started);
  }
}

/**
 * Բովանդակության տարբերակը՝ Cloudflare-ի տեղական cache-ից (15 վ)։ Առանց սրա cache-ից տրվող ամեն էջ
 * նախ գնում էր D1 բազա (150–250 մվ). հիմա բազային հարցնում է 15 վայրկյանը մեկ անգամ։
 */
async function edgeContentVersion(cache: Cache, context: ExecutionContext, database: D1Database) {
  const key = new Request(CONTENT_VERSION_KEY);
  const hit = await cache.match(key).catch(() => undefined);
  if (hit) return hit.text();
  const value = await contentVersion(database);
  context.waitUntil(cache.put(key, new Response(value, { headers: { "Cache-Control": "public, max-age=15" } })).catch(() => undefined));
  return value;
}

let build: Promise<string> | null = null;
/** React Router-ի build-ի տարբերակը (փոխվում է, երբ փոխվում են JS/CSS ֆայլերը)։ */
function buildVersion() {
  build ??= import("virtual:react-router/server-build").then((server) => server.assets.version).catch(() => "0");
  return build;
}

/** Today's date in Yerevan (UTC+4, no daylight saving), e.g. 2026-11-08. */
function yerevanDay() {
  return new Date(Date.now() + 4 * 60 * 60_000).toISOString().slice(0, 10);
}

/** A cached page counts as fresh this long (as before: a new post shows within five minutes). */
const FRESH_MS = 5 * 60_000;
/** A library page is kept this long and shown at once while a fresh copy is made. */
const KEEP_MS = 24 * 60 * 60_000;
const STORED_AT = "X-Stored-At";
/** Պահված էջի բովանդակության տարբերակը (cache-ի բանալու փոխարեն)։ */
const STORED_VERSION = "X-Stored-Version";
/** Pages whose fresh copy is already being made by this instance (one refresh at a time). */
const refreshing = new Set<string>();

/** Puts a page into the edge cache (when it may be shared) and returns what the reader gets. */
function store(cache: Cache, cacheKey: Request, url: URL, request: Request, response: Response, context: ExecutionContext, version: string) {
  if (response.status !== 200 || response.headers.has("set-cookie") || /private|no-store/iu.test(response.headers.get("cache-control") ?? "")) return response;
  // The title index's address carries its version, so it is kept for good, everywhere; without
  // a version it is not cached.
  const versioned = url.pathname === "/api/search-index" && response.headers.get("Cache-Control")?.includes("immutable");
  if (url.pathname === "/api/search-index" && !versioned) return response;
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
function forClient(response: Response) {
  const copy = new Response(response.body, response);
  copy.headers.delete(STORED_AT);
  copy.headers.delete(STORED_VERSION);
  if (!copy.headers.get("Cache-Control")?.includes("immutable")) copy.headers.set("Cache-Control", "public, max-age=30");
  return copy;
}

/** Server-Timing՝ բրաուզերի DevTools-ում և smoke ստուգման մեջ երևում է՝ էջը cache-ից էր, թե ոչ, և քանի մվ։ */
function timed(response: Response, cacheState: "hit" | "stale" | "miss" | "bypass", started: number) {
  const copy = new Response(response.body, response);
  copy.headers.append("Server-Timing", `edge;desc="${cacheState}", app;dur=${Date.now() - started}`);
  return copy;
}
