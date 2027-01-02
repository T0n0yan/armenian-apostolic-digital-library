import { isLibraryPath } from "../../app/utils/material-path";
import { bumpCacheEpoch } from "../../app/data/site-refresh.server";
import { changesChurch, isChurchPage } from "./church-pages";
import { requestHandler } from "./request-handler";
import { serveMedia } from "./media";
import { buildVersion, edgeContentVersion, forClient, FRESH_MS, hasCredentials, isPublicRouteData, KEEP_MS, refreshing, SHARED_JSON, store, STORED_AT, STORED_VERSION, timed, withVersions, yerevanDay } from "./edge-cache";

export async function handle(request: Request, env: Env, context: ExecutionContext): Promise<Response> {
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
  // Տերը փոխեց «Կարգեր և վարքեր»-ի տեքստը, հարցը, տոնացույցը կամ ձայնագրությունը. պահված էջերը նոր են բացվում անմիջապես
  if (changesChurch(request)) {
    const saved = await requestHandler(request);
    if (saved.status < 400) await bumpCacheEpoch(env.DB);
    return saved;
  }
  // Only versioned media (?v=…, which changes with the file) is cached at the edge.
  if (request.method === "GET" && new URL(request.url).pathname.startsWith("/media/") && new URL(request.url).searchParams.has("v")) return serveMedia(request, context);
  {
    const url = new URL(request.url);
    // Moving between pages inside the site fetches "<page>.data" (the home page: "/_.data");
    // those are cached like the pages themselves, so searching or opening a section from inside
    // the site avoids repeated SSR/SQL work (it still counts as a Worker invocation).
    const page = url.pathname.replace(/\.data$/u, "").replace(/^\/_(root)?$/u, "/");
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
        || isChurchPage(page)
        || ["/mer-masin", "/kap", "/privacy", "/liturgy"].includes(page)
        || url.pathname.startsWith("/api/categories/")
        || url.pathname === "/api/search-page"
        || url.pathname === "/api/places-search"
        || url.pathname === "/api/search-index"
        || url.pathname === "/api/search-texts"
        || url.pathname === "/api/search-suggestions");
    const cache = (caches as CacheStorage & { default: Cache }).default;
    if (!cacheable) {
      const response = await requestHandler(request);
      // Մուտք գործածի էջը (HTML) cache չի արվում, բայց տարբերակներն էլի ասում է հեռախոսին։
      const isDocument = request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html");
      if (!isDocument) return timed(response, "bypass", started);
      const versions = await Promise.all([edgeContentVersion(cache, context, (env as unknown as { DB: D1Database }).DB), buildVersion()]).catch(() => null);
      return timed(versions ? withVersions(response, ...versions) : response, "bypass", started);
    }
    // Cache by URL only, so a cookie never splits or leaks into the shared entry. The key carries
    // the library's content version (a new or changed post, or an admin's «Թարմացնել հիմա»), so a
    // change makes every page fresh at once, while unchanged pages can be kept long.
    const keyUrl = new URL(url);
    // Բովանդակության տարբերակը բանալու մեջ չէ (header է). առաջ ամեն նոր գրառում բոլոր էջերը դարձնում էր
    // «miss», և ամեն քաղաքում առաջին ընթերցողը 1–2 վ սպասում էր։ Հիմա նա ստանում է պատրաստի էջը,
    // իսկ նորը պատրաստվում է հետևում։ Ադմինի «Թարմացնել հիմա»-ն (epoch) դեռ միանգամից թարմացնում է։
    const version = await edgeContentVersion(cache, context, (env as unknown as { DB: D1Database }).DB);
    const build = await buildVersion();
    // Pages that show "today" (the day's verse, saint, readings) change at midnight in Yerevan.
    keyUrl.searchParams.set("__day", yerevanDay());
    // Ամեն deploy-ի JS/CSS ֆայլերը նոր անուններ ունեն, իսկ հինները այլևս չկան. նախորդ build-ի
    // պատրաստ էջը (հին ֆայլերի հղումներով) նոր build-ից հետո չի տրվում։
    keyUrl.searchParams.set("__build", build);
    const cacheKey = new Request(keyUrl.toString(), { method: "GET" });
    // Only the library's own pages, which the content version covers, may be shown from an older
    // copy while a fresh one is made; places and other pages stay at most five minutes old.
    const keepStale = isLibraryPath(page) || isChurchPage(page) || page === "/" || page.startsWith("/categories/") || page.startsWith("/materials/") || url.pathname.startsWith("/api/categories/");
    const cached = await cache.match(cacheKey);
    if (cached) {
      const age = Date.now() - Number(cached.headers.get(STORED_AT) ?? 0);
      const storedVersion = cached.headers.get(STORED_VERSION) ?? "";
      const sameVersion = storedVersion === version;
      // epoch-ը (տարբերակի առաջին մասը) փոխվում է միայն ադմինի «Թարմացնել հիմա»-ով. այդ դեպքում հինը չի տրվում։
      const sameEpoch = storedVersion.split(".")[0] === version.split(".")[0];
      if (sameVersion && age <= FRESH_MS) return timed(withVersions(forClient(cached), version, build), "hit", started);
      if (keepStale && sameEpoch && age <= KEEP_MS) {
        // Stale-while-revalidate: the reader gets the page at once, a fresh copy is made behind it.
        if (!refreshing.has(cacheKey.url)) {
          refreshing.add(cacheKey.url);
          context.waitUntil(requestHandler(new Request(request.url, { headers: request.headers }))
            .then((fresh) => store(cache, cacheKey, url, request, fresh, context, version))
            .catch((error: unknown) => console.error("cache refresh failed", url.pathname, error))
            .finally(() => refreshing.delete(cacheKey.url)));
        }
        return timed(withVersions(forClient(cached), version, build), "stale", started);
      }
    }
    const response = await requestHandler(request);
    return timed(withVersions(store(cache, cacheKey, url, request, response, context, version), version, build), "miss", started);
  }
}

// Ինչ է անում այս ֆայլը. մեկ հարցման ճանապարհը. վերահղում իրական հասցեին, մեդիա, cache-ից տալ (թարմ կամ հին՝ հետևում թարմացնելով)
// կամ React Router-ով նոր էջ պատրաստել։ Կանչում է workers/app/retry.ts-ը։
