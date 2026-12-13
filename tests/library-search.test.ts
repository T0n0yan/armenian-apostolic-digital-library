import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import { MOCK_TOPIC_ID } from "./cloud-library-seed";
import { startLibraryWorker, type LibraryWorker } from "./library-worker";
import { MOCK_CHAT_ID } from "../services/telegram-bridge/src/mock-adapter";
import { normalizeTelegramSearchText, searchAliases } from "../shared/telegram-search";

let site: LibraryWorker;
before(async () => { site = await startLibraryWorker(); });
after(() => site?.stop());

/** Որոնման էջը (`/search`)՝ հարցով և ըստ ցանկության բաժնով։ */
const search = (query: string, category?: string) => {
  const params = new URLSearchParams({ ...(query ? { q: query } : {}), ...(category ? { category } : {}) }).toString();
  return site.page(params ? `/search?${params}` : "/search");
};
const foundIds = (html: string) => [...html.matchAll(/data-material-id="([^"]+)"/gu)].map((match) => match[1]);

test("որոնում. բառ, բառի սկիզբ և դատարկ էջ", async () => {
  assert.match((await search("խաղաղություն", MOCK_TOPIC_ID)).html, /Առավոտյան աղոթք/u);
  const prefix = await search("Սաղմ");
  assert.equal(prefix.status, 200);
  assert.match(prefix.html, /Սաղմոս 12/u);
  assert.match(prefix.html, /Հարցում/u);
  const landing = await search("");
  assert.equal(landing.status, 200);
  assert.match(landing.html, /Գրիր այն, ինչ փնտրում ես/u);
  const filtered = await search("", MOCK_TOPIC_ID);
  assert.equal(filtered.status, 200);
  assert.match(filtered.html, /Առավոտյան աղոթք/u);
  assert.match(filtered.html, /Բեռնել ավելին/u);
});

test("որոնում բաժնի ներսում. արդյունք չկա → առաջարկ բոլոր բաժիններում", async () => {
  const none = await search("օրինակ", MOCK_TOPIC_ID);
  assert.equal(none.status, 200);
  assert.deepEqual(foundIds(none.html), []);
  assert.match(none.html, /Այս բաժնում արդյունք չկա/u);
  assert.match(none.html, /Փորձել բոլոր բաժիններում/u);
  const { html } = await search("խաղաղություն", MOCK_TOPIC_ID);
  assert.deepEqual(foundIds(html).sort(), ["material_tg_n100900_101", "material_tg_n100900_104"]);
  // Գտնված տողը ցույց է տրվում առանց «Նյութի տեքստից» նշման, բառը՝ <mark>-ով, հղումը՝ առանց ?q=։
  assert.doesNotMatch(html, /Նյութի տեքստից/u);
  assert.match(html, /<mark[^>]*>խաղաղություն<\/mark>/iu);
  assert.doesNotMatch(html, /href="\/materials\/[^"?]+\?q=/u);
});

test("մեծ որոնում. 120 նյութից գտնում է ճիշտը՝ առանց D1-ի սահմանը անցնելու", async () => {
  const { database } = site;
  const rows = Array.from({ length: 120 }, (_, index) => {
    const messageId = 10_000 + index;
    const marker = index === 119 ? "եզակի մեծ որոնման նշիչ" : `լրացուցիչ նյութ ${index}`;
    const normalized = normalizeTelegramSearchText(marker);
    const aliases = searchAliases(marker).join(" ");
    return [database.prepare(
      `INSERT INTO library_materials
       (chat_id,message_id,material_id,topic_key,topic_id,constituent_message_ids_json,content_type,title,
        telegram_url,content_text,caption_text,formatted_text_json,formatted_caption_json,tags_json,
        content_hash,source_revision,sync_state,synced_at)
       VALUES (?,?,?,?,?,'[]','text',?,?,?,'','{"text":"","entities":[]}','{"text":"","entities":[]}','[]',?,?,'ready',?)`,
    ).bind(MOCK_CHAT_ID, messageId, `bulk-material-${messageId}`, MOCK_TOPIC_ID, 700, marker,
      `https://t.me/c/fixture/${messageId}`, marker, "b".repeat(64), String(messageId), new Date().toISOString()),
    database.prepare(
      `INSERT INTO library_search_documents
       (chat_id,message_id,field_id,ordinal,field_kind,original_text,normalized_text,aliases_text,is_primary)
       VALUES (?,?,'title-0',0,'title',?,?,?,1)`,
    ).bind(MOCK_CHAT_ID, messageId, marker, normalized, aliases),
    database.prepare(
      "INSERT INTO library_search_fts(chat_id,message_id,field_id,normalized_text,aliases_text) VALUES (?,?,'title-0',?,?)",
    ).bind(MOCK_CHAT_ID, messageId, normalized, aliases)];
  }).flat();
  await database.batch(rows);
  const response = await site.fetch(`/api/search-page?q=${encodeURIComponent("եզակի մեծ որոնման նշիչ")}`);
  assert.equal(response.status, 200, "որոնումը չպիտի անցնի D1-ի արտահայտության խորության սահմանը");
  const data = await response.json() as { materials: Array<{ id: string }> };
  assert.ok(data.materials.some((material) => material.id === "bulk-material-10119"));
});

test("որոնման վիճակագրություն. միայն hash և թվեր, առանց տեքստի և մարդու", async () => {
  const columns = (await site.database.prepare("PRAGMA table_info(search_query_aggregates)").all<{ name: string }>()).results.map((column: { name: string }) => column.name);
  assert.ok(columns.includes("query_hash"));
  assert.ok(!columns.some((name: string) => /query_text|user_id|ip_address/u.test(name)));
  const rows = (await site.database.prepare(
    "SELECT query_hash, query_count, zero_result_count FROM search_query_aggregates LIMIT 100",
  ).all<{ query_hash: string; query_count: number; zero_result_count: number }>()).results;
  assert.ok(rows.length > 0);
  assert.ok(rows.every((row: { query_hash: string; query_count: number; zero_result_count: number }) => /^[a-f0-9]{64}$/u.test(row.query_hash) && row.query_count > 0 && row.zero_result_count >= 0));
});

// Ինչ է անում այս ֆայլը. Miniflare-ով ստուգում է կայքի որոնումը D1-ից. բառ, բառի սկիզբ, բաժնի ֆիլտր,
// մեծ արդյունքներ և անանուն վիճակագրություն։ Worker-ը՝ tests/library-worker.ts։ Աշխատում է `pnpm test`-ով։
