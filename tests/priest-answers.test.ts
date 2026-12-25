import assert from "node:assert/strict";
import test from "node:test";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { applyMigrations } from "./worker-setup";

/** Բոլոր migration-ները հերթով՝ իսկական D1-ում, որ ստուգենք կայքի վերջնական տեքստը, ոչ թե առանձին ֆայլը։ */
async function contentTexts() {
  const site = new Miniflare(convertV4MiniflareOptions({
    workers: [{ name: "content", modules: true, script: "export default {}", compatibilityDate: "2026-10-06", d1Databases: { DB: "content-db" } }],
  } as unknown as Parameters<typeof convertV4MiniflareOptions>[0]));
  try {
    const database = await site.getD1Database("DB");
    await applyMigrations(database);
    const read = async (query: string) => (await database.prepare(query).all<{ place: string; text: string }>()).results;
    return [
      ...await read("SELECT slug AS place, summary || body_json AS text FROM guides"),
      ...await read("SELECT 'question ' || id AS place, answer AS text FROM guide_questions"),
    ];
  } finally { await site.dispose(); }
}

test("քահանայի պատասխանը պսակի մասին. երրորդը՝ եպիսկոպոսի թույլտվությամբ, չորրորդը՝ շնություն, ուրիշ տարբերակ կայքում չկա", async () => {
  const texts = await contentTexts();
  for (const { place, text } of texts) assert.doesNotMatch(text, /հինգերորդը չի թույլատրվում|չորրորդ ամուսնությունը թույլատրվում|[Եե]րրորդ պսակն անթույլատրելի/u, place);
  const told = texts.filter(({ text }) => text.includes("Երրորդ պսակը թույլատրվում է միայն ծայրահեղ դեպքում՝ դարձյալ եպիսկոպոսի թույլտվությամբ, իսկ չորրորդ պսակը համարվում է շնություն։"));
  assert.deepEqual(told.map(({ place }) => place.split(" ")[0]).sort(), ["question", "sacraments"]);
});

// Ինչ է անում այս ֆայլը. պահպանում է քահանայի խոսքը պսակի մասին (docs/content/priest-questions-2026-12-15.md, պատասխան 7). եթե որևէ migration այն փոխի, թեստը կարմիր կլինի։
