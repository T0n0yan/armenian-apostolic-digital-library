import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

import { Miniflare, convertV4MiniflareOptions } from "miniflare";

import { MOCK_TOPIC_ID, MOCK_TOPIC_SLUG, seedCloudLibrary, type TestR2Bucket } from "./cloud-library-seed";
import { applyMigrations, delayedValue, telegramInitData as initDataFor } from "./worker-setup";
import { mediaInventoryPage } from "../app/data/media-inventory.server";
import { MOCK_CHAT_ID, MOCK_TELEGRAM_POSTS } from "../services/telegram-bridge/src/mock-adapter";
import { normalizeTelegramSearchText, searchAliases } from "../shared/telegram-search";

const ROOT = resolve(import.meta.dirname, "..");
const BRIDGE_SECRET = "fixture_bridge_secret_000000000000000000";
const BOT_TOKEN = "000000000:fixture-token-not-a-secret";

test("cloud library migration is additive and keeps public/private data separated", () => {
  const sql = readFileSync(resolve(ROOT, "migrations/0012_cloud_library.sql"), "utf8")
    .replace(/^\s*--.*$/gmu, "");
  assert.doesNotMatch(sql, /(?:^|;)\s*(?:DROP|DELETE|UPDATE|ALTER)\b/imu);
  for (const table of [
    "library_sources", "library_topics", "library_materials", "library_material_blocks",
    "library_media", "library_album_members", "library_search_documents", "library_sync_cursors",
    "library_sync_runs", "library_sync_failures",
  ]) assert.match(sql, new RegExp(`CREATE TABLE ${table}\\b`, "u"));
  assert.doesNotMatch(sql, /\b(?:app_users|saved_materials|personal_note|init_data)\b/iu);
});

const telegramInitData = (user: object, authDate?: number) => initDataFor(BOT_TOKEN, user, authDate);

