import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { applyMigrations } from "./worker-setup";

/** Բոլոր migration-ները հերթով՝ իսկական D1-ում, որ ստուգենք կայքի վերջնական տեքստը, ոչ թե առանձին ֆայլը։ */
async function contentTexts(ownerEdit = "") {
  const site = new Miniflare(convertV4MiniflareOptions({
    workers: [{ name: "content", modules: true, script: "export default {}", compatibilityDate: "2026-10-06", d1Databases: { DB: "content-db" } }],
  } as unknown as Parameters<typeof convertV4MiniflareOptions>[0]));
  try {
    const database = await site.getD1Database("DB");
    await applyMigrations(database);
    // Տիրոջ՝ ադմինից գրած տեքստը կա միայն staging-ի բազայում. դնում ենք և նորից աշխատեցնում ուղղող migration-ը
    if (ownerEdit) {
      await database.prepare("INSERT INTO content_edits (key, value) VALUES ('test', ?)").bind(ownerEdit).run();
      const fix = await readFile("migrations/0135_priest_unbaptized_chrism.sql", "utf8");
      for (const line of fix.split("\n").filter((row) => row.startsWith("UPDATE"))) await database.prepare(line).run();
    }
    const read = async (query: string) => (await database.prepare(query).all<{ place: string; text: string }>()).results;
    return [
      ...await read("SELECT slug AS place, summary || body_json AS text FROM guides"),
      ...await read("SELECT 'question ' || id AS place, question || ' ' || answer AS text FROM guide_questions"),
      ...await read("SELECT 'edit ' || key AS place, value AS text FROM content_edits"),
    ];
  } finally { await site.dispose(); }
}

test("քահանայի պատասխանը պսակի մասին. երրորդը՝ եպիսկոպոսի թույլտվությամբ, չորրորդը՝ շնություն, ուրիշ տարբերակ կայքում չկա", async () => {
  const texts = await contentTexts();
  for (const { place, text } of texts) assert.doesNotMatch(text, /հինգերորդը չի թույլատրվում|չորրորդ ամուսնությունը թույլատրվում|[Եե]րրորդ պսակն անթույլատրելի/u, place);
  const told = texts.filter(({ text }) => text.includes("Երրորդ պսակը թույլատրվում է միայն ծայրահեղ դեպքում՝ դարձյալ եպիսկոպոսի թույլտվությամբ, իսկ չորրորդ պսակը համարվում է շնություն։"));
  assert.deepEqual(told.map(({ place }) => place.split(" ")[0]).sort(), ["question", "sacraments"]);
});

test("ամուսնության հարցի վերնագիրը", async () => {
  const texts = await contentTexts();
  for (const { place, text } of texts) assert.doesNotMatch(text, /անգամ կարելի է պսակվել/u, place);
  assert.ok(texts.some(({ place, text }) => place.startsWith("question") && text.startsWith("Քանի՞ անգամ կարելի է ամուսնանալ")));
});

test("քահանայի պատասխանը չմկրտված ննջեցյալի և Մյուռոնի մասին", async () => {
  const texts = await contentTexts("Կախված է դեպքից (օրինակ՝ չմկրտված մանկան մահ), դիմեք ծխի քահանային։ Հարազատները կարող են նաև անձամբ աղոթել նրա հոգու համար և նրա անունով ողորմություն գործել՝ ապավինելով Աստծո անսահման գթությանը։");
  for (const { place, text } of texts) assert.doesNotMatch(text, /չմկրտված մանկան մահ\)|նաև անձամբ աղոթել նրա հոգու|40 ընտիր ծաղիկների|40 ծաղիկ և/u, place);
  assert.equal(texts.find(({ place }) => place === "edit test")?.text, "Կախված է դեպքից (օրինակ՝ չմկրտված մանկան մահ կամ ինքնասպանության դեպք), դիմեք ծխի քահանային։");
  const chrism = "Սուրբ Մյուռոնն ունի երկու էական բաղադրիչ՝ ձիթենու յուղ և բալասան։ Դրանց խառնվում է քառասունից ավելի";
  assert.ok(texts.find(({ place }) => place === "sacraments")?.text.includes(chrism));
  assert.ok(texts.find(({ place }) => place === "symbols")?.text.includes(chrism));
});

test("քահանային տրվող հարցերի տեքստերը թաքցված են մինչև պատասխանը (0149, 0150)", async () => {
  const hidden = /որոշ պայմաններով կարող է կրկնվել|չի խրախուսում Պսակի|Կնքահայր չեն կարող լինել|անջնջելի կնիք|փոքր աստիճաններն են|դիակիզումը թույլ չի|158 պահոց|խոնարհությամբ և դեմքով|Թաղման օրից հաշված/u;
  for (const { place, text } of await contentTexts()) assert.doesNotMatch(text.replaceAll("\\n", "\n").replace(/^\/\/ .*$/gmu, ""), hidden, place);
});

// Ինչ է անում այս ֆայլը. պահպանում է քահանայի խոսքը պսակի, չմկրտված ննջեցյալի և Մյուռոնի մասին (docs/content/priest-questions-2026-12-15.md). եթե որևէ migration այն փոխի, թեստը կարմիր կլինի։
