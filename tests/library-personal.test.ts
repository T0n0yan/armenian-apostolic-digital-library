import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import { formPost, materialPath, startLibraryWorker, type LibraryWorker } from "./library-worker";
import { MOCK_CHAT_ID } from "../services/telegram-bridge/src/mock-adapter";

let site: LibraryWorker;
let readerA = "";
let readerB = "";
before(async () => {
  site = await startLibraryWorker();
  readerA = await site.signIn(70001);
  readerB = await site.signIn(70002);
});
after(() => site?.stop());

const sql = (query: string) => site.database.prepare(query).run();
/** Նյութը պահել «Պահածներ»-ում՝ անձնական նշումով։ */
async function save(cookie: string, messageId: number, personalNote: string) {
  assert.equal(await site.status("/saved", formPost(cookie, { intent: "save", materialId: `material_tg_n100900_${messageId}`, personalNote })), 200);
}
const ids = (html: string, messageId: number) => (html.match(new RegExp(`data-material-id="material_tg_n100900_${messageId}"`, "gu")) ?? []).length;

test("ադմինի էջեր. վիճակագրությունը և մեդիայի գույքագրումը՝ միայն տիրոջը", async () => {
  await sql("INSERT INTO places(id,name,latitude,longitude,published) VALUES ('qa-visible','Փորձնական սրբավայր',40,44,1)");
  const status = (path: string) => site.status(path, site.withCookie(readerA));
  assert.equal(await site.status("/admin/media-inventory"), 403);
  assert.equal(await site.status("/admin/usage"), 403);
  assert.equal(await status("/admin/usage"), 403);
  // Սրբավայրերի ադմինը դեռ տեր չէ։
  await sql("UPDATE app_users SET role = 'admin' WHERE id = 'telegram:70001'");
  await sql("INSERT INTO admin_access(user_id,owner,permissions) VALUES ('telegram:70001',0,'[\"places\"]')");
  assert.equal(await status("/admin/usage"), 403);
  assert.equal(await status("/admin/media-inventory"), 403);

  await sql("UPDATE admin_access SET owner = 1 WHERE user_id = 'telegram:70001'");
  const usage = await site.page("/admin/usage", readerA);
  assert.equal(usage.status, 200);
  assert.match(usage.headers.get("cache-control") ?? "", /private, no-store/);
  assert.match(usage.html, /Թվերը դեռ միացված չեն/u);
  const inventory = await site.page("/admin/media-inventory", readerA);
  assert.equal(inventory.status, 200);
  assert.match(inventory.headers.get("cache-control") ?? "", /private, no-store/);
  // Սրբավայրը թաքցնելուց հետո այն անմիջապես չի երևում որոնման մեջ (cache-ն էլ է մաքրվում)։
  assert.equal(await site.status("/admin/places", formPost(readerA, { intent: "hide", placeId: "qa-visible" })), 302);
  const hidden = await site.json<{ places: unknown[] }>("/api/places-search?q=" + encodeURIComponent("Փորձնական"));
  assert.equal(hidden.places.length, 0);

  await sql("UPDATE admin_access SET owner = 0 WHERE user_id = 'telegram:70001'");
  assert.equal(await status("/admin/usage.data"), 403, "React Router-ի .data հարցումն էլ է փակ");
  await sql("UPDATE app_users SET role = 'member' WHERE id = 'telegram:70001'");
});