test("cloud library flows through Worker loaders, SSR, bookmark references and private R2 media", async (context) => {
  const bridgeRequestPaths: string[] = [];
  const serverRoot = resolve(ROOT, "build/server");
  const serverModules = readdirSync(serverRoot, { recursive: true })
    .filter((path): path is string => typeof path === "string" && path.endsWith(".js"))
    .map((path) => ({ type: "ESModule" as const, path, contents: readFileSync(resolve(serverRoot, path), "utf8") }));
  const options = {
    workers: [{
      name: "bridge-worker-fixture",
      compatibilityDate: "2026-10-06",
      modules: serverModules,
      d1Databases: { DB: "fixture-db" },
      r2Buckets: { MEDIA: "fixture-media" },
      bindings: {
        TELEGRAM_BOT_TOKEN: BOT_TOKEN,
        TELEGRAM_BRIDGE_SHARED_SECRET: BRIDGE_SECRET,
      },
      outboundService: (request: Request) => {
        bridgeRequestPaths.push(new URL(request.url).pathname + new URL(request.url).search);
        // Bridge սերվեր այլևս չկա. կայքը դրսից ոչինչ չպետք է կանչի։
        return new Response("no bridge", { status: 503 });
      },
    }],
  } as unknown as Parameters<typeof convertV4MiniflareOptions>[0];
  const mf = new Miniflare(convertV4MiniflareOptions(options));
  context.after(() => mf.dispose());

  const database = await mf.getD1Database("DB");
  const mediaBucket = await mf.getR2Bucket("MEDIA");
  await applyMigrations(database);
  await seedCloudLibrary(database, mediaBucket as unknown as TestR2Bucket);

  const referenced = await database.prepare("SELECT r2_key AS key FROM library_media WHERE r2_key IS NOT NULL LIMIT 1").first<{ key: string }>();
  assert.ok(referenced);
  const old = new Date(Date.now() - 30 * 86_400_000);
  const inventory = await mediaInventoryPage({ list: async () => ({
    objects: [referenced.key, "v1/unused", "places/private", "public-index/title/old.json"].map((key) => ({ key, size: 10, uploaded: old })),
    truncated: true, cursor: "next-page",
  }) } as unknown as Parameters<typeof mediaInventoryPage>[0], database as unknown as Parameters<typeof mediaInventoryPage>[1]);
  assert.deepEqual(inventory.candidates.map((item) => item.key), ["v1/unused"]);
  assert.equal(inventory.bytes, 40);
  assert.equal(inventory.next, "next-page");
  await database.prepare("INSERT INTO places(id,name,latitude,longitude,published,credit_name,photos_json) VALUES ('qa-visible','Փորձնական սրբավայր',40,44,1,'not-in-public-summary','[\"cover.jpg\",\"second.jpg\"]'), ('qa-hidden','Փորձնական թաքնված',40,44,0,'','[]')").run();
  const publicPlaces = await (await mf.dispatchFetch("https://app.fixture/api/places-search?q=" + encodeURIComponent("Փորձնական"))).json() as { places: { id: string; cover: string }[] };
  assert.deepEqual(publicPlaces.places.map((item) => item.id), ["qa-visible"]);
  assert.equal(publicPlaces.places[0].cover, "cover.jpg");
  assert.doesNotMatch(JSON.stringify(publicPlaces), /not-in-public-summary|second.jpg/);
  const sitemap = await (await mf.dispatchFetch("https://app.fixture/sitemap.xml")).text();
  assert.match(sitemap, /\/places\/qa-visible/);
  assert.doesNotMatch(sitemap, /qa-hidden/);
  // Առաջին տեքստային գրառումը բաժնի ներածությունն է, հաջորդ նկարը՝ առանձին նյութ։
  assert.doesNotMatch(sitemap, /<loc>[^<]*\/materials\/material_tg_n100900_67<\/loc>/u);
  assert.match(sitemap, /<loc>[^<]*\/materials\/material_tg_n100900_101<\/loc>/u);
  assert.match(sitemap, /<loc>[^<]*\/materials\/material_tg_n100900_102<\/loc>/u);

  const home = await mf.dispatchFetch("https://app.fixture/");
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  // Էջի cache. երկրորդ այցը տրվում է cache-ից, իսկ ներքին նշումը (X-Stored-At) բրաուզերին չի հասնում։
  assert.match(home.headers.get("server-timing") ?? "", /edge;desc="miss", app;dur=\d+/u);
  const homeAgain = await mf.dispatchFetch("https://app.fixture/");
  await homeAgain.text();
  assert.match(homeAgain.headers.get("server-timing") ?? "", /edge;desc="hit"/u);
  assert.equal(homeAgain.headers.get("x-stored-at"), null);
  assert.equal(homeAgain.headers.get("cache-control"), "public, max-age=30");
  assert.match(homeHtml, /Աղոթքներ/u);
  assert.doesNotMatch(homeHtml, />General</u);
  for (const topic of ["Աղոթքներ", "Սրբերի կյանք", "Ավետարանի ուսուցում", "Սաղմոսներ", "Հարցեր Աստվածաշնչից", "Օրվա ընթերցանություն"]) {
    assert.match(homeHtml, new RegExp(topic, "u"));
  }
  const indexRedirect = await mf.dispatchFetch("https://app.fixture/api/search-index?v=old", { redirect: "manual" });
  assert.equal(indexRedirect.status, 302);
  const titleResponse = await mf.dispatchFetch(`https://app.fixture${indexRedirect.headers.get("location")}`);
  assert.equal(titleResponse.status, 200);
  const titleIndex = await titleResponse.json() as { version: string; items: unknown[] };
  assert.ok(titleIndex.items.length > 0);
  const snapshot = await (mediaBucket as unknown as { head(key: string): Promise<{ customMetadata: { version: string } } | null> }).head("public-index/title/current.json");
  assert.equal(snapshot?.customMetadata.version, `${titleIndex.version}:2`);

  const category = await mf.dispatchFetch(`https://app.fixture/categories/${MOCK_TOPIC_SLUG}`);
  const categoryHtml = await category.text();
  assert.match(categoryHtml, /Առավոտյան աղոթք/u);
  // Prayers use the compact text layout: no thumbnail column, and a type badge only for non-text posts.
  for (const label of ["Նկար", "2 նկար", "Տեսանյութ", "Հարցում", "Տեղադրություն", "Այլ նյութ"]) {
    assert.match(categoryHtml, new RegExp(label, "u"));
  }
  assert.doesNotMatch(categoryHtml, />Տեքստ</u);
  assert.doesNotMatch(categoryHtml, /aspect-\[4\/3\]/u);
  // Prayers load whole (they are shown in groups), so there is no "load more".
  assert.doesNotMatch(categoryHtml, /Բեռնել ավելին/u);
  const firstCategoryPage = await mf.dispatchFetch(`https://app.fixture/api/categories/${MOCK_TOPIC_SLUG}/posts`);
  const firstCategoryData = await firstCategoryPage.json() as { materials: Array<{ id: string }>; nextCursor: string | null };
  assert.equal(firstCategoryPage.status, 200);
  assert.equal(firstCategoryData.nextCursor, null);
  assert.equal(
    new Set(firstCategoryData.materials.map((material) => material.id)).size,
    MOCK_TELEGRAM_POSTS.filter((post) => !post.deleted).length,
  );
  assert.equal((await mf.dispatchFetch(`https://app.fixture/api/categories/${MOCK_TOPIC_SLUG}/posts?cursor=invalid`)).status, 400);

  const guestSaved = await mf.dispatchFetch("https://app.fixture/saved");
  assert.equal(guestSaved.status, 200);
  assert.match(await guestSaved.text(), /Մտիր, որ պահես նյութեր/u);

  const imagePage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_102");
  const imageHtml = await imagePage.text();
  assert.equal(imagePage.status, 200);
  assert.match(imageHtml, /<img/u);
  // Էջի առաջին նկարը (LCP) բեռնվում է անմիջապես, առանց թափանցիկ նախնական պատկերի, որ JS-ին չսպասի։
  assert.match(imageHtml, /<img[^>]+loading="eager"[^>]+fetchPriority="high"/u);
  assert.doesNotMatch(imageHtml, /<img[^>]+thumbnail=1/u);
  const richPage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_112");
  const richHtml = await richPage.text();
  // The leading rich heading repeats the page title, so it renders once in the header, not again in the body.
  assert.match(richHtml, /<h1[^>]*>.*աչափված ընթերցում<\/span><\/h1>/su);
  assert.doesNotMatch(richHtml, /<h2[^>]*>Ձևաչափված ընթերցում<\/h2>/u);
  // The fixture topic is Prayers, so the first letter is a bird-letter initial.
  assert.match(richHtml, /<strong><span class="ornate-initial">Թ<\/span>ավ տեքստ<\/strong>/u);
  assert.match(richHtml, /<blockquote/u);
  assert.match(richHtml, /Նկարի բացատրություն/u);
  assert.doesNotMatch(richHtml, /dangerouslySetInnerHTML|javascript:/u);
  const formattedPage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_101");
  assert.match(await formattedPage.text(), /<strong><span class="ornate-initial">Տ<\/span><\/strong><strong>ե՛ր<\/strong>/u);
  const videoPage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_106");
  const videoHtml = await videoPage.text();
  assert.match(videoHtml, /<video/u);
  assert.match(videoHtml, /thumbnail=1/u);
  const pollPage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_109");
  const pollHtml = await pollPage.text();
  // A guest sees the poll with a prompt to sign in to vote, and the link to Telegram.
  assert.match(pollHtml, /Պատասխանելու համար մուտք գործեք/u);
  assert.doesNotMatch(pollHtml, /Ընտրված պատասխան|Ճիշտ պատասխան|explanation/u);
  const locationPage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_108");
  assert.match(await locationPage.text(), /Բացել քարտեզում/u);
  const unsupportedPage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_110");
  assert.match(await unsupportedPage.text(), /Telegram-ում հասանելի հավելված կամ ձևաչափ/u);
  assert.doesNotMatch(await (await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_110")).text(), /MessageMediaUnsupported/u);
  const voicePage = await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_107");
  assert.match(await voicePage.text(), /<audio/u);
  assert.doesNotMatch(
    `${imageHtml}${videoHtml}`,
    /fixture_bridge_secret|fixture-access-client|TELEGRAM_SESSION|TELEGRAM_API_HASH/u,
  );

  const proxiedRange = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", { headers: { range: "bytes=2048-4095" } });
  assert.equal(proxiedRange.status, 206);
  assert.equal(proxiedRange.headers.get("content-length"), "2048");
  assert.equal((await proxiedRange.arrayBuffer()).byteLength, 2048);
  const proxiedHead = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", { method: "HEAD" });
  assert.equal(proxiedHead.status, 200);
  assert.equal(proxiedHead.headers.get("content-length"), "16384");
  const invalidRange = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", { headers: { range: "bytes=999999-1000000" } });
  assert.equal(invalidRange.status, 416);
  assert.equal(invalidRange.headers.get("content-range"), "bytes */16384");
  assert.equal((await mf.dispatchFetch("https://app.fixture/media/-100999/106/0")).status, 404);

  const rangeBoundary = 2 * 1024 * 1024;
  const largeVideo = new Uint8Array(rangeBoundary + 65_536).map((_, index) => index % 251);
  await (mediaBucket as unknown as TestR2Bucket).put("fixtures/106/0/original.bin", largeVideo, { httpMetadata: { contentType: "video/mp4" } });
  const browserInitial = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", {
    headers: { range: "bytes=0-" },
  });
  assert.equal(browserInitial.status, 206);
  assert.equal(browserInitial.headers.get("content-range"), `bytes 0-${largeVideo.byteLength - 1}/${largeVideo.byteLength}`);
  assert.equal(browserInitial.headers.get("content-length"), String(largeVideo.byteLength));
  assert.equal(browserInitial.headers.get("content-encoding"), null);
  assert.deepEqual(new Uint8Array(await browserInitial.arrayBuffer()), largeVideo);
  const browserFollowup = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", {
    headers: { range: `bytes=${rangeBoundary}-` },
  });
  assert.equal(browserFollowup.status, 206);
  assert.equal(browserFollowup.headers.get("content-range"), `bytes ${rangeBoundary}-${largeVideo.byteLength - 1}/${largeVideo.byteLength}`);
  assert.equal(browserFollowup.headers.get("content-length"), "65536");
  assert.equal((await browserFollowup.arrayBuffer()).byteLength, 65_536);
  const suffixRange = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", {
    headers: { range: "bytes=-32768" },
  });
  assert.equal(suffixRange.status, 206);
  assert.equal(suffixRange.headers.get("content-range"), `bytes ${largeVideo.byteLength - 32_768}-${largeVideo.byteLength - 1}/${largeVideo.byteLength}`);
  assert.equal((await suffixRange.arrayBuffer()).byteLength, 32_768);
  assert.equal((await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", {
    headers: { range: "bytes=0-10,20-30" },
  })).status, 416);
  const cancelled = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", {
    headers: { range: "bytes=0-" },
  });
  const cancelledReader = cancelled.body!.getReader();
  await cancelledReader.read();
  await cancelledReader.cancel();
  const afterCancel = await mf.dispatchFetch("https://app.fixture/media/-100900/106/0", {
    headers: { range: "bytes=4096-8191" },
  });
  assert.equal(afterCancel.status, 206);
  assert.deepEqual(new Uint8Array(await afterCancel.arrayBuffer()), largeVideo.slice(4096, 8192));

  const search = await mf.dispatchFetch(`https://app.fixture/search?q=%D5%AD%D5%A1%D5%B2%D5%A1%D5%B2%D5%B8%D6%82%D5%A9%D5%B5%D5%B8%D6%82%D5%B6&category=${encodeURIComponent(MOCK_TOPIC_ID)}`);
  assert.match(await search.text(), /Առավոտյան աղոթք/u);
  const prefixSearch = await mf.dispatchFetch(`https://app.fixture/search?q=${encodeURIComponent("Սաղմ")}`);
  const prefixSearchHtml = await prefixSearch.text();
  assert.equal(prefixSearch.status, 200);
  assert.match(prefixSearchHtml, /Սաղմոս 12/u);
  assert.match(prefixSearchHtml, /Հարցում/u);
  const searchCallsBeforeLanding = bridgeRequestPaths.filter((path) => path.startsWith("/search?")).length;
  const searchLanding = await mf.dispatchFetch("https://app.fixture/search");
  assert.equal(searchLanding.status, 200);
  assert.match(await searchLanding.text(), /Գրիր այն, ինչ փնտրում ես/u);
  assert.equal(
    bridgeRequestPaths.filter((path) => path.startsWith("/search?")).length,
    searchCallsBeforeLanding,
    "An empty search landing must not call the Bridge search endpoint.",
  );
  const filteredLanding = await mf.dispatchFetch(
    `https://app.fixture/search?category=${encodeURIComponent(MOCK_TOPIC_ID)}`,
  );
  const filteredLandingHtml = await filteredLanding.text();
  assert.equal(filteredLanding.status, 200);
  assert.match(filteredLandingHtml, /Առավոտյան աղոթք/u);
  assert.match(filteredLandingHtml, /Բեռնել ավելին/u);

  const topicNoMatch = await mf.dispatchFetch(
    `https://app.fixture/search?q=${encodeURIComponent("օրինակ")}&category=${encodeURIComponent(MOCK_TOPIC_ID)}`,
  );
  const topicNoMatchHtml = await topicNoMatch.text();
  assert.equal(topicNoMatch.status, 200);
  assert.doesNotMatch(topicNoMatchHtml, /data-material-id=/u);
  assert.match(topicNoMatchHtml, /Այս բաժնում արդյունք չկա/u);
  assert.match(topicNoMatchHtml, /Փորձել բոլոր բաժիններում/u);
  const topicMatch = await mf.dispatchFetch(
    `https://app.fixture/search?q=${encodeURIComponent("խաղաղություն")}&category=${encodeURIComponent(MOCK_TOPIC_ID)}`,
  );
  const topicMatchHtml = await topicMatch.text();
  assert.match(topicMatchHtml, /data-material-id="material_tg_n100900_101"/u);
  assert.match(topicMatchHtml, /data-material-id="material_tg_n100900_104"/u);
  assert.equal((topicMatchHtml.match(/data-material-id=/gu) ?? []).length, 2);
  // The found line is shown on its own, without a "from the text" label.
  assert.doesNotMatch(topicMatchHtml, /Նյութի տեքստից/u);
  assert.match(topicMatchHtml, /<mark[^>]*>խաղաղություն<\/mark>/iu);
  assert.doesNotMatch(topicMatchHtml, /href="\/materials\/[^"?]+\?q=/u);

  const session = await mf.dispatchFetch("https://app.fixture/telegram/session", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://app.fixture" },
    body: JSON.stringify({ initData: telegramInitData({ id: 70001, first_name: "Fixture", last_name: "User" }) }),
  });
  const cookie = (session.headers.get("set-cookie") ?? "").split(";", 1)[0];
  assert.equal(session.status, 200);
  assert.equal((await mf.dispatchFetch("https://app.fixture/admin/media-inventory")).status, 403);
  // Usage must remain owner-only on HTML and React Router data requests.
  assert.equal((await mf.dispatchFetch("https://app.fixture/admin/usage")).status, 403);
  assert.equal((await mf.dispatchFetch("https://app.fixture/admin/usage", { headers: { cookie } })).status, 403);
  await database.prepare("UPDATE app_users SET role = 'admin' WHERE id = 'telegram:70001'").run();
  await database.prepare("INSERT INTO admin_access(user_id,owner,permissions) VALUES ('telegram:70001',0,'[\"places\"]')").run();
  assert.equal((await mf.dispatchFetch("https://app.fixture/admin/usage", { headers: { cookie } })).status, 403);
  assert.equal((await mf.dispatchFetch("https://app.fixture/admin/media-inventory", { headers: { cookie } })).status, 403);
  await database.prepare("UPDATE admin_access SET owner = 1 WHERE user_id = 'telegram:70001'").run();
  const ownerUsage = await mf.dispatchFetch("https://app.fixture/admin/usage", { headers: { cookie } });
  assert.equal(ownerUsage.status, 200);
  assert.match(ownerUsage.headers.get("cache-control") ?? "", /private, no-store/);
  const ownerInventory = await mf.dispatchFetch("https://app.fixture/admin/media-inventory", { headers: { cookie } });
  assert.equal(ownerInventory.status, 200);
  assert.match(ownerInventory.headers.get("cache-control") ?? "", /private, no-store/);
  assert.match(await ownerUsage.text(), /Թվերը դեռ միացված չեն/u);
  const hidePlace = await mf.dispatchFetch("https://app.fixture/admin/places", {
    method: "POST", redirect: "manual", headers: { cookie, origin: "https://app.fixture", "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ intent: "hide", placeId: "qa-visible" }),
  });
  assert.equal(hidePlace.status, 302);
  const hiddenSearch = await (await mf.dispatchFetch("https://app.fixture/api/places-search?q=" + encodeURIComponent("Փորձնական"))).json() as { places: unknown[] };
  assert.equal(hiddenSearch.places.length, 0, "hiding a place invalidates both public projection and edge cache");
  await database.prepare("UPDATE admin_access SET owner = 0 WHERE user_id = 'telegram:70001'").run();
  assert.equal((await mf.dispatchFetch("https://app.fixture/admin/usage.data", { headers: { cookie } })).status, 403);
  await database.prepare("UPDATE app_users SET role = 'member' WHERE id = 'telegram:70001'").run();

  const save = await mf.dispatchFetch("https://app.fixture/saved", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin: "https://app.fixture", cookie },
    body: new URLSearchParams({ intent: "save", materialId: "material_tg_n100900_101", personalNote: "Իմ օրինակ խաղաղություն նշումը" }),
  });
  assert.equal(save.status, 200);
  const savedReference = await database.prepare("SELECT user_id,chat_id,message_id,personal_note FROM saved_materials").first();
  assert.deepEqual(savedReference, { user_id: "telegram:70001", chat_id: MOCK_CHAT_ID, message_id: 101, personal_note: "Իմ օրինակ խաղաղություն նշումը" });
  const saveDescription = await mf.dispatchFetch("https://app.fixture/saved", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin: "https://app.fixture", cookie },
    body: new URLSearchParams({ intent: "save", materialId: "material_tg_n100900_102", personalNote: "Նկարագրություն՝ իմ անձնական նշումից" }),
  });
  assert.equal(saveDescription.status, 200);

  const userBSession = await mf.dispatchFetch("https://app.fixture/telegram/session", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://app.fixture" },
    body: JSON.stringify({ initData: telegramInitData({ id: 70002, first_name: "Second", last_name: "User" }) }),
  });
  const userBCookie = (userBSession.headers.get("set-cookie") ?? "").split(";", 1)[0];
  // Էջի տվյալները (.data) բոլորի համար նույնն են և cache-ից են, անձնականը՝ միայն /api/personal-ում։
  const canonical = /<link rel="canonical" href="([^"]+)"/u.exec(await (await mf.dispatchFetch("https://app.fixture/materials/material_tg_n100900_101")).text())?.[1] ?? "";
  const canonicalPath = new URL(canonical, "https://app.fixture").pathname;
  assert.match(canonicalPath, /^\/[a-z]+\/[^/]+$/u, canonicalPath);
  const dataUrl = `https://app.fixture${canonicalPath}.data?_routes=${canonicalPath.startsWith("/materials/") ? "routes%2Fmaterial" : "section-item"}`;
  const dataA = await mf.dispatchFetch(dataUrl, { headers: { cookie } });
  const dataAText = await dataA.text();
  assert.equal(dataA.status, 200);
  const dataB = await mf.dispatchFetch(dataUrl, { headers: { cookie: userBCookie } });
  const dataBText = await dataB.text();
  const dataAnonymous = await (await mf.dispatchFetch(dataUrl)).text();
  assert.equal(dataBText, dataAText, "another reader gets the very same page data");
  assert.equal(dataAnonymous, dataAText, "an anonymous reader gets the very same page data");
  assert.match(dataB.headers.get("server-timing") ?? "", /edge;desc="hit"/u, "signed-in readers' page data comes from the edge cache");
  assert.equal(dataB.headers.get("x-offline-public"), "1");
  const personalA = await (await mf.dispatchFetch(`https://app.fixture/api/personal?kind=material&path=${encodeURIComponent(canonicalPath)}`, { headers: { cookie } })).json() as { canSave: boolean; savedIds: string[] };
  assert.equal(personalA.canSave, true);
  assert.ok(personalA.savedIds.includes("material_tg_n100900_101"));
  const personalResponse = await mf.dispatchFetch(`https://app.fixture/api/personal?kind=material&path=${encodeURIComponent(canonicalPath)}`, { headers: { cookie: userBCookie } });
  assert.match(personalResponse.headers.get("cache-control") ?? "", /private, no-store/u);
  const personalB = await personalResponse.json() as { savedIds: string[] };
  assert.ok(!personalB.savedIds.includes("material_tg_n100900_101"), "one reader's saved items never reach another");
  const personalGuest = await (await mf.dispatchFetch(`https://app.fixture/api/personal?kind=material&path=${encodeURIComponent(canonicalPath)}`)).json() as { canSave: boolean; savedIds: string[] };
  assert.deepEqual([personalGuest.canSave, personalGuest.savedIds], [false, []]);
  const sectionHref = /href="(\/categories\/[^"?#]+|\/(?:psalms|pray|saints|gospel|daily|questions))"/u.exec(await (await mf.dispatchFetch("https://app.fixture/")).text())?.[1] ?? "";
  assert.ok(sectionHref, "a section link on the home page");
  const sectionPersonal = await (await mf.dispatchFetch(`https://app.fixture/api/personal?kind=category&path=${encodeURIComponent(sectionHref)}`, { headers: { cookie } })).json() as { canSave: boolean; savedMaterialIds: string[] };
  assert.equal(sectionPersonal.canSave, true);
  assert.ok(sectionPersonal.savedMaterialIds.includes("material_tg_n100900_101"));
  assert.equal((await mf.dispatchFetch("https://app.fixture/api/personal?kind=material&path=nope")).status, 400);
  // Արմատի (root) տվյալը անձնական է. այն cache-ից չի տրվում
  const rootData = await mf.dispatchFetch(`${dataUrl.replace("_routes=", "_routes=root,")}`, { headers: { cookie } });
  assert.match(rootData.headers.get("server-timing") ?? "", /edge;desc="bypass"/u);
  const userBSave = await mf.dispatchFetch("https://app.fixture/saved", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin: "https://app.fixture", cookie: userBCookie },
    body: new URLSearchParams({ intent: "save", materialId: "material_tg_n100900_102", personalNote: "Օրինակ երկրորդ անձնական նշում" }),
  });
  assert.equal(userBSave.status, 200);

  const authenticatedNoteSearch = await mf.dispatchFetch(
    `https://app.fixture/search?q=${encodeURIComponent("օրինակ")}`,
    { headers: { cookie } },
  );
  const authenticatedNoteHtml = await authenticatedNoteSearch.text();
  assert.equal(authenticatedNoteSearch.status, 200);
  assert.match(authenticatedNoteHtml, /Իմ նշումներից/u);
  assert.match(authenticatedNoteHtml, /Իմ նշումից/u);
  assert.match(authenticatedNoteHtml, /data-material-id="material_tg_n100900_101"/u);
  assert.doesNotMatch(authenticatedNoteHtml, /data-material-id="material_tg_n100900_102"/u);

  const mergedDescription = await mf.dispatchFetch(
    `https://app.fixture/search?q=${encodeURIComponent("Նկարագրություն")}`,
    { headers: { cookie } },
  );
  const mergedDescriptionHtml = await mergedDescription.text();
  assert.equal((mergedDescriptionHtml.match(/data-material-id="material_tg_n100900_102"/gu) ?? []).length, 1);
  assert.match(mergedDescriptionHtml, /Որոնման արդյունքներ/u);
  assert.match(mergedDescriptionHtml, /Իմ նշումից/u);
  // The snippet label says where a match is; per-field "matched in…" badges are no longer shown.
  assert.doesNotMatch(mergedDescriptionHtml, /Համընկնում՝ նկարագրության մեջ/u);

  const guestNoteSearch = await mf.dispatchFetch(
    `https://app.fixture/search?q=${encodeURIComponent("օրինակ")}`,
  );
  const guestNoteHtml = await guestNoteSearch.text();
  assert.doesNotMatch(guestNoteHtml, /Իմ նշումներից|Իմ նշումից|data-material-id="material_tg_n100900_101"/u);

  const duplicateSearch = await mf.dispatchFetch(
    `https://app.fixture/search?q=${encodeURIComponent("խաղաղություն")}`,
    { headers: { cookie } },
  );
  const duplicateSearchHtml = await duplicateSearch.text();
  assert.equal((duplicateSearchHtml.match(/data-material-id="material_tg_n100900_101"/gu) ?? []).length, 1);
  assert.match(duplicateSearchHtml, /Որոնման արդյունքներ/u);
  assert.match(duplicateSearchHtml, /Իմ նշումից/u);
  assert.ok(
    bridgeRequestPaths.every((path) => !decodeURIComponent(path).includes("Իմ օրինակ խաղաղություն նշումը") &&
      !decodeURIComponent(path).includes("Նկարագրություն՝ իմ անձնական նշումից") &&
      !decodeURIComponent(path).includes("Օրինակ երկրորդ անձնական նշում")),
    "personal note text must never be sent to the Telegram Bridge",
  );

  await database.prepare(
    "INSERT INTO saved_materials (user_id,chat_id,message_id,personal_note) VALUES ('telegram:70001',?,999,'Հին նշում')",
  ).bind(MOCK_CHAT_ID).run();
  // Legacy rows stored the chat ID without its -100 prefix; they must not break the page.
  await database.prepare(
    "INSERT INTO saved_materials (user_id,chat_id,message_id,personal_note) VALUES ('telegram:70001','900',998,'')",
  ).run();
  const savedPage = await mf.dispatchFetch("https://app.fixture/saved", { headers: { cookie } });
  const savedHtml = await savedPage.text();
  assert.equal(savedPage.status, 200, savedHtml.slice(0, 300));
  assert.match(savedHtml, /Առավոտյան աղոթք/u);
  assert.match(savedHtml, /Հրապարակումն այլևս հասանելի չէ/u);
  const unavailableNoteSearch = await mf.dispatchFetch(
    `https://app.fixture/search?q=${encodeURIComponent("Հին նշում")}`,
    { headers: { cookie } },
  );
  const unavailableNoteHtml = await unavailableNoteSearch.text();
  assert.match(unavailableNoteHtml, /Հրապարակումն այլևս հասանելի չէ/u);
  assert.match(unavailableNoteHtml, /Իմ նշումից/u);

  const analyticsColumns = await database.prepare("PRAGMA table_info(search_query_aggregates)").all<{ name: string }>();
  assert.ok(analyticsColumns.results.some((column: { name: string }) => column.name === "query_hash"));
  assert.ok(!analyticsColumns.results.some((column: { name: string }) => /query_text|user_id|ip_address/u.test(column.name)));
  const analytics = await database.prepare(
    "SELECT query_hash, query_count, zero_result_count FROM search_query_aggregates LIMIT 100",
  ).all<{ query_hash: string; query_count: number; zero_result_count: number }>();
  assert.ok(analytics.results.length > 0);
  assert.ok(analytics.results.every((row: { query_hash: string; query_count: number; zero_result_count: number }) =>
    /^[a-f0-9]{64}$/u.test(row.query_hash) && row.query_count > 0 && row.zero_result_count >= 0));

  const bulkSearchRows = Array.from({ length: 120 }, (_, index) => {
    const messageId = 10_000 + index;
    const marker = index === 119 ? "եզակի մեծ որոնման նշիչ" : `լրացուցիչ նյութ ${index}`;
    const normalized = normalizeTelegramSearchText(marker);
    return [database.prepare(
      `INSERT INTO library_materials
       (chat_id,message_id,material_id,topic_key,topic_id,constituent_message_ids_json,content_type,title,
        telegram_url,content_text,caption_text,formatted_text_json,formatted_caption_json,tags_json,
        content_hash,source_revision,sync_state,synced_at)
       VALUES (?,?,?,?,?,'[]','text',?,?,?,'','{"text":"","entities":[]}','{"text":"","entities":[]}','[]',?,?,'ready',?)`,
    ).bind(MOCK_CHAT_ID, messageId, `bulk-material-${messageId}`, MOCK_TOPIC_ID, 700, marker,
      `https://t.me/c/fixture/${messageId}`, marker, "b".repeat(64), String(messageId), new Date().toISOString()),
    database.prepare(
      `INSERT INTO library_search_documents
       (chat_id,message_id,field_id,ordinal,field_kind,original_text,normalized_text,aliases_text,is_primary)
       VALUES (?,?,'title-0',0,'title',?,?,?,1)`,
    ).bind(MOCK_CHAT_ID, messageId, marker, normalized, searchAliases(marker).join(" ")),
    database.prepare(
      "INSERT INTO library_search_fts(chat_id,message_id,field_id,normalized_text,aliases_text) VALUES (?,?,'title-0',?,?)",
    ).bind(MOCK_CHAT_ID, messageId, normalized, searchAliases(marker).join(" "))];
  }).flat();
  await database.batch(bulkSearchRows);
  const largeSearch = await mf.dispatchFetch(
    `https://app.fixture/api/search-page?q=${encodeURIComponent("եզակի մեծ որոնման նշիչ")}`,
  );
  assert.equal(largeSearch.status, 200, "global search hydration must stay below D1 expression-depth limits");
  const largeSearchData = await largeSearch.json() as { materials: Array<{ id: string }> };
  assert.ok(largeSearchData.materials.some((material) => material.id === "bulk-material-10119"));
  assert.equal(bridgeRequestPaths.length, 0, `normal public reads must not call Telegram Bridge: ${bridgeRequestPaths.join(", ")}`);
});

