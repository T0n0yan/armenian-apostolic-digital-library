// Service worker: keeps the library usable on a slow or missing connection, saves the site's daily
// requests (the free plan allows 100,000 a day), and shows reading reminders as phone notifications.
//
// Caching (Հայերեն ամփոփում՝ docs/ARCHITECTURE.md, «Հեռախոսի քեշ»):
// - built assets, fonts and sounds: cache first (their names never change);
// - page data (<page>.data) and the page itself (HTML) are kept once opened. Page data is then
//   answered from the phone while it is fresh: a section's list and its materials (/psalms,
//   /psalms/22) until the library says that page changed, other pages (home, places, ...) for the
//   day. Pages (HTML) still come from the site first (they carry the sign-in and the newest
//   scripts); the kept copy is used offline or after 3 s on a slow network;
// - how the phone learns of changes: every page from the site carries X-Content-Version and
//   X-Build. A new content version → one request to /api/offline-changes (which pages changed);
//   a new build or an admin's «Թարմացնել հիմա» → every kept page is refreshed once when opened;
// - pictures from /media: cache first, so thumbnails and saints' icons stay available;
// - audio (not video): once a recording has been played, the whole file is kept (AUDIO) and later
//   played from the phone, Range requests included, so it is not downloaded again.
// Personal and sign-in requests, writes, and video streams are never cached.
const VERSION = "v6";
const STATIC = `static-${VERSION}`;
const PAGES = `pages-${VERSION}`;
const MEDIA = `media-${VERSION}`;
const AUDIO = "audio-v1";
const STATE = "sw-state";
const NETWORK_TIMEOUT_MS = 4_000;
const LIMITS = { [STATIC]: 300, [PAGES]: 1500, [MEDIA]: 1500, [AUDIO]: 150 };
/** Right after saving (an admin's edit too) page data comes from the site for this long. */
const AFTER_WRITE_MS = 15_000;

// What the phone knows of the site, kept across restarts of the worker:
// version/build — the latest the site told; changes — { page: when it changed } from
// /api/offline-changes, covering pages changed since `from`; resetAt — every page kept before
// this is out of date (a new build, «Թարմացնել հիմա», or the phone was away too long).
const EMPTY_STATE = { version: "", build: "", changes: {}, from: 0, syncedAt: 0, resetAt: 0 };
let state = null;
let lastWrite = 0;
async function readState() {
  if (state) return state;
  const stored = await caches.open(STATE).then((cache) => cache.match("/__state")).catch(() => undefined);
  const saved = stored ? await stored.json().catch(() => null) : null;
  state = { ...EMPTY_STATE, ...saved };
  // The earlier worker kept only the version; its pages are refreshed once.
  if (!saved?.syncedAt) state.version = "";
  return state;
}
async function saveState(next) {
  state = next;
  await caches.open(STATE).then((cache) => cache.put("/__state", new Response(JSON.stringify(next), { headers: { "content-type": "application/json" } }))).catch(() => undefined);
}

// Աուդիոն պահվում է առանց retry պարամետրի, որ նույն ֆայլը մեկ անգամ պահվի։
function audioKey(value) {
  const url = new URL(value, self.location.origin);
  url.searchParams.delete("retry");
  return url.href;
}
/** Լսված աուդիոն ամբողջությամբ պահում է հեռախոսում (էջը ասում է՝ ինչ է լսվել)։ */
async function keepAudio(url, fetchUrl) {
  const cache = await caches.open(AUDIO);
  if (await cache.match(audioKey(url))) return;
  // media.apostolic.am-ը CORS չի տալիս, դրա համար ֆայլը վերցվում է կայքի /media/... հասցեից։
  const response = await fetch(fetchUrl, { credentials: "omit" });
  if (!response.ok || response.status !== 200) return;
  await cache.put(audioKey(url), response);
  void trim(AUDIO);
}
/** Պահված աուդիոն, Range-ով մաս-մաս (նվագարկիչը այդպես է խնդրում), կամ ցանցից։ */
async function audioResponse(request) {
  const cached = await caches.open(AUDIO).then((cache) => cache.match(audioKey(request.url))).catch(() => undefined);
  if (!cached) return fetch(request);
  const blob = await cached.blob();
  const type = cached.headers.get("content-type") || "audio/mpeg";
  const size = blob.size;
  const range = /^bytes=(\d*)-(\d*)$/u.exec(request.headers.get("range") || "");
  if (!range) return new Response(blob, { status: 200, headers: { "content-type": type, "content-length": String(size), "accept-ranges": "bytes" } });
  let start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2] || 0));
  let end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), { status: 206, headers: { "content-type": type, "content-length": String(end - start + 1), "content-range": `bytes ${start}-${end}/${size}`, "accept-ranges": "bytes" } });
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "keep-audio" && typeof data.url === "string" && typeof data.fetchUrl === "string") {
    event.waitUntil(keepAudio(data.url, data.fetchUrl).catch(() => undefined));
  }
});

