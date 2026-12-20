import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { churchDocs } from "../app/data/church-docs";
import { findInChurch } from "../app/utils/church-find";
import { buildFindIndex } from "../app/utils/church-find-core";
import { churchQuery } from "../app/utils/church-query";
import { suggestQuery } from "../app/utils/church-suggest";
import { guideFromRow, type GuideRow } from "../app/utils/guides";

// Իրական բովանդակություն՝ նույն fixture-ից, ինչ church-find.test.ts-ում
const content = JSON.parse(readFileSync(new URL("./fixtures/church-content.json", import.meta.url), "utf8")) as { guides: GuideRow[]; questions: Array<{ id: number; question: string; answer: string }> };
const index = buildFindIndex(churchDocs(content.guides.map(guideFromRow), content.questions), []);
const top = (query: string) => findInChurch(index, query).hits.slice(0, 3).map((hit) => hit.doc.title).join(" / ");

test("churchQuery. այլ լեզու, արտահայտություն, օժանդակ բառեր", () => {
  assert.equal(churchQuery("candle"), "Մոմ");
  assert.equal(churchQuery("как поставить свечу"), "Մոմ");
  assert.equal(churchQuery("what to wear in church"), "Հագուստ Եկեղեցի");
  assert.equal(churchQuery("holy water"), "Ջրօրհնեք");
  assert.equal(churchQuery("qavor"), "քավոր");
  assert.equal(churchQuery("mkrtutyun"), "mkrtutyun");
  assert.equal(churchQuery("Ինչ հագնել"), "ինչ հագնել");
});

test("churchQuery. տառասխալ և լատինատառ ռուսերեն", () => {
  assert.equal(churchQuery("weding"), "Պսակ");
  assert.equal(churchQuery("svecha"), "Մոմ");
});

test("որոնում. լատինատառ հոմանիշ և այլ լեզուներ գտնում են նույնը, ինչ հայերենը", () => {
  for (const query of ["qavor", "кавор", "godfather", "крестный"]) assert.match(top(query), /կնքահայր/i, query);
  for (const query of ["candle", "свеча", "how to light a candle"]) assert.match(top(query), /Մոմ/, query);
  for (const query of ["funeral", "похороны"]) assert.match(top(query), /Թաղ/, query);
  for (const query of ["confession", "исповедь"]) assert.match(top(query), /խոստովան/i, query);
});

test("Գուցե նկատի ունեիք. ամենամոտ բառը, միայն եթե արդյունք ունի", () => {
  assert.equal(suggestQuery(index, "պատարք"), "պատարագ");
  assert.equal(suggestQuery(index, "hogehngist"), "հոգեհանգիստ");
  assert.equal(suggestQuery(index, "ասդֆգհ"), null);
  // «պատարք»-ը տառասխալով գտնում է «դատարկ»-ը (1 արդյունք), ուղղվածը՝ ավելին
  assert.equal(suggestQuery(index, "պատարք", 1), "պատարագ");
});

// Ինչ է անում այս ֆայլը. ստուգում է Կարգերի որոնման հարցման թարգմանությունը (app/utils/church-query.ts) և «Գուցե նկատի ունեիք»-ը (church-suggest.ts)։