test("production-like SSR bursts isolate client aborts without hanging healthy requests", async (context) => {
  const serverRoot = resolve(ROOT, "build/server");
  const serverModules = readdirSync(serverRoot, { recursive: true })
    .filter((path): path is string => typeof path === "string" && path.endsWith(".js"))
    .map((path) => ({ type: "ESModule" as const, path, contents: readFileSync(resolve(serverRoot, path), "utf8") }));
  let bridgeUnavailable = false;
  const mf = new Miniflare(convertV4MiniflareOptions({
    workers: [{
      name: "bridge-worker-stress",
      compatibilityDate: "2026-10-06",
      modules: serverModules,
      d1Databases: { DB: "stress-db" },
      r2Buckets: { MEDIA: "stress-media" },
      bindings: {
        TELEGRAM_BOT_TOKEN: BOT_TOKEN,
        TELEGRAM_BRIDGE_SHARED_SECRET: BRIDGE_SECRET,
      },
      outboundService: (request: Request) => bridgeUnavailable
        ? delayedValue(new Response("late"), request.signal, 5_000)
        : new Response("no bridge", { status: 503 }),
    }],
  } as unknown as Parameters<typeof convertV4MiniflareOptions>[0]));
  context.after(() => mf.dispose());
  const database = await mf.getD1Database("DB");
  const mediaBucket = await mf.getR2Bucket("MEDIA");
  await applyMigrations(database);
  await seedCloudLibrary(database, mediaBucket as unknown as TestR2Bucket);

  const routes = [
    "/",
    `/categories/${MOCK_TOPIC_SLUG}`,
    "/materials/material_tg_n100900_101",
    `/search?q=${encodeURIComponent("Սաղմ")}`,
  ];
  let completed = 0;
  let intentionalAborts = 0;
  for (let burst = 0; burst < 3; burst += 1) {
    const controllers = Array.from({ length: 50 }, () => new AbortController());
    const pending = controllers.map(async (controller, index) => {
      try {
        const response = await mf.dispatchFetch("https://app.fixture/", {
          signal: controller.signal,
        });
        if (index >= 10) {
          assert.equal(response.status, 200);
          completed += 1;
        }
      } catch (error) {
        if (index >= 10) throw error;
      }
    });
    for (let index = 0; index < 10; index += 1) {
      controllers[index].abort(new Error("intentional stress abort"));
      intentionalAborts += 1;
    }
    await Promise.all(pending);
    const mixed = await Promise.all(Array.from({ length: 30 }, (_, index) =>
      mf.dispatchFetch(`https://app.fixture${routes[index % routes.length]}`)
    ));
    assert.ok(mixed.every((response) => response.status === 200));
    completed += mixed.length;
  }
  assert.equal(completed, 210);
  assert.equal(intentionalAborts, 30);
  bridgeUnavailable = true;
  const unavailableStartedAt = performance.now();
  const unavailable = await mf.dispatchFetch("https://app.fixture/?refresh=1");
  assert.equal(unavailable.status, 200, "public SSR must remain available when the sync Bridge is down");
  assert.ok(performance.now() - unavailableStartedAt < 3_000, "cloud-only SSR must not wait for the Bridge");
});

// Ինչ է անում այս ֆայլը. Miniflare-ով ստուգում է կայքը D1/R2-ից. loader-ներ, SSR, էջանիշներ, մասնավոր մեդիա,
// .data-ի cache-ը և SSR-ի ծանրաբեռնվածությունը։ Աշխատում է `pnpm test`-ով (scripts/check.sh)։