/** When the site made this response (its own clock, X-Made-At from the edge cache), else now. */
function madeAt(response) {
  return Number(response.headers.get("x-made-at")) || Date.parse(response.headers.get("date") || "") || Date.now();
}

/** A copy to keep, marked with the time it was made. */
async function stamped(response) {
  const headers = new Headers(response.headers);
  const at = madeAt(response);
  headers.set("x-sw-at", String(at)); headers.set("x-sw-got", String(Date.now()));
  // Կայքը տվել է իր հին օրինակը և նորը պատրաստում է հետևում. հաջորդ բացումը նորից կհարցնի
  if (Date.parse(response.headers.get("date") || "") - at > 6 * 60_000) headers.set("x-sw-old", "1");
  return new Response(await response.clone().arrayBuffer(), { status: response.status, statusText: response.statusText, headers });
}

function sameDay(left, right) {
  // Օրվա ընթերցումները փոխվում են Երևանի կեսգիշերին՝ անկախ սարքի ժամային գոտուց։
  const day = (value) => new Date(value + 4 * 60 * 60_000).toISOString().slice(0, 10);
  return day(left) === day(right);
}

/** A section's list and its materials stay until /api/offline-changes names them. */
function keptUntilChanged(path) {
  return /^\/(psalms|pray|saints|gospel|questions|post)(\/|$)/u.test(path) || /^\/(daily|materials)\/./u.test(path);
}

/** May the kept copy be shown without asking the site? */
function isFresh(cached, path, current) {
  const at = Number(cached.headers.get("x-sw-at") || 0);
  if (!current.version || !at || Number(cached.headers.get("x-sw-got") || at) <= current.resetAt) return false;
  if (!keptUntilChanged(path)) return sameDay(at, Date.now()) && !cached.headers.has("x-sw-old");
  return at >= current.from && !((current.changes[path] || 0) > at);
}

/** The page a request belongs to: `/psalms/22.data?_routes=…` → `/psalms/22`, the home page: `/_.data` → `/`. */
function pagePath(url) {
  return /^\/_(root)?\.data$/u.test(url.pathname) ? "/" : url.pathname.replace(/\.data$/u, "");
}

/**
 * The site told its content version and build (headers of every page). A new build or the admin's
 * «Թարմացնել հիմա» makes every kept page out of date; a new content version asks which pages changed.
 */
let syncing = null;
async function noteVersions(response) {
  const version = response.headers.get("x-content-version");
  const build = response.headers.get("x-build");
  if (!version && !build) return;
  const current = await readState();
  if (build && build !== current.build) await saveState({ ...current, build, resetAt: current.build ? Date.now() : current.resetAt });
  if (version && version !== (await readState()).version) {
    syncing ??= syncChanges(version).finally(() => { syncing = null; });
    await syncing;
  }
}
async function syncChanges(version) {
  const response = await fetch("/api/offline-changes", { credentials: "omit" }).catch(() => null);
  const data = response?.ok ? await response.json().catch(() => null) : null;
  if (!data || typeof data.changes !== "object") return; // the next page from the site tries again
  const current = await readState();
  const epoch = (value) => value.split(".")[0];
  // First time, after «Թարմացնել հիմա», or away longer than the list covers: refresh everything once.
  const reset = !current.version || epoch(current.version) !== epoch(String(data.version || version)) || current.syncedAt < data.from;
  await saveState({ ...current, version: String(data.version || version), changes: data.changes, from: Number(data.from) || 0, syncedAt: Date.now(), resetAt: reset ? Date.now() : current.resetAt });
}

/** Page data from the phone when it is fresh; otherwise from the site. */
async function pageData(request, event) {
  const current = await readState();
  const cache = await caches.open(PAGES);
  const cached = await cache.match(request);
  if (cached && Date.now() - lastWrite > AFTER_WRITE_MS && isFresh(cached, pagePath(new URL(request.url)), current)) return cached;
  return networkFirst(request, event);
}

