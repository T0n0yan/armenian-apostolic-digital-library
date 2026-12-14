import assert from "node:assert/strict";
import test from "node:test";

import { applyMigrations, startWorker, telegramInitData } from "./worker-setup";

// Ա3. Մուտք և ելք. /telegram/session (Mini App), /auth/logout, /auth/telegram էջը։
// Ստուգում ենք, որ կեղծ, հին կամ ուրիշ կայքից եկած initData-ն մուտք չի տալիս, իսկ «Ելք բոլոր սարքերից»-ը
// իսկապես անվավեր է դարձնում հին cookie-ն։

const BOT_TOKEN = "000000000:fixture-token-not-a-secret";
const SITE = "https://app.fixture";

test("մուտք և ելք", async (context) => {
  const mf = startWorker({ bindings: { TELEGRAM_BOT_TOKEN: BOT_TOKEN }, outboundService: () => new Response("offline", { status: 503 }) });
  context.after(() => mf.dispose());
  await applyMigrations(await mf.getD1Database("DB"));

  const session = async (initData: string, headers: Record<string, string> = {}) => {
    const response = await mf.dispatchFetch(`${SITE}/telegram/session`, {
      method: "POST", headers: { "content-type": "application/json", origin: SITE, ...headers }, body: JSON.stringify({ initData }),
    });
    await response.arrayBuffer();
    return { status: response.status, cookie: response.headers.get("set-cookie") ?? "" };
  };
  // Մուտք գործա՞ծ է. պահված համարների API-ն հյուրին տալիս է 401, մուտք գործածին՝ 400 (դատարկ հարցում)։
  const signedIn = async (cookie: string) => {
    const response = await mf.dispatchFetch(`${SITE}/api/saved-verses`, { method: "POST", headers: { "content-type": "application/json", origin: SITE, cookie }, body: "{}" });
    await response.arrayBuffer();
    assert.ok([400, 401].includes(response.status), `անսպասելի ${response.status}`);
    return response.status === 400;
  };
  const user = { id: 70201, first_name: "Fixture" };

  // Կեղծ ստորագրություն, հին (2 օր) initData, սխալ տեսակ, ուրիշ կայքից՝ մերժում, cookie չկա։
  const forged = telegramInitData(BOT_TOKEN, user).replace(/hash=[0-9a-f]/u, (match) => match.endsWith("0") ? `${match.slice(0, -1)}1` : `${match.slice(0, -1)}0`);
  for (const result of [
    await session(forged),
    await session(telegramInitData(BOT_TOKEN, user, Math.floor(Date.now() / 1000) - 2 * 86_400)),
    await session(telegramInitData("111:another-bot", user)),
  ]) {
    assert.equal(result.status, 401);
    assert.equal(result.cookie, "");
  }
  const wrongType = await mf.dispatchFetch(`${SITE}/telegram/session`, { method: "POST", headers: { origin: SITE }, body: "initData=x" });
  assert.equal(wrongType.status, 415);
  await wrongType.arrayBuffer();
  const foreign = await session(telegramInitData(BOT_TOKEN, user), { origin: "https://evil.example" });
  assert.ok([400, 403].includes(foreign.status));
  assert.equal(foreign.cookie, "");

  // Ճիշտ initData. cookie՝ HttpOnly, SameSite=Lax, Secure, ամբողջ կայքի համար։
  const good = await session(telegramInitData(BOT_TOKEN, user));
  assert.equal(good.status, 200);
  assert.match(good.cookie, /^library_telegram_session=[^;]+; Path=\/; Max-Age=\d+; HttpOnly; SameSite=Lax; Secure$/u);
  const cookie = good.cookie.split(";", 1)[0]!;
  assert.equal(await signedIn(""), false);
  assert.equal(await signedIn(cookie), true);
  // Ստորագրության մեկ նիշը փոխված՝ մուտք չկա։
  assert.equal(await signedIn(cookie.replace(/.$/u, (last) => (last === "a" ? "b" : "a"))), false);

  // Ելք այս սարքից. cookie-ն ջնջվում է, էջը տանում է /saved։
  const logout = await mf.dispatchFetch(`${SITE}/auth/logout`, { method: "POST", headers: { origin: SITE, cookie }, redirect: "manual" });
  await logout.arrayBuffer();
  assert.equal(logout.status, 303);
  assert.equal(logout.headers.get("location"), "/saved");
  assert.match(logout.headers.get("set-cookie") ?? "", /library_telegram_session=; Path=\/; Max-Age=0/u);

  // Ելք բոլոր սարքերից. հին cookie-ն այլևս չի գործում, նոր մուտքը՝ գործում է։
  const all = await mf.dispatchFetch(`${SITE}/auth/logout`, { method: "POST", headers: { origin: SITE, cookie }, body: new URLSearchParams({ scope: "all" }), redirect: "manual" });
  await all.arrayBuffer();
  assert.equal(all.status, 303);
  assert.equal(await signedIn(cookie), false);
  const again = await session(telegramInitData(BOT_TOKEN, user));
  assert.equal(await signedIn(again.cookie.split(";", 1)[0]!), true);

  // Բրաուզերի մուտքի էջը բացվում է։
  const page = await mf.dispatchFetch(`${SITE}/auth/telegram`);
  await page.arrayBuffer();
  assert.equal(page.status, 200);
});

// Ինչ է անում այս ֆայլը. ստուգում է ընթերցողի մուտքը և ելքը (Ա3)՝ կեղծ/հին/օտար initData, cookie-ի հատկությունները,
// կեղծված cookie, ելք և «Ելք բոլոր սարքերից»։ Աշխատում է `pnpm test`-ով։
