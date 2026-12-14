import assert from "node:assert/strict";
import test from "node:test";

import { applyMigrations, signIn, startWorker } from "./worker-setup";

// Ա5. Անձնական API-ները (հիշեցումներ, push, ընդգծումներ, պահված համարներ)։ Հյուրը փոխել չի կարող,
// ուրիշ կայքից եկած կանչը մերժվում է, և մեկ ընթերցողը չի տեսնում ու չի ջնջում մյուսի տվյալները։

const BOT_TOKEN = "000000000:fixture-token-not-a-secret";
const SITE = "https://app.fixture";

test("անձնական API-ներ. մուտք, ուրիշ կայք, ուրիշի տվյալներ", async (context) => {
  const mf = startWorker({ bindings: { TELEGRAM_BOT_TOKEN: BOT_TOKEN }, outboundService: () => new Response("offline", { status: 503 }) });
  context.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  await applyMigrations(db);

  const call = async (method: string, path: string, cookie = "", body?: object, origin = SITE) => {
    const response = await mf.dispatchFetch(`${SITE}${path}`, {
      method, headers: { "content-type": "application/json", origin, cookie }, body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    return { status: response.status, json: (() => { try { return JSON.parse(text) as Record<string, unknown>; } catch { return null; } })() };
  };
  const writes: [string, object][] = [
    ["/api/reminders", { materialId: "x" }],
    ["/api/push", { endpoint: "https://push.example/x", remove: true }],
    ["/api/highlights", { action: "delete", id: "x" }],
    ["/api/saved-verses", { materialId: "x", verse: 1, saved: true }],
  ];

  // Հյուր. գրել՝ 401, կարդալ՝ դատարկ կամ 401։
  for (const [path, body] of writes) assert.equal((await call("POST", path, "", body)).status, 401, path);
  assert.deepEqual((await call("GET", "/api/reminders?upcoming=1")).json, { reminders: [], missed: [] });
  assert.equal((await call("GET", "/api/reminders?materialId=x")).status, 401);
  assert.equal((await call("GET", "/api/highlights?q=աղոթք")).json?.signedIn, false);

  const alice = await signIn(mf, SITE, BOT_TOKEN, 70301);
  const bob = await signIn(mf, SITE, BOT_TOKEN, 70302);
  // Ուրիշ կայքից՝ նույնիսկ մուտք գործածի cookie-ով՝ մերժում։
  for (const [path, body] of writes) assert.ok([400, 403].includes((await call("POST", path, alice, body, "https://evil.example")).status), path);

  // Alice-ի ընդգծումը և push-ը. Bob-ը չի տեսնում և չի ջնջում։
  await db.prepare("INSERT INTO highlights (id, user_id, chat_id, message_id, kind, quote, title) VALUES ('h-alice', 'telegram:70301', '-100', 5, 'question', 'Աղոթքի մասին հարց', 'Նյութ')").run();
  await db.prepare("INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth) VALUES ('https://push.example/alice', 'telegram:70301', 'p', 'a')").run();
  assert.equal((await call("GET", "/api/highlights?q=աղոթք", alice)).json?.total, 1);
  assert.equal((await call("GET", "/api/highlights?q=աղոթք", bob)).json?.total, 0);
  assert.equal((await call("GET", "/api/highlights?questions=1", bob)).json?.openQuestions, 0);
  assert.equal((await call("POST", "/api/highlights", bob, { action: "delete", id: "h-alice" })).status, 200);
  assert.equal((await call("POST", "/api/highlights", bob, { action: "update", id: "h-alice", note: "Bob-ից" })).status, 404);
  assert.equal((await call("POST", "/api/push", bob, { endpoint: "https://push.example/alice", remove: true })).status, 200);
  const left = await db.prepare("SELECT (SELECT COUNT(*) FROM highlights WHERE id = 'h-alice' AND note = '') AS highlights, (SELECT COUNT(*) FROM push_subscriptions WHERE endpoint = 'https://push.example/alice') AS push").first<{ highlights: number; push: number }>();
  assert.deepEqual(left, { highlights: 1, push: 1 }, "Alice-ի տվյալները մնացին");
  // Իսկ Alice-ը՝ կարող է։
  assert.equal((await call("POST", "/api/highlights", alice, { action: "delete", id: "h-alice" })).status, 200);
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM highlights").first<{ count: number }>())?.count, 0);
});

// Ինչ է անում այս ֆայլը. ստուգում է անձնական API-ների պաշտպանությունը (Ա5)՝ հյուր, ուրիշ կայք, ուրիշ ընթերցողի տվյալներ։
// Աշխատում է `pnpm test`-ով։
