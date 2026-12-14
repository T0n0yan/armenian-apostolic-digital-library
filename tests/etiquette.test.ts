import assert from "node:assert/strict";
import test from "node:test";

import { ETIQUETTE_TOPICS, POPULAR_QUESTIONS, etiquetteTopic } from "../app/data/etiquette";

test("բաժինների և կանոնների հասցեները եզակի են", () => {
  const slugs = ETIQUETTE_TOPICS.map((topic) => topic.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const topic of ETIQUETTE_TOPICS) {
    const ids = topic.rules.map((rule) => rule.id);
    assert.equal(new Set(ids).size, ids.length, topic.slug);
  }
});

test("հաճախ տրվող հարցերը տանում են գոյություն ունեցող կանոնի", () => {
  for (const [, slug, id] of POPULAR_QUESTIONS) {
    const topic = etiquetteTopic(slug);
    assert.notEqual(topic?.status, "soon", slug);
    assert.ok(topic?.rules.some((rule) => rule.id === id), `${slug}#${id}`);
  }
});

test("ամեն բաժին ունի աղբյուր", () => {
  for (const topic of ETIQUETTE_TOPICS) if (topic.status !== "soon") assert.ok(topic.sources?.length, topic.slug);
});

test("հղման հասցեն ընդունվում է միայն http(s)", async () => {
  const { cleanLinkUrl } = await import("../app/data/etiquette-links.server");
  assert.equal(cleanLinkUrl(" https://apostolic.am/x "), "https://apostolic.am/x");
  assert.equal(cleanLinkUrl("javascript:alert(1)"), null);
  assert.equal(cleanLinkUrl("ոչ հասցե"), null);
});

test("յոթ խորհուրդները գրված են", async () => {
  const { readFileSync } = await import("node:fs");
  const seeds = JSON.parse(readFileSync(new URL("../scripts/guides-seed/existing.json", import.meta.url), "utf8")) as Array<{ slug: string; blocks: unknown[] }>;
  assert.equal(seeds.find((seed) => seed.slug === "sacraments")?.blocks.length, 7);
});
