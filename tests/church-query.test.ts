import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { churchDocs } from "../app/data/church-docs";
import { findInChurch } from "../app/utils/church-find";
import { buildFindIndex, quality, term, token } from "../app/utils/church-find-core";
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


test("որոնում. նոր բառեր (2026-12-20). ամուսնալուծություն, ամսական շրջան, սպասք, ժողովրդական անուններ", () => {
  for (const query of ["divorce", "развод", "ամուսնալուծվել"]) assert.match(top(query), /պսակվել/i, query);
  for (const query of ["chalice", "потир"]) assert.equal(churchQuery(query), "Սկիհ", query);
  assert.equal(churchQuery("кадило"), "Բուրվառ");
  assert.equal(churchQuery("месячные"), "Ամսական");
  assert.equal(churchQuery("сретение"), "Տյառնընդառաջ");
});

test("որոնում. ադմինից խմբագրված տեքստը ինդեքսում է նույնը, ինչ էջում", () => {
  const edited = churchDocs([], [], { edits: { "situation:birth": { title: "Փորձնական նոր վերնագիր" } } });
  assert.ok(edited.some((doc) => doc.title === "Փորձնական նոր վերնագիր"));
});

test("որոնում. «Ճշտել» և «⚑» գտնում են ստուգելիք տեղերը", () => {
  const docs = churchDocs([], [{ id: 5, question: "Ո՞վ կարող է կնքահայր լինել", answer: "Տղամարդ", status: "review" }]);
  for (const query of ["Ճշտել", "⚑"]) assert.equal(findInChurch(buildFindIndex(docs, []), query).hits[0]?.doc.href, "/church/questions#q-5");
});

test("որոնում. միայն ընդհանուր բառեր («Ի՞նչ անել») և բառերը իրար կողքի («Հայր մեր»)", () => {
  assert.ok(findInChurch(index, "Ի՞նչ անել").hits.length > 0);
  const docs = [
    { href: "/a", section: "", title: "Տեր հայր", kind: "block" as const, summary: "Քահանային դիմում են «Տեր հայր»" },
    { href: "/b", section: "", title: "Կանգնել", kind: "block" as const, body: "Պատարագի ժամանակ «Հայր մեր» աղոթքին կանգնում են" },
  ];
  assert.equal(findInChurch(buildFindIndex(docs, []), "Հայր մեր").hits[0]?.doc.href, "/b");
});

test("որոնում. Սպասքի առարկան՝ իր ?item= հղումով, 3D չունեցողը (սրբապատկեր)՝ ոչ", async () => {
  const docs = churchDocs(content.guides.map(guideFromRow), []);
  const find = (query: string) => findInChurch(buildFindIndex(docs, []), query).hits.map((hit) => hit.doc.href);
  assert.equal(find("Խաչվառ")[0], "/church/symbols?item=khachvar-khachelutyun");
  assert.equal(find("Գրակալ")[0], "/church/symbols?item=grakal");
  assert.ok(!find("Սրբապատկեր").some((href) => href === "/church/symbols" || href.startsWith("/church/symbols#")));
});

// Ինչ է անում այս ֆայլը. ստուգում է Կարգերի որոնման հարցման թարգմանությունը (app/utils/church-query.ts) և «Գուցե նկատի ունեիք»-ը (church-suggest.ts)։

test("որոնում. սպասքի բլոկների հղումները բացում են գոյություն ունեցող 3D առարկա կամ էջը", async () => {
  const { BLOCK_VESSEL, VESSEL_GROUPS } = await import("../app/vessels3d/items");
  const ids = new Set(VESSEL_GROUPS.flatMap((group) => group.variants.map((variant) => variant.id)));
  for (const id of Object.values(BLOCK_VESSEL)) assert.ok(ids.has(id), id);
});

test("հոմանիշ. «կնքահայր»-ը չի գտնում «կարող» բառը", () => {
  const query = term("կնքահայր");
  const word = (text: string) => quality(token(text, 0, text.length), query);
  assert.equal(word("կարող"), 0);
  assert.ok(word("քավոր") > 0 && word("կնքահոր") > 0 && word("կնքահյար") > 0);
});