self.addEventListener("install", (event) => {
  // Գլխավոր էջը նախապես պահվում է՝ առանց cookie-ի (ընդհանուր տարբերակը, անձնական տվյալ չունի),
  // որ հավելվածը առանց ինտերնետի էլ բացվի։
  event.waitUntil(keepPublicPage(new URL("/", self.location.origin).href).catch(() => undefined));
  self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // The title index (utils/local-search.ts) and this worker's state are kept too.
    for (const key of await caches.keys()) if (![STATIC, PAGES, MEDIA, AUDIO, STATE, "search-index"].includes(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});

async function trim(name) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - LIMITS[name]))) await cache.delete(key);
}

async function cacheFirst(request, name) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    const cache = await caches.open(name);
    await cache.put(request, response.clone());
    if (LIMITS[name]) void trim(name);
  }
  return response;
}

/**
 * Մուտք գործած մարդու էջը (cookie-ով) անձնական է և չի պահվում։ Դրա փոխարեն նույն էջը բերվում է
 * առանց cookie-ի (ընդհանուր տարբերակը, անձնական տվյալ չունի) և պահվում, որ առանց ինտերնետի բացվի։
 * Կայքի ներսում բացված էջերի HTML-ն էլ այսպես է պահվում։ Արդեն պահված և թարմ էջը նորից չի բերվում։
 */
async function keepPublicPage(url) {
  const cache = await caches.open(PAGES);
  const cached = await cache.match(url);
  if (cached && isFresh(cached, new URL(url).pathname, await readState())) return;
  const response = await fetch(url, { credentials: "omit", redirect: "follow" });
  if (!response.ok || response.redirected || response.headers.get("X-Offline-Public") !== "1") return;
  await cache.put(url, await stamped(response));
  void trim(PAGES);
}

async function networkFirst(request, event) {
  const cache = await caches.open(PAGES);
  const writeAtStart = lastWrite;
  const navigate = request.mode === "navigate";
  const network = fetch(request).then(async (response) => {
    // Էջը (HTML) չի սպասում փոփոխությունների ցանկին, տվյալներն ու /api/content-version-ը սպասում են։
    const noted = noteVersions(response).catch(() => undefined);
    if (navigate) event?.waitUntil(noted); else await noted;
    const isPublic = response.headers.get("X-Offline-Public") === "1";
    if (writeAtStart === lastWrite && response.ok && isPublic && !/private|no-store/i.test(response.headers.get("Cache-Control") || "")) { await cache.put(request, await stamped(response)); void trim(PAGES); }
    else if (event && navigate && response.ok && !isPublic) event.waitUntil(keepPublicPage(request.url).catch(() => undefined));
    return response;
  });
  // A page (HTML) is only ever answered from the cache when offline or slow: an old copy may
  // point at scripts a newer deploy has replaced. Data falls back sooner.
  // Դանդաղ ցանցում էջը 3 վայրկյանից հետո բացվում է պահված տարբերակով։
  const timeout = new Promise((resolve) => setTimeout(resolve, navigate ? 3_000 : NETWORK_TIMEOUT_MS));
  // Գլխավոր էջը տարբեր ?source=... հասցեներով է բացվում, դրա համար հարցման մասն անտեսվում է։
  const kept = async () => (await cache.match(request)) ?? (new URL(request.url).pathname === "/" ? await cache.match(request, { ignoreSearch: true }) : undefined);
  try {
    const first = await Promise.race([network, timeout]);
    if (first) return first;
    // Slow network: answer from the cache now if we can, otherwise keep waiting.
    return (await kept()) ?? (await network);
  } catch {
    const cached = await kept();
    if (cached) return cached;
    // Առանց ինտերնետի, և այս էջը երբեք չի բացվել. գլխավոր էջը (պահված է տեղադրելիս)՝ կարճ նշումով։
    if (navigate && (await cache.match(new URL("/", self.location.origin).href, { ignoreSearch: true }))) {
      return Response.redirect(new URL("/?offline=1", self.location.origin).href, 302);
    }
    throw new Error("offline");
  }
}

/** `/psalms/22.data?_routes=…` → `/psalms/22` (the page whose data it is). */
function pageAddress(url) {
  const params = new URLSearchParams(url.search);
  params.delete("_routes");
  params.delete("index");
  const path = /^\/_(root)?\.data$/u.test(url.pathname) ? "/" : url.pathname.replace(/\.data$/u, "");
  const query = params.toString();
  return `${url.origin}${path}${query ? `?${query}` : ""}`;
}

