import assert from "node:assert/strict";
import test from "node:test";

import { delayedValue } from "./worker-setup";
import { loadResolvedValue, ResolvedTtlCache, SharedOperationRegistry } from "../shared/async-lifecycle";

test("resolved-only Worker caches never share pending request operations", async () => {
  const cache = new ResolvedTtlCache<string, ReadonlyArray<string>>(4);
  let loads = 0;
  const controllers = Array.from({ length: 10 }, () => new AbortController());
  const requests = controllers.map((controller) => loadResolvedValue(cache, "staging:main:categories", 50, async () => {
    loads += 1;
    return delayedValue(Object.freeze(["topic"]), controller.signal);
  }));
  controllers[0].abort(new Error("first SSR request cancelled"));
  await assert.rejects(requests[0], /cancelled/u);
  assert.deepEqual(await Promise.all(requests.slice(1)), Array.from({ length: 9 }, () => ["topic"]));
  assert.equal(loads, 10, "concurrent cache misses must own independent Worker I/O");
  assert.deepEqual(await loadResolvedValue(cache, "staging:main:categories", 50, async () => {
    throw new Error("resolved cache miss");
  }), ["topic"]);
  cache.invalidate("staging:main:categories");
  assert.deepEqual(await loadResolvedValue(cache, "staging:main:categories", 1, async () => ["refreshed"]), ["refreshed"]);
  await new Promise((resolvePromise) => setTimeout(resolvePromise, 2));
  assert.deepEqual(await loadResolvedValue(cache, "staging:main:categories", 50, async () => ["expired"]), ["expired"]);

  const mappingCache = new ResolvedTtlCache<string, string>(2);
  let mappingLoads = 0;
  await Promise.all(Array.from({ length: 3 }, () => loadResolvedValue(mappingCache, "db:source", 50, async () => {
    mappingLoads += 1;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 5));
    return "mapping";
  })));
  assert.equal(mappingLoads, 3, "pending D1 mapping promises must not cross request boundaries");
});

test("shared operations isolate caller aborts, clean failures, and retry safely", async () => {
  const registry = new SharedOperationRegistry<string, string>(1_000);
  let operations = 0;
  const controllers = Array.from({ length: 10 }, () => new AbortController());
  const waiters = controllers.map((controller) => registry.run("main:topics", controller.signal, async (signal) => {
    operations += 1;
    return delayedValue("topics", signal, 30);
  }));
  controllers[0].abort(new Error("caller left"));
  await assert.rejects(waiters[0], /caller left/u);
  assert.deepEqual(await Promise.all(waiters.slice(1)), Array(9).fill("topics"));
  assert.equal(operations, 1);
  assert.equal(registry.size, 0);

  let attempts = 0;
  await assert.rejects(registry.run("main:post:42", new AbortController().signal, async () => {
    attempts += 1;
    throw new Error("temporary Telegram failure");
  }), /temporary/u);
  assert.equal(registry.size, 0, "rejected operations must not remain inflight");
  assert.equal(await registry.run("main:post:42", new AbortController().signal, async () => {
    attempts += 1;
    return "retried";
  }), "retried");
  assert.equal(attempts, 2);

  for (const key of ["main:search-history", "main:media-size:66:0"] as const) {
    const first = new AbortController();
    const second = new AbortController();
    const left = registry.run(key, first.signal, (signal) => delayedValue(key, signal, 20));
    const right = registry.run(key, second.signal, (signal) => delayedValue(key, signal, 20));
    first.abort(new Error("individual request aborted"));
    await assert.rejects(left, /individual/u);
    assert.equal(await right, key);
  }
  assert.equal(registry.size, 0);

  const timed = new SharedOperationRegistry<string, string>(10);
  await assert.rejects(timed.run("slow", new AbortController().signal, async (signal) =>
    delayedValue("late", signal, 500)
  ), /timed out/u);
  assert.equal(timed.size, 0);
});

// Ինչ է անում այս ֆայլը. ստուգում է Worker-ի cache-ը և ընդհանուր հարցումների չեղարկումը (`shared/async-lifecycle`)։
// Աշխատում է `pnpm test`-ով (scripts/check.sh)։
