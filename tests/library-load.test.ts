import assert from "node:assert/strict";
import test from "node:test";

import { MOCK_TOPIC_SLUG } from "./cloud-library-seed";
import { materialPath, startLibraryWorker } from "./library-worker";
import { delayedValue } from "./worker-setup";

test("ծանրաբեռնվածություն. կիսատ թողած հարցումները չեն խանգարում մյուսներին, դանդաղ դրսի սերվերը՝ էջերին", async (context) => {
  let outsideIsSlow = false;
  const site = await startLibraryWorker((request) => outsideIsSlow
    ? delayedValue(new Response("late"), request.signal, 5_000)
    : new Response("no bridge", { status: 503 }));
  context.after(() => site.mf.dispose());
  const routes = ["/", `/categories/${MOCK_TOPIC_SLUG}`, materialPath(101), `/search?q=${encodeURIComponent("Սաղմ")}`];

  let completed = 0;
  for (let burst = 0; burst < 3; burst += 1) {
    // 50 միաժամանակ այց գլխավոր էջին. առաջին 10-ը բրաուզերը կիսատ է թողնում։
    const controllers = Array.from({ length: 50 }, () => new AbortController());
    const pending = controllers.map(async (controller, index) => {
      try {
        const response = await site.fetch("/", { signal: controller.signal });
        if (index >= 10) {
          assert.equal(response.status, 200);
          completed += 1;
        }
      } catch (error) {
        if (index >= 10) throw error;
      }
    });
    for (const controller of controllers.slice(0, 10)) controller.abort(new Error("intentional stress abort"));
    await Promise.all(pending);
    // Հետո՝ 30 խառը էջ միասին։
    const mixed = await Promise.all(Array.from({ length: 30 }, (_, index) => site.fetch(routes[index % routes.length])));
    assert.ok(mixed.every((response) => response.status === 200));
    completed += mixed.length;
  }
  assert.equal(completed, 3 * (40 + 30));

  outsideIsSlow = true;
  const startedAt = performance.now();
  assert.equal(await site.status("/?refresh=1"), 200, "էջը բացվում է, նույնիսկ եթե դրսի սերվերը կախված է");
  assert.ok(performance.now() - startedAt < 3_000, "էջը դրսի սերվերին չի սպասում");
});

// Ինչ է անում այս ֆայլը. Miniflare-ով ստուգում է կայքը ծանրաբեռնվածության տակ. միաժամանակ հարցումներ,
// կիսատ թողած այցեր և կախված դրսի սերվեր։ Worker-ը՝ tests/library-worker.ts։ Աշխատում է `pnpm test`-ով։
