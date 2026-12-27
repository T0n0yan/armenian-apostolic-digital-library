import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { buildGlossaryIndex, lookupWord, type GlossaryTerm } from "../app/utils/glossary";
import { VESSEL_GROUPS } from "../app/vessels3d/items";
import { withVessels } from "../app/vessels3d/words";

const censer: GlossaryTerm = { id: 30, word: "բուրվառ", forms: [], meaning: "Բազայի բացատրությունը։", note: "", verified: false, kind: "word" };
const terms = withVessels([censer], { "vessel:skih2": { text: "Տիրոջ նոր տեքստը։ Երկրորդը։" } });
const index = buildGlossaryIndex(terms);
const find = (word: string) => terms.find((term) => term.id === lookupWord(index, word));

test("Սպասքի անունը գտնվում է իր վերջավորություններով, նկարով և հղումով", () => {
  assert.equal(find("սկիհի")?.picture?.to, "/church/symbols?item=skih2");
  assert.equal(find("քշոցները")?.word, "Քշոց");
  assert.equal(find("մյուռոնաթափ")?.word, "Մյուռոնաթափ աղավնի");
  for (const term of terms) if (term.picture) assert.ok(existsSync(`public${term.picture.src.split("?")[0]}`), term.word);
});

test("Սրբերի նշխարները և երկիմաստ բառերը սպասք չեն", () => {
  assert.equal(find("նշխարը")?.word, "Նշխար");
  for (const word of ["նշխարների", "նշխարաց", "նշխարք", "տապանակ", "գեղարդ", "խաչը", "աղավնի", "ճաճանչ"]) assert.equal(find(word), undefined, word);
});

test("Բացատրությունը հաստատված նկարագրության առաջին նախադասությունն է, բազայինը մնում է իրենը", () => {
  assert.equal(find("սկիհ")?.meaning, "Տիրոջ նոր տեքստը։");
  const fan = VESSEL_GROUPS.find((item) => item.key === "kshots");
  assert.ok(fan?.text.startsWith(find("քշոց")?.meaning ?? "—"));
  assert.equal(find("բուրվառ")?.meaning, "Բազայի բացատրությունը։");
  assert.equal(find("բուրվառ")?.picture?.to, "/church/symbols?item=burvar");
});

// Ինչ է անում այս ֆայլը. ստուգում է սպասքի բառերը բառարանում (app/vessels3d/words.ts)։
