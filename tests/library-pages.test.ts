import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test, { after, before } from "node:test";

import { MOCK_TOPIC_SLUG } from "./cloud-library-seed";
import { materialPath, startLibraryWorker, type LibraryWorker } from "./library-worker";
import { mediaInventoryPage } from "../app/data/media-inventory.server";
import { MOCK_TELEGRAM_POSTS } from "../services/telegram-bridge/src/mock-adapter";

let site: LibraryWorker;
before(async () => { site = await startLibraryWorker(); });
after(() => site?.stop());

test("գրադարանի migration-ը միայն ավելացնում է և անձնական տվյալներ չունի", () => {
  const sql = readFileSync(resolve(import.meta.dirname, "../migrations/0012_cloud_library.sql"), "utf8").replace(/^\s*--.*$/gmu, "");
  assert.doesNotMatch(sql, /(?:^|;)\s*(?:DROP|DELETE|UPDATE|ALTER)\b/imu);
  for (const table of [
    "library_sources", "library_topics", "library_materials", "library_material_blocks",
    "library_media", "library_album_members", "library_search_documents", "library_sync_cursors",
    "library_sync_runs", "library_sync_failures",
  ]) assert.match(sql, new RegExp(`CREATE TABLE ${table}\\b`, "u"));
  assert.doesNotMatch(sql, /\b(?:app_users|saved_materials|personal_note|init_data)\b/iu);
});

test("մեդիայի գույքագրում. ջնջման թեկնածու է միայն R2-ի չօգտագործվող ֆայլը", async () => {
  const referenced = await site.database.prepare("SELECT r2_key AS key FROM library_media WHERE r2_key IS NOT NULL LIMIT 1").first<{ key: string }>();
  assert.ok(referenced);
  const old = new Date(Date.now() - 30 * 86_400_000);
  const inventory = await mediaInventoryPage({ list: async () => ({
    objects: [referenced.key, "v1/unused", "places/private", "public-index/title/old.json"].map((key) => ({ key, size: 10, uploaded: old })),
    truncated: true, cursor: "next-page",
  }) } as unknown as Parameters<typeof mediaInventoryPage>[0], site.database as unknown as Parameters<typeof mediaInventoryPage>[1]);
  assert.deepEqual(inventory.candidates.map((item) => item.key), ["v1/unused"]);
  assert.equal(inventory.bytes, 40);
  assert.equal(inventory.next, "next-page");
});

test("սրբավայրեր և sitemap. երևում է միայն հրապարակվածը", async () => {
  await site.database.prepare("INSERT INTO places(id,name,latitude,longitude,published,credit_name,photos_json) VALUES ('qa-visible','Փորձնական սրբավայր',40,44,1,'not-in-public-summary','[\"cover.jpg\",\"second.jpg\"]'), ('qa-hidden','Փորձնական թաքնված',40,44,0,'','[]')").run();
  const found = await site.json<{ places: { id: string; cover: string }[] }>("/api/places-search?q=" + encodeURIComponent("Փորձնական"));
  assert.deepEqual(found.places.map((item) => item.id), ["qa-visible"]);
  assert.equal(found.places[0].cover, "cover.jpg");
  assert.doesNotMatch(JSON.stringify(found), /not-in-public-summary|second.jpg/);
  const { html: sitemap } = await site.page("/sitemap.xml");
  assert.match(sitemap, /\/places\/qa-visible/);
  assert.doesNotMatch(sitemap, /qa-hidden/);
  // Առաջին տեքստային գրառումը բաժնի ներածությունն է, ոչ թե առանձին նյութ։
  assert.doesNotMatch(sitemap, /<loc>[^<]*\/materials\/material_tg_n100900_67<\/loc>/u);
  for (const id of [101, 102]) assert.match(sitemap, new RegExp(`<loc>[^<]*${materialPath(id)}</loc>`, "u"));
});

test("գլխավոր էջ. բաժինները, էջի cache-ը և որոնման ինդեքսը", async () => {
  const home = await site.page("/");
  assert.equal(home.status, 200);
  assert.match(home.headers.get("server-timing") ?? "", /edge;desc="miss", app;dur=\d+/u);
  for (const topic of ["Աղոթքներ", "Սրբերի կյանք", "Ավետարանի ուսուցում", "Սաղմոսներ", "Հարցեր Աստվածաշնչից", "Օրվա ընթերցանություն"]) {
    assert.match(home.html, new RegExp(topic, "u"));
  }
  assert.doesNotMatch(home.html, />General</u);
  // Երկրորդ այցը տրվում է cache-ից, իսկ ներքին նշումը (X-Stored-At) բրաուզերին չի հասնում։
  // Պահումն ավարտվում է պատասխանից հետո (waitUntil), ուստի սպասում ենք մինչև 2 վրկ, ոչ թե անմիջապես ստուգում։
  let again = await site.page("/");
  for (let attempt = 0; attempt < 20 && !/desc="hit"/u.test(again.headers.get("server-timing") ?? ""); attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    again = await site.page("/");
  }
  assert.match(again.headers.get("server-timing") ?? "", /edge;desc="hit"/u);
  assert.equal(again.headers.get("x-stored-at"), null);
  assert.equal(again.headers.get("cache-control"), "public, max-age=30");

  const redirect = await site.fetch("/api/search-index?v=old", { redirect: "manual" });
  assert.equal(redirect.status, 302);
  const index = await site.json<{ version: string; items: unknown[] }>(redirect.headers.get("location")!);
  assert.ok(index.items.length > 0);
  const texts = await site.json<{ version: string; texts: Array<[string, string]> }>(`/api/search-texts?v=${encodeURIComponent(index.version)}`);
  assert.ok(texts.texts.some(([id, text]) => id && text), "հեռախոսի որոնումը ստանում է նաև տեքստերը");
  const snapshot = await (site.media as unknown as { head(key: string): Promise<{ customMetadata: { version: string } } | null> }).head("public-index/title/current.json");
  assert.equal(snapshot?.customMetadata.version, `${index.version}:2`);
});