const PRIVATE = /^\/(api\/(reminders|push|poll-vote|reading-log|share-prepare|psalm-timings|highlights|saved-verses|my-summary|sunday)|auth\/|telegram\/|admin|saved|notes|namak)/u;

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Saving, a reminder, signing in or out: the kept page data may no longer be right.
  // The presence ping (every few minutes) changes nothing on the pages, so it doesn't count.
  if (url.origin === self.location.origin && url.pathname !== "/api/presence" && (request.method !== "GET" || /^\/(auth|telegram)\//u.test(url.pathname))) {
    lastWrite = Date.now();
    // Գրառումից հետո (պահում, ադմինի խմբագրում) մի քանի վայրկյան տվյալները ցանցից են գալիս, և կայքի
    // header-ները ասում են՝ փոխվե՞լ է բովանդակությունը։ Պահված էջերը միայն ընդհանուր են (անձնական
    // տվյալ չունեն), բայց ելքի ժամանակ ամեն դեպքում ջնջվում են։
    if (url.pathname.startsWith("/auth/logout")) event.waitUntil(caches.delete(PAGES));
  }
  if (request.method !== "GET") return;
  if (request.destination === "audio" && !PRIVATE.test(url.pathname)) { event.respondWith(audioResponse(request)); return; }
  if (request.headers.has("range")) return;
  // Pictures from the media address (media.apostolic.am, served from R2) are kept like /media ones.
  if (/^media(-staging)?\.apostolic\.am$/u.test(url.hostname)) {
    if (request.destination === "image") event.respondWith(cacheFirst(request, MEDIA));
    return;
  }
  if (url.origin !== self.location.origin || PRIVATE.test(url.pathname) || url.searchParams.has("refresh")) return;
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/sounds/") || /\.(woff2|png|ico|svg)$/u.test(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC));
  } else if (url.pathname.startsWith("/media/")) {
    // Pictures only; recordings and videos stream with range requests and are left alone.
    if (request.destination === "image" || url.searchParams.has("thumbnail")) event.respondWith(cacheFirst(request, MEDIA));
  } else if (url.pathname.endsWith(".data")) {
    event.respondWith(pageData(request, event));
    // Հավելվածի ներսում էջերը բացվում են միայն տվյալներով (.data), իսկ առանց ինտերնետի բացվում է միայն
    // պահված HTML-ը։ Դրա համար բացված էջի ընդհանուր HTML-ն էլ է պահվում (առանց cookie-ի, մեկ անգամ,
    // մինչև էջը փոխվի)։
    event.waitUntil(keepPublicPage(pageAddress(url)).catch(() => undefined));
  } else if (/^\/api\/church-(v3-topic|index)$/u.test(url.pathname)) { event.respondWith(pageData(request, event)); // «Կարգեր և վարքեր»-ի տեքստերը
  } else if (request.mode === "navigate" || url.pathname.startsWith("/api/")) {
    event.respondWith(networkFirst(request, event));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  // Անձնական չատի ծանուցումը. առանց ձայնի, առանց թրթռոցի, առանց տեքստի, և էջին չի ասում զանգել։
  if (data.kind === "quiet") {
    event.waitUntil(self.registration.showNotification(data.title || "Apostolic.am", {
      body: data.body || "Նոր ծանուցում", icon: "/icon-192.png", badge: "/badge-64.png",
      tag: data.tag === "presence" ? "presence" : "quiet",
      silent: true,
      data: { url: data.url || "/" },
    }));
    return;
  }
  // If the library is open on screen, let it ring the bell itself.
  // The material comes in the tag ("reminder-<id>"); links use short addresses (/psalm_169).
  const materialId = data.materialId || /^reminder-(.+)$/u.exec(data.tag || "")?.[1] || /\/materials\/([^/?]+)/u.exec(data.url || "")?.[1];
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    for (const client of windows) client.postMessage({ type: "reminder", materialId, title: data.body, category: data.category });
  }));
  event.waitUntil(self.registration.showNotification(data.title || "🔔 Ժամանակն է կարդալու", {
    body: data.body || "Apostolic.am",
    icon: "/icon-192.png", badge: "/badge-64.png",
    tag: data.tag || "reminder",
    renotify: true,
    requireInteraction: true,
    vibrate: [120, 80, 120],
    data: { url: data.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin && "focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(url);
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});

// Ինչ է անում այս ֆայլը. service worker՝ պահում է բացված էջերը, նկարներն ու ձայնագրությունները հեռախոսում, ցույց է տալիս ծանուցումները։
// Գրանցում է app/root.tsx-ը։