test("պահածներ. նշումը պահվում է որպես հղում, էջի .data-ն բոլորի համար նույնն է", async () => {
  await save(readerA, 101, "Իմ օրինակ խաղաղություն նշումը");
  assert.deepEqual(
    await site.database.prepare("SELECT user_id,chat_id,message_id,personal_note FROM saved_materials").first(),
    { user_id: "telegram:70001", chat_id: MOCK_CHAT_ID, message_id: 101, personal_note: "Իմ օրինակ խաղաղություն նշումը" },
  );
  await save(readerA, 102, "Նկարագրություն՝ իմ անձնական նշումից");

  const canonical = /<link rel="canonical" href="([^"]+)"/u.exec((await site.page(materialPath(101))).html)?.[1] ?? "";
  const path = new URL(canonical, "https://app.fixture").pathname;
  assert.match(path, /^\/[a-z]+\/[^/]+$/u, path);
  const dataPath = `${path}.data?_routes=${path.startsWith("/materials/") ? "routes%2Fmaterial" : "section-item"}`;
  const dataA = await site.page(dataPath, readerA);
  assert.equal(dataA.status, 200);
  const dataB = await site.page(dataPath, readerB);
  assert.equal(dataB.html, dataA.html, "մյուս ընթերցողը ստանում է նույն տվյալը");
  assert.equal((await site.page(dataPath)).html, dataA.html, "անանունը ստանում է նույն տվյալը");
  assert.match(dataB.headers.get("server-timing") ?? "", /edge;desc="hit"/u, "մուտք գործածի .data-ն էլ cache-ից է");
  assert.equal(dataB.headers.get("x-offline-public"), "1");
  // Արմատի (root) տվյալը անձնական է. cache-ից չի տրվում։
  const root = await site.page(dataPath.replace("_routes=", "_routes=root,"), readerA);
  assert.match(root.headers.get("server-timing") ?? "", /edge;desc="bypass"/u);

  // Անձնականը՝ միայն /api/personal-ում, և միայն իր տիրոջը։
  const personal = `/api/personal?kind=material&path=${encodeURIComponent(path)}`;
  const mine = await site.json<{ canSave: boolean; savedIds: string[] }>(personal, readerA);
  assert.equal(mine.canSave, true);
  assert.ok(mine.savedIds.includes("material_tg_n100900_101"));
  const other = await site.fetch(personal, site.withCookie(readerB));
  assert.match(other.headers.get("cache-control") ?? "", /private, no-store/u);
  assert.ok(!(await other.json() as { savedIds: string[] }).savedIds.includes("material_tg_n100900_101"));
  const guest = await site.json<{ canSave: boolean; savedIds: string[] }>(personal);
  assert.deepEqual([guest.canSave, guest.savedIds], [false, []]);
  const section = /href="(\/categories\/[^"?#]+|\/(?:psalms|pray|saints|gospel|daily|questions))"/u.exec((await site.page("/")).html)?.[1] ?? "";
  assert.ok(section, "գլխավոր էջում բաժնի հղում կա");
  const inSection = await site.json<{ canSave: boolean; savedMaterialIds: string[] }>(`/api/personal?kind=category&path=${encodeURIComponent(section)}`, readerA);
  assert.equal(inSection.canSave, true);
  assert.ok(inSection.savedMaterialIds.includes("material_tg_n100900_101"));
  assert.equal(await site.status("/api/personal?kind=material&path=nope"), 400);
});

test("որոնում իմ նշումներում. միայն իմը, առանց կրկնության", async () => {
  await save(readerB, 102, "Օրինակ երկրորդ անձնական նշում");
  const search = (query: string, cookie?: string) => site.page(`/search?q=${encodeURIComponent(query)}`, cookie);

  const notes = await search("օրինակ", readerA);
  assert.equal(notes.status, 200);
  assert.match(notes.html, /Իմ նշումներից/u);
  assert.match(notes.html, /Իմ նշումից/u);
  assert.equal(ids(notes.html, 101), 1);
  assert.equal(ids(notes.html, 102), 0, "մյուս ընթերցողի նշումը չի երևում");
  assert.doesNotMatch((await search("օրինակ")).html, /Իմ նշումներից|Իմ նշումից|data-material-id="material_tg_n100900_101"/u);

  // Նյութը գտնվում է և՛ տեքստով, և՛ նշումով, բայց ցույց է տրվում մեկ անգամ։
  for (const [query, messageId] of [["Նկարագրություն", 102], ["խաղաղություն", 101]] as const) {
    const { html } = await search(query, readerA);
    assert.equal(ids(html, messageId), 1, query);
    assert.match(html, /Որոնման արդյունքներ/u);
    assert.match(html, /Իմ նշումից/u);
    assert.doesNotMatch(html, /Համընկնում՝ նկարագրության մեջ/u);
  }
});

test("պահածներ. անհետացած նյութը և հին ձևաչափի տողը էջը չեն կոտրում", async () => {
  await site.database.prepare("INSERT INTO saved_materials (user_id,chat_id,message_id,personal_note) VALUES ('telegram:70001',?,999,'Հին նշում')").bind(MOCK_CHAT_ID).run();
  // Հին տողերում խմբի id-ն առանց -100-ի էր։
  await sql("INSERT INTO saved_materials (user_id,chat_id,message_id,personal_note) VALUES ('telegram:70001','900',998,'')");
  const saved = await site.page("/saved", readerA);
  assert.equal(saved.status, 200, saved.html.slice(0, 300));
  assert.match(saved.html, /Առավոտյան աղոթք/u);
  assert.match(saved.html, /Հրապարակումն այլևս հասանելի չէ/u);
  const { html } = await site.page(`/search?q=${encodeURIComponent("Հին նշում")}`, readerA);
  assert.match(html, /Հրապարակումն այլևս հասանելի չէ/u);
  assert.match(html, /Իմ նշումից/u);
});

test("վնասված «%» հասցեն /api/personal-ում տալիս է 400, ոչ թե սերվերի սխալ", async () => {
  for (const kind of ["material", "category"]) {
    assert.equal(await site.status(`/api/personal?kind=${kind}&path=${encodeURIComponent("/x/%E0%A4%A")}`), 400);
  }
});

// Ինչ է անում այս ֆայլը. Miniflare-ով ստուգում է մուտք գործածի մասը. ադմինի իրավունքներ, պահածներ և նշումներ,
// .data-ի ընդհանուր cache-ը, /api/personal-ը։ Worker-ը՝ tests/library-worker.ts։ Աշխատում է `pnpm test`-ով։
