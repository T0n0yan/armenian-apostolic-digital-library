import assert from "node:assert/strict";
import test from "node:test";

import { applyMigrations, startWorker, telegramInitData } from "./worker-setup";

// Ա6. Սրբավայր ավելացնելը և ադմինի գործողությունները՝ միայն ով իրավունք ունի։ Հյուրը, սովորական ընթերցողը
// կամ ուրիշ կայքից եկած կանչը մերժվում է, և D1-ում ոչինչ չի փոխվում։

const BOT_TOKEN = "000000000:fixture-token-not-a-secret";
const SITE = "https://app.fixture";

test("իրավունքներ. /places/new, /admin/places, /admin/places/:id", async (context) => {
  const mf = startWorker({ bindings: { TELEGRAM_BOT_TOKEN: BOT_TOKEN }, outboundService: () => new Response("offline", { status: 503 }) });
  context.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  await applyMigrations(db);
  await db.prepare("INSERT INTO places(id,name,latitude,longitude,published) VALUES ('qa-place','Փորձնական',40,44,1)").run();
  const places = async () => (await db.prepare("SELECT COUNT(*) AS count FROM places").first<{ count: number }>())!.count;

  const post = async (path: string, fields: Record<string, string>, headers: Record<string, string> = {}) => {
    const response = await mf.dispatchFetch(`${SITE}${path}`, { method: "POST", headers: { origin: SITE, ...headers }, body: new URLSearchParams(fields), redirect: "manual" });
    await response.arrayBuffer();
    return response.status;
  };
  const signIn = async (id: number) => {
    const session = await mf.dispatchFetch(`${SITE}/telegram/session`, {
      method: "POST", headers: { "content-type": "application/json", origin: SITE },
      body: JSON.stringify({ initData: telegramInitData(BOT_TOKEN, { id, first_name: "Fixture" }) }),
    });
    assert.equal(session.status, 200);
    return (session.headers.get("set-cookie") ?? "").split(";", 1)[0]!;
  };
  const newPlace = { name: "Կեղծ սրբավայր", kind: "church", coordinates: "40.1, 44.5" };

  // Հյուր։
  assert.equal(await post("/places/new", newPlace), 401);
  // Ուրիշ կայքից. React Router-ը ինքն է մերժում (400), մեր ստուգումը՝ 403։
  assert.ok([400, 403].includes(await post("/places/new", newPlace, { origin: "https://evil.example" })));
  assert.ok([401, 403].includes(await post("/admin/places", { intent: "hide", placeId: "qa-place" })));
  assert.ok([401, 403].includes(await post("/admin/places/qa-place", { intent: "delete" })));

  // Սովորական ընթերցող (մուտք է գործել, բայց ադմին չէ)։
  const reader = await signIn(70101);
  assert.equal(await post("/admin/places", { intent: "hide", placeId: "qa-place" }, { cookie: reader }), 403);
  assert.equal(await post("/admin/places/qa-place", { intent: "delete" }, { cookie: reader }), 403);

  // Ադմին «places» իրավունքով, բայց առանց «places-delete»-ի. ջնջել չի կարող, ուրիշ կայքից՝ ոչինչ։
  const editor = await signIn(70102);
  await db.prepare("UPDATE app_users SET role = 'admin' WHERE id = 'telegram:70102'").run();
  await db.prepare("INSERT INTO admin_access(user_id,owner,permissions) VALUES ('telegram:70102',0,'[\"places\"]')").run();
  assert.equal(await post("/admin/places/qa-place", { intent: "delete" }, { cookie: editor }), 403);
  assert.equal(await post("/admin/places", { intent: "delete", placeId: "qa-place" }, { cookie: editor }), 403);
  assert.ok([400, 403].includes(await post("/admin/places", { intent: "hide", placeId: "qa-place" }, { cookie: editor, origin: "https://evil.example" })));

  // Իսկ թաքցնել/ցույց տալ՝ կարող է (ուրեմն վերևի 403-ները իրավունքից են, ոչ թե այլ սխալից)։
  assert.equal(await post("/admin/places", { intent: "hide", placeId: "qa-place" }, { cookie: editor }), 302);
  assert.equal(await post("/admin/places", { intent: "show", placeId: "qa-place" }, { cookie: editor }), 302);

  assert.equal(await places(), 1, "ոչ մի սրբավայր չավելացավ և չջնջվեց");
  const published = await db.prepare("SELECT published FROM places WHERE id = 'qa-place'").first<{ published: number }>();
  assert.equal(published?.published, 1, "ոչ ոք չթաքցրեց");
});

// Ինչ է անում այս ֆայլը. ստուգում է, որ սրբավայր ավելացնելը և ադմինի գործողությունները մերժվում են առանց իրավունքի (Ա6)։
// Աշխատում է `pnpm test`-ով։
