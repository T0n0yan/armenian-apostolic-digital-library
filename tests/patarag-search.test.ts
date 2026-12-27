import { hideQuestions } from "../app/utils/patarag-questions";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { momentGroups, type PataragBook } from "../app/utils/patarag-book";
import { applyPatches } from "../app/utils/patarag-patches";
import { buildSearchIndex, searchBook, unifyArmenian, wordKey } from "../app/utils/patarag-search";

const saved = applyPatches(JSON.parse(readFileSync("app/data/patarag-saved.json", "utf8")) as PataragBook).book;
const index = buildSearchIndex(saved.rows, saved.landmarks);
const firstText = (query: string) => {
  const hit = searchBook(index, query)[0];
  assert.ok(hit, `«${query}»՝ ոչինչ չգտնվեց`);
  // Գտնված տեքստը (պահի անունը կամ տողը)
  return `${hit.words.map((word) => word.t).join(" ")} ${JSON.stringify(saved.rows[hit.row])}`;
};

test("Պատարագի որոնում. գրաբար = աշխարհաբար ուղղագրություն", () => {
  assert.equal(unifyArmenian("Ողջոյն"), unifyArmenian("ողջույն"));
  assert.equal(unifyArmenian("Աստուած"), unifyArmenian("Աստված"));
  assert.equal(unifyArmenian("Աւետարան"), unifyArmenian("Ավետարան"));
  assert.equal(unifyArmenian("և"), unifyArmenian("եւ"));
  assert.equal(unifyArmenian("Տէ՛ր"), unifyArmenian("տեր"));
});

test("Պատարագի որոնում. լատինատառ և ռուսատառ = հայատառ", () => {
  for (const word of ["voghjuyn", "oxjuyn", "voxjuyn", "Ողջոյն"]) assert.equal(wordKey(word), wordKey("ողջույն"), word);
  assert.equal(wordKey("astvats"), wordKey("Աստուած"));
  assert.equal(wordKey("Аветаран"), wordKey("Աւետարան"));
  assert.equal(wordKey("xaxaxutyun"), wordKey("Խաղաղութիւն"));
  assert.equal(wordKey("khaghaghutyun"), wordKey("Խաղաղութիւն"));
});

test("Պատարագի որոնում. գտնում է ճիշտ տողը", () => {
  assert.match(firstText("voghjuyn"), /Ողջոյն/u);
  assert.match(firstText("hayr mer"), /Հայր մեր|Հա՛յր/u);
  assert.match(firstText("Хайр мер"), /Հայր/u);
  assert.match(firstText("qristos i mej mer"), /Քրիստոս ի մէջ մեր/u);
  assert.match(firstText("Մարմին տերունական"), /Մարմին տէրունական/u);
  assert.match(firstText("havatamq"), /Հաւատամք|Հավատամք/u);
  // Տառասխալ
  assert.match(firstText("hrashtakayin"), /[Հհ]րեշտակ/u);
  assert.deepEqual(searchBook(index, "   "), []);
});

test("Պատարագ. 5 գլխավոր մաս, նկարը՝ պահի սկզբում", () => {
  const groups = momentGroups(saved.rows, saved.landmarks);
  assert.deepEqual(groups.map((group) => group.title.g), ["Պատրաստութիւն", "Ճաշու Ժամ", "Կանոն Սրբոյ Պատարագի", "Սուրբ Հաղորդութիւն", "Արձակման Աւետարան"]);
  const rows = saved.rows.filter((row) => row.only !== "full");
  const after = (caption: string) => rows[rows.findIndex((row) => row.k === "image" && row.caption === caption) + 1];
  assert.match(JSON.stringify(after("Ողջոյն")), /տուք միմեանց/u);
  assert.match(JSON.stringify(after("Սուրբ Հաղորդություն")), /Երկիւղի եւ հաւատով/u);
});

test("Պատարագի որոնում. «ծնկել», «կանգնել», «նստել» գտնում են նշանները", () => {
  for (const [word, sign] of [["ծնկել", "↘"], ["նստել", "↓"], ["cnkel", "↘"]]) {
    const [hit] = searchBook(index, word);
    const row = saved.rows[hit.row];
    assert.ok(row.k === "sign" && row.sign.includes(sign), word);
  }
  assert.ok(searchBook(index, "կանգնել").length > 10);
});

test("Պատարագ. ընթերցողին քահանայի հարցերի համարները չեն երևում", () => {
  const shown = JSON.stringify(hideQuestions(saved.rows));
  assert.doesNotMatch(shown, /⚑ (Հարց|սևագիր|«Րենական)/u);
  assert.match(shown, /միասնաբար երգով փառաբանենք։"/u);
});

// Ինչ է անում այս ֆայլը. ստուգում է Պատարագամատույցի որոնումը, մասերը և որ ներքին նշումները ընթերցողին չեն երևում։