test("բաժնի էջ. բոլոր նյութերը մեկ անգամից, առանց «Բեռնել ավելին»-ի", async () => {
  const { html } = await site.page(`/categories/${MOCK_TOPIC_SLUG}`);
  assert.match(html, /Առավոտյան աղոթք/u);
  // Աղոթքները՝ կոմպակտ ցուցակ. առանց նկարի սյան, տեսակի նշանը՝ միայն ոչ տեքստային գրառումների համար։
  for (const label of ["Նկար", "2 նկար", "Տեսանյութ", "Հարցում", "Տեղադրություն", "Այլ նյութ"]) assert.match(html, new RegExp(label, "u"));
  assert.doesNotMatch(html, />Տեքստ</u);
  assert.doesNotMatch(html, /aspect-\[4\/3\]/u);
  assert.doesNotMatch(html, /Բեռնել ավելին/u);
  const posts = await site.json<{ materials: Array<{ id: string }>; nextCursor: string | null }>(`/api/categories/${MOCK_TOPIC_SLUG}/posts`);
  assert.equal(posts.nextCursor, null);
  assert.equal(new Set(posts.materials.map((material) => material.id)).size, MOCK_TELEGRAM_POSTS.filter((post) => !post.deleted).length);
  assert.equal(await site.status(`/api/categories/${MOCK_TOPIC_SLUG}/posts?cursor=invalid`), 400);
  assert.match((await site.page("/saved")).html, /Մտիր, որ պահես նյութեր/u);
});

test("նյութի էջեր. ամեն տեսակ (նկար, ձևաչափված տեքստ, վիդեո, հարցում, քարտեզ, ձայն)", async () => {
  const image = await site.page(materialPath(102));
  assert.equal(image.status, 200);
  // Առաջին նկարը (LCP) բեռնվում է անմիջապես, առանց թափանցիկ նախնական պատկերի։
  assert.match(image.html, /<img[^>]+loading="eager"[^>]+fetchPriority="high"/u);
  assert.doesNotMatch(image.html, /<img[^>]+thumbnail=1/u);

  const { html: rich } = await site.page(materialPath(112));
  // Սկզբի վերնագիրը կրկնում է էջի վերնագիրը, ուստի ցույց է տրվում մեկ անգամ՝ h1-ում։
  assert.match(rich, /<h1[^>]*>.*աչափված ընթերցում<\/span><\/h1>/su);
  assert.doesNotMatch(rich, /<h2[^>]*>Ձևաչափված ընթերցում<\/h2>/u);
  // Աղոթքների բաժնում առաջին տառը զարդատառ է։
  assert.match(rich, /<strong><span class="ornate-initial">Թ<\/span>ավ տեքստ<\/strong>/u);
  assert.match(rich, /<blockquote/u);
  assert.match(rich, /Նկարի բացատրություն/u);
  assert.doesNotMatch(rich, /dangerouslySetInnerHTML|javascript:/u);
  assert.match((await site.page(materialPath(101))).html, /<strong><span class="ornate-initial">Տ<\/span><\/strong><strong>ե՛ր<\/strong>/u);

  const { html: video } = await site.page(materialPath(106));
  assert.match(video, /<video/u);
  assert.match(video, /thumbnail=1/u);
  const { html: poll } = await site.page(materialPath(109));
  // Հյուրը տեսնում է հարցումը և մուտքի հրավերը, բայց ոչ պատասխանները։
  assert.match(poll, /Պատասխանելու համար մուտք գործեք/u);
  assert.doesNotMatch(poll, /Ընտրված պատասխան|Ճիշտ պատասխան|explanation/u);
  assert.match((await site.page(materialPath(108))).html, /Բացել քարտեզում/u);
  const { html: unsupported } = await site.page(materialPath(110));
  assert.match(unsupported, /Telegram-ում հասանելի հավելված կամ ձևաչափ/u);
  assert.doesNotMatch(unsupported, /MessageMediaUnsupported/u);
  assert.match((await site.page(materialPath(107))).html, /<audio/u);
  assert.doesNotMatch(image.html + video, /fixture_bridge_secret|fixture-access-client|TELEGRAM_SESSION|TELEGRAM_API_HASH/u);
});

// Ինչ է անում այս ֆայլը. Miniflare-ով ստուգում է կայքի հանրային էջերը D1/R2-ից. գլխավոր, բաժին, նյութի էջեր,
// սրբավայրեր, sitemap, մեդիայի գույքագրում։ Worker-ը՝ tests/library-worker.ts։ Աշխատում է `pnpm test`-ով։
