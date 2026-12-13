import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { INDEXNOW_KEY, pickSitemapUrls, sinceDate } from "../scripts/indexnow";

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://apostolic.am/</loc><priority>1.0</priority></url>
<url><loc>https://apostolic.am/pray/69</loc><lastmod>2026-06-28</lastmod></url>
<url><loc>https://apostolic.am/daily/2026-12-12</loc><lastmod>2026-12-12T08:00:00Z</lastmod></url>
<url><loc>https://apostolic.am/search?q=a&amp;b=c</loc><lastmod>2026-12-13</lastmod></url>
<url><loc>https://staging.apostolic.am/pray/1</loc><lastmod>2026-12-13</lastmod></url>
</urlset>`;

test("IndexNow. միայն նոր էջերը՝ ըստ lastmod-ի", () => {
  assert.deepEqual(pickSitemapUrls(SITEMAP, "2026-12-12"), [
    "https://apostolic.am/daily/2026-12-12",
    "https://apostolic.am/search?q=a&b=c",
  ]);
});

test("IndexNow. --all-ը վերցնում է բոլորը, բայց ոչ staging-ը", () => {
  const urls = pickSitemapUrls(SITEMAP, null);
  assert.equal(urls.length, 4);
  assert.ok(urls.every((url) => url.startsWith("https://apostolic.am/")));
});

test("IndexNow. օրերից ամսաթիվ", () => {
  assert.equal(sinceDate(2, new Date("2026-12-13T10:00:00Z")), "2026-12-11");
});

test("IndexNow. բանալու ֆայլը public-ում է և պարունակում է նույն բանալին", () => {
  assert.equal(readFileSync(`public/${INDEXNOW_KEY}.txt`, "utf8").trim(), INDEXNOW_KEY);
});

// Ինչ է անում այս ֆայլը. ստուգում է scripts/indexnow.ts-ը (sitemap-ից էջերի ընտրություն, բանալու ֆայլ)։
