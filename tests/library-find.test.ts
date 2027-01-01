import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { buildLibrary, searchLibrary, type SearchTexts } from "../app/utils/library-search";
import { loadSearchIndex, type SearchIndex } from "../app/utils/local-search";
import { searchCorrection } from "../app/utils/search-help";
import { placeMatches } from "../app/utils/places";
import { buildSearchVocabulary } from "../shared/search-correction";

const content = JSON.parse(readFileSync(new URL("./fixtures/library-content.json", import.meta.url), "utf8")) as { index: SearchIndex; texts: SearchTexts["texts"] };
const original = globalThis.fetch;
globalThis.fetch = async () => Response.json(content.index);
const loaded = await loadSearchIndex("1");
globalThis.fetch = original;
assert.ok(loaded);
const library = buildLibrary(loaded, content.texts, "2027-01-01");
const titles = (query: string, filter = {}) => searchLibrary(library, query, filter).map((item) => item.title.replace(/\u200B/gu, ""));

// Ինչ է գրում մարդը → ինչով պետք է սկսվի առաջին արդյունքի վերնագիրը
const FIRST: Array<[string, RegExp]> = [
  ["հայր մեր", /^Տերունական աղոթք$/u],
  ["hayr mer", /^Տերունական աղոթք$/u],
  ["отче наш", /^Տերունական աղոթք$/u],
  ["հայր մեր աղոթքը", /^Տերունական աղոթք$/u],
  ["տերունական աղոթք", /^Տերունական աղոթք$/u],
  ["հայր մեր որ երկնքում ես", /^ՏԵՐՈՒՆԱԿԱՆ ԱՂՈԹՔ/u],
  ["հայր մեր որ յերկինս", /^Տերունական աղոթք$/u],
  ["սաղմոս 50", /^ԱՊԱՇԽԱՐՈՒԹԵԱՆ/u],
  ["saxmos 50", /^ԱՊԱՇԽԱՐՈՒԹԵԱՆ/u],
  ["псалом 50", /^ԱՊԱՇԽԱՐՈՒԹԵԱՆ/u],
  ["տերն իմ հովիվն է", /^ՏԷՐՆ ԻՄ ՀՈՎԻՒՆ/u],
  ["տերը իմ հովիվն է", /^ՏԷՐՆ ԻՄ ՀՈՎԻՒՆ/u],
  ["երեկոյան աղոթք", /^ԵՐԵԿՈՅԱՆ ԱՂՈԹՔ/u],
  ["ինչ աղոթք կարդալ քնելուց առաջ", /^ԵՐԵԿՈՅԱՆ ԱՂՈԹՔ/u],
  ["աղոթք մահացածի համար", /^Ննջեցյալների/u],
  ["aghotq mahacaci hamar", /^Ննջեցյալների/u],
  ["աղոթք երեխայի համար", /^ՄԱՆՈՒԿՆԵՐԻ/u],
  ["աղոթք հիվանդի համար", /ՀԻՒԱՆԴԻ/u],
  ["աղոթք ճանապարհորդության", /^ՃԱՆԱՊԱՐՀ/u],
  ["ներում", /ՆԵՐՄԱՆ/u],
  ["ինչպես ներել", /ՆԵՐՄԱՆ/u],
  ["անառակ որդի", /^ԱՆԱՌԱԿ ՈՐԴՈՒ/u],
  ["անառակ որդու առակը", /^ԱՆԱՌԱԿ ՈՐԴՈՒ/u],
  ["սերմնացան", /^ՍԵՐՄՆԱՑԱՆԻ/u],
  ["լեռան քարոզ", /^Լեռան քարոզ/u],
  ["մկրտություն", /^ՄԿՐՏՈՒԹՅՈՒՆ/u],
  ["աղոտք", /աղոթք/iu],
  ["այսօրվա ընթերցում", /^1 ՀՈՒՆՎԱՐԻ, 2027/u],
  ["մատթեոս 5", /^10 ԴԵԿՏԵՄԲԵՐԻ/u],
];

for (const [query, expected] of FIRST) {
  test(`«${query}»-ը առաջինը բերում է ճիշտ նյութը`, () => {
    assert.match(titles(query)[0] ?? "(ոչինչ)", expected, titles(query).slice(0, 4).join(" | "));
  });
}

test("պատահական նմանությունները արդյունք չեն", () => {
  assert.ok(!titles("պահք").some((title) => /ՊԱՀԻՆ/u.test(title)), "«պահք»-ը «պահին» չէ");
  assert.deepEqual(titles("սաղմոս 90"), [], "չունեցած սաղմոսի տեղը ուրիշ սաղմոսներ չեն գալիս");
  assert.deepEqual(titles("սուրբ սարգիս"), []);
});

test("բաժինը և ամսաթիվը զտում են, «սաղմոս»-ը՝ համարների հերթով", () => {
  const psalms = Object.entries(content.index.categories).find(([, [name]]) => name === "Սաղմոսներ")![0];
  assert.ok(searchLibrary(library, "աղոթք", { categoryId: psalms }).every((item) => item.categoryName === "Սաղմոսներ"));
  assert.ok(searchLibrary(library, "պահք", { from: "2026-12-01" }).every((item) => (item.publishedAt ?? "") >= "2026-12-01"));
  const numbers = searchLibrary(library, "սաղմոսներ").map((item) => item.numberValue).filter((value) => value !== null);
  assert.ok(numbers.length > 5);
  assert.deepEqual(numbers, [...numbers].sort((left, right) => left - right));
});

test("արդյունքը ցույց է տալիս գտնված տեղը տեքստում", () => {
  const hit = searchLibrary(library, "հայր մեր որ երկնքում ես")[0].searchHit!;
  assert.equal(hit.snippet.slice(hit.snippetMatchStart, hit.snippetMatchStart + hit.snippetMatchLength), "Հայր մեր, որ երկնքում ես");
});

test("անվստահ նմանությունը երբեք չի փոխում մարդու գրածը", () => {
  const vocabulary = buildSearchVocabulary(["ՓՈՐՁՈՒԹՅՈՒՆ", "Սաղմոս"]);
  const go = (query: string) => searchCorrection(new URL(`https://x.am/search?q=${encodeURIComponent(query)}`), [], vocabulary).redirectTo;
  assert.equal(go("մկրտություն"), null);
  assert.equal(go("սաղմոսի 50"), null);
  assert.match(decodeURIComponent(go("saxmos") ?? ""), /q=սաղմոս/u);
});

test("սրբավայրը գտնվում է նաև բառի այլ ձևով", () => {
  assert.ok(placeMatches({ name: "Էջմիածնի Մայր տաճար", region: "Արմավիրի մարզ, Վաղարշապատ" }, "էջմիածին"));
  assert.ok(placeMatches({ name: "Սուրբ Ստեփանոս եկեղեցի", region: "Կոտայքի մարզ, Աբովյան" }, "եկեղեցի Աբովյանում"));
  assert.ok(!placeMatches({ name: "Գեղարդի վանք", region: "Կոտայքի մարզ, Գեղարդ" }, "էջմիածին"));
});

// Ինչ է անում այս ֆայլը. ստուգում է գրադարանի որոնումը մարդկանց իրական հարցումներով, կայքի իրական տեքստերի վրա
// (tests/fixtures/library-content.json)։ Նոր վատ արդյունք գտնելիս ավելացնել FIRST ցուցակում։
