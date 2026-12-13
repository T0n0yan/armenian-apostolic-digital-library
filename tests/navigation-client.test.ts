import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

import { isRetryableMediaError, mediaPlaybackStateForEvent, mediaSources } from "../app/utils/media-playback";
import { normalizeThemePreference, resolveTheme } from "../shared/theme";
import { isPendingNavigation } from "../shared/navigation-state";
import {
  clearNavigationCache,
  loadNavigationData,
  navigationCachePolicy,
  readNavigationCache,
  setNavigationCacheScope,
  writeNavigationCache,
} from "../app/utils/navigation-cache";

const ROOT = resolve(import.meta.dirname, "..");

test("pending navigation, media failure isolation, and metadata abort remain safe", async () => {
  assert.equal(isPendingNavigation("loading", "/materials/example", "/materials/example"), true);
  assert.equal(isPendingNavigation("idle", undefined, "/materials/example"), false);
  assert.equal(mediaPlaybackStateForEvent("initial", "load-start"), "metadata");
  assert.equal(mediaPlaybackStateForEvent("metadata", "waiting"), "buffering");
  assert.equal(mediaPlaybackStateForEvent("buffering", "seeking"), "seeking");
  assert.equal(mediaPlaybackStateForEvent("seeking", "seeked", { paused: false }), "playing");
  assert.equal(mediaPlaybackStateForEvent("playing", "pause", { seeking: true, hasCurrentData: true }), "playing");
  assert.equal(mediaPlaybackStateForEvent("playing", "pause", { seeking: false, hasCurrentData: true }), "paused");
  assert.equal(mediaPlaybackStateForEvent("paused", "error"), "error");
  assert.equal(mediaPlaybackStateForEvent("error", "retry"), "initial");
  assert.equal(mediaPlaybackStateForEvent("playing", "waiting"), "buffering");
  assert.equal(mediaPlaybackStateForEvent("playing", "stalled"), "buffering");
  assert.equal(mediaPlaybackStateForEvent("seeking", "error", { errorCode: 1 }), "seeking");
  assert.equal(mediaPlaybackStateForEvent("playing", "error", { errorCode: 1 }), "buffering");
  assert.equal(mediaPlaybackStateForEvent("playing", "error", { errorCode: 2 }), "error-network");
  assert.equal(mediaPlaybackStateForEvent("playing", "error", { errorCode: 3 }), "error-decode");
  // A file that never arrived is reported as code 4 by Android's WebView: that is a load failure.
  assert.equal(mediaPlaybackStateForEvent("playing", "error", { errorCode: 4 }), "error-network");
  assert.equal(mediaPlaybackStateForEvent("playing", "error", { errorCode: 4, canPlayType: true }), "error-network");
  assert.equal(mediaPlaybackStateForEvent("playing", "error", { errorCode: 4, canPlayType: false }), "error-unsupported");
  assert.deepEqual(mediaSources("https://media.apostolic.am/a.mp3?v=1", "/media/c/1/0?v=1"), ["https://media.apostolic.am/a.mp3?v=1", "/media/c/1/0?v=1", "/media/c/1/0?v=1&retry=1"]);
  assert.deepEqual(mediaSources("/media/c/1/0", null), ["/media/c/1/0", "/media/c/1/0?retry=1"]);
  assert.deepEqual(mediaSources("/media/c/1/0", null, 2), ["/media/c/1/0?retry=3"]);
  assert.equal(isRetryableMediaError("error-network"), true);
  // A cut-off transfer also fails to decode, so it is worth another try.
  assert.equal(isRetryableMediaError("error-decode"), true);
  assert.equal(isRetryableMediaError("error-unsupported"), false);
  assert.equal(mediaPlaybackStateForEvent("error-network", "retry"), "initial");

  const mediaSource = readFileSync(resolve(ROOT, "app/components/material-media.tsx"), "utf8");
  const resultCardSource = readFileSync(resolve(ROOT, "app/components/material-result-card.tsx"), "utf8");
  const materialRouteSource = readFileSync(resolve(ROOT, "app/routes/material.tsx"), "utf8");
  const richRendererSource = readFileSync(resolve(ROOT, "app/components/telegram-content.tsx"), "utf8");
  assert.match(mediaSource, /onError=\{\(\) => \(sourceIndex < sources.length - 1 \? setSourceIndex\(sourceIndex \+ 1\) : setFailed\(true\)\)\}/u);
  assert.match(mediaSource, /data-media-state=\{state\}/u);
  assert.match(mediaSource, /onWaiting/u);
  assert.match(mediaSource, /onSeeking/u);
  assert.match(mediaSource, /onSeeked/u);
  // Retrying asks for a fresh address, which makes the element load again.
  assert.match(mediaSource, /setAttempt\(\(current\) => current \+ 1\)/u);
  assert.match(mediaSource, /src: sources\[/u);
  assert.doesNotMatch(mediaSource, /key=\{(?:state|retry|retryKey)/u, "playback state must not remount the media element");
  // Only an explicit timestamp click (the "library:seek" handler) may move the playhead.
  // Explicit user actions (timestamp links, the audio scrubber and skip buttons) may move it.
  const mediaSourceOutsideSeek = mediaSource
    .replace(/const onSeek = [\s\S]*?window\.addEventListener\("library:seek", onSeek\);/u, "")
    .replace(/const seekTo = [\s\S]*?\n  \};/u, "")
    .replace(/const resumeAfterSwitch = [\s\S]*?\n  \};/u, "");
  assert.doesNotMatch(mediaSourceOutsideSeek, /currentTime\s*=/u, "rerenders must not reset playback position");
  assert.match(resultCardSource, /onError=\{\(\) => setThumbnailFailed\(true\)\}/u);
  assert.match(resultCardSource, /state=\{material\.searchHit/u);
  assert.match(resultCardSource, /snippetMatchStart/u);
  assert.match(materialRouteSource, /prefers-reduced-motion/u);
  assert.match(materialRouteSource, /scrollIntoView/u);
  assert.match(materialRouteSource, /isBridgeSearchHit/u);
  assert.match(richRendererSource, /data-search-hit/u);
  assert.match(mediaSource, /media\.map\(\(asset, index\)/u);
  assert.match(mediaSource, /մյուս մեդիան շարունակում է աշխատել/u);
  const categorySource = readFileSync(resolve(ROOT, "app/routes/category.tsx"), "utf8");
  const searchSource = readFileSync(resolve(ROOT, "app/routes/search.tsx"), "utf8");
  const infiniteSource = readFileSync(resolve(ROOT, "app/components/infinite-load-controls.tsx"), "utf8");
  const rootSource = readFileSync(resolve(ROOT, "app/root.tsx"), "utf8");
  const bootSource = readFileSync(resolve(ROOT, "app/utils/boot-script.ts"), "utf8");
  assert.match(categorySource, /clientLoader\.hydrate = true/u);
  assert.match(searchSource, /clientLoader\.hydrate = true/u);
  assert.doesNotMatch(categorySource, /sessionStorage|window\.scrollTo/u);
  assert.match(infiniteSource, /observer\.disconnect\(\)/u);
  assert.match(categorySource, /abortRef\.current\?\.abort\(\)/u);
  assert.match(searchSource, /abortRef\.current\?\.abort\(\)/u);
  // Դիրքը՝ պատմության քայլով. մենյուից բացված էջը վերևից է, «հետ»-ը՝ նույն տեղը (use-return-anchor.ts)։
  assert.match(rootSource, /<ScrollRestoration \/>/u);
  assert.doesNotMatch(rootSource, /ScrollRestoration getKey/u);
  assert.equal(normalizeThemePreference(null), "system");
  assert.equal(normalizeThemePreference("unexpected"), "system");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false, "dark"), "dark");
  assert.equal(resolveTheme("light", true, "dark"), "light");
  assert.equal(resolveTheme("dark", false, "light"), "dark");
  assert.match(bootSource, /dataset\.themePreference = preference/u);
  assert.match(rootSource, /if \(!webApp\.initData/u);
  assert.match(rootSource, /onEvent\?\.\("viewportChanged", handleSafeArea\)/u);
  assert.match(rootSource, /onEvent\?\.\("themeChanged", handleTheme\)/u);
  assert.doesNotMatch(rootSource, /onEvent\?\.\("viewportChanged", handleTheme\)/u);
});

test("bounded navigation cache preserves loaded pages and isolates topic, query, and viewer scope", async () => {
  clearNavigationCache();
  setNavigationCacheScope("guest");
  const topicUrl = "https://app.fixture/categories/topic-a";
  const cachedTopic = {
    navigationCacheScope: "guest",
    materials: Array.from({ length: 24 }, (_, index) => ({ id: `material-${index}` })),
    nextCursor: "opaque-third-page",
  };
  writeNavigationCache("topic-feed", topicUrl, "guest", cachedTopic);
  let serverCalls = 0;
  const restoredTopic = await loadNavigationData("topic-feed", topicUrl, async () => {
    serverCalls += 1;
    return { navigationCacheScope: "guest", materials: [], nextCursor: null };
  });
  assert.equal(serverCalls, 0, "an unchanged topic must not repeat its initial server/Bridge request on Back");
  assert.equal(restoredTopic.materials.length, 24);
  assert.equal(restoredTopic.nextCursor, "opaque-third-page");
  assert.equal(readNavigationCache("topic-feed", "https://app.fixture/categories/topic-b"), null);

  const searchUrl = "https://app.fixture/search?q=%D5%BD%D5%A1%D5%B2%D5%B4&category=topic-a";
  writeNavigationCache("search-results", searchUrl, "guest", {
    navigationCacheScope: "guest",
    materials: [{ id: "search-result" }],
    filters: { query: "սաղմ", categoryId: "topic-a" },
  });
  assert.equal((readNavigationCache<{ materials: unknown[] }>("search-results", searchUrl)?.materials.length), 1);
  assert.equal(readNavigationCache("search-results", "https://app.fixture/search?q=other&category=topic-a"), null);

  setNavigationCacheScope("telegram:user-a");
  assert.equal(readNavigationCache("search-results", searchUrl), null, "guest results must not cross into a user scope");
  writeNavigationCache("search-results", searchUrl, "telegram:user-a", {
    navigationCacheScope: "telegram:user-a",
    personalMaterials: [{ id: "private-note" }],
  });
  setNavigationCacheScope("telegram:user-b");
  assert.equal(readNavigationCache("search-results", searchUrl), null, "personal-note results must not cross users");

  for (let index = 0; index < navigationCachePolicy.maximumEntries + 3; index += 1) {
    writeNavigationCache("topic-feed", `https://app.fixture/categories/topic-${index}`, "telegram:user-b", {
      navigationCacheScope: "telegram:user-b",
      materials: [],
    });
  }
  assert.equal(readNavigationCache("topic-feed", "https://app.fixture/categories/topic-0"), null);
  clearNavigationCache();
});

// Ինչ է անում այս ֆայլը. ստուգում է բրաուզերի կողմը. նավարկման վիճակը, մեդիայի սխալները, թեման և նավարկման cache-ը։
// Աշխատում է `pnpm test`-ով (scripts/check.sh)։
