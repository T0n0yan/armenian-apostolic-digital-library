import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

/** public/sw.js-ը՝ առանց բրաուզերի։ */
async function worker() {
  const context = vm.createContext({ self: { location: { origin: "https://library.test" }, addEventListener() {} }, URL, URLSearchParams, Date, Headers, Response });
  vm.runInContext(await readFile(new URL("../public/sw.js", import.meta.url), "utf8"), context);
  return context;
}
const kept = (headers: Record<string, string | number>) => ({ headers: new Headers(Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, String(value)]))) });

test("գլխավոր էջի տվյալների հասցեն (/_.data) ճանաչվում է որպես «/»", async () => {
  const sw = await worker();
  for (const path of ["/_.data", "/_root.data"]) {
    assert.equal(sw.pagePath(new URL(`https://library.test${path}?_routes=routes/home`)), "/");
    assert.equal(sw.pageAddress(new URL(`https://library.test${path}?_routes=routes/home`)), "https://library.test/");
  }
  const handle = await readFile(new URL("../workers/app/handle.ts", import.meta.url), "utf8");
  assert.ok(handle.includes('.replace(/^\\/_(root)?$/u, "/")'), "Cloudflare-ի պահոցն էլ պետք է ճանաչի /_.data-ն");
});

test("հենց նոր վերցրած էջը երկրորդ անգամ չի բերվում, նույնիսկ եթե կայքը այն րոպեներ առաջ էր պատրաստել", async () => {
  const sw = await worker();
  const now = Date.now();
  const state = { version: "1.2", resetAt: now - 1000, from: 0, changes: {} };
  assert.equal(sw.isFresh(kept({ "x-sw-at": now - 4 * 60_000, "x-sw-got": now }), "/psalms", state), true);
  assert.equal(sw.isFresh(kept({ "x-sw-at": now - 1, "x-sw-got": now - 2000 }), "/psalms", state), false, "նոր build-ից առաջ վերցրածը հին է");
  assert.equal(sw.isFresh(kept({ "x-sw-at": now, "x-sw-got": now, "x-sw-old": 1 }), "/places", state), false, "կայքի հին օրինակը հաջորդ անգամ նորից է հարցվում");
  assert.equal(sw.isFresh(kept({ "x-sw-at": now, "x-sw-got": now }), "/places", state), true);
});

test("կայքի հին օրինակը նշվում է պահելիս", async () => {
  const sw = await worker();
  const made = Date.parse("2026-12-23T10:00:00Z");
  const stamp = async (date: string) => (await sw.stamped(new Response("x", { headers: { "x-made-at": String(made), date } }))).headers;
  assert.equal((await stamp("Wed, 23 Dec 2026 10:03:00 GMT")).has("x-sw-old"), false);
  assert.equal((await stamp("Wed, 23 Dec 2026 11:00:00 GMT")).has("x-sw-old"), true);
});

// Ինչ է անում այս ֆայլը. ստուգում է հեռախոսի պահոցի (public/sw.js) կանոնները՝ երբ էջը նորից չի բերվում։
