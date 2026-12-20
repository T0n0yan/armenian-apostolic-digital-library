import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { churchDocs } from "../app/data/church-docs";
import { churchFeasts } from "../app/data/church-index.server";
import { findInChurch } from "../app/utils/church-find";
import { buildFindIndex } from "../app/utils/church-find-core";
import { coarseArmenian, coarseLatin, foldWord, fromKeyboard, normalizeText, stem } from "../app/utils/church-fold";
import { guideFromRow, type GuideRow } from "../app/utils/guides";

// Իրական բովանդակություն՝ տեղական բազայից (ուղեցույցներ և ՀՏՀ, առանց «more» տեքստերի)
const content = JSON.parse(readFileSync(new URL("./fixtures/church-content.json", import.meta.url), "utf8")) as { guides: GuideRow[]; questions: Array<{ id: number; question: string; answer: string }> };
const TODAY = "2026-12-03";
const index = buildFindIndex(
  churchDocs(content.guides.map(guideFromRow), content.questions),
  churchFeasts(2026).filter((feast) => feast.day >= TODAY),
);

test("normalize. կետադրություն, մեծատառ, բացատներ", () => {
  assert.equal(normalizeText("  Ի՞նչ   ՀԱԳՆԵԼ, եկեղեցի։ «Մոմ» — ու՞ր  "), "ինչ հագնել եկեղեցի մոմ ուր");
});

test("fold. դասական ուղղագրություն և և/եւ", () => {
  assert.equal(foldWord("Աստուած"), foldWord("Աստված"));
  assert.equal(foldWord("հաւատ"), foldWord("հավատ"));
  assert.equal(foldWord("թիւն"), foldWord("թյուն"));
  assert.equal(foldWord("Տէր"), foldWord("Տեր"));
  assert.equal(foldWord("և"), foldWord("եւ"));
  assert.equal(foldWord("Յիսուս"), foldWord("Հիսուս"));
});

test("translit. մի քանի գրելաձև՝ նույն կմախքին", () => {
  const target = coarseArmenian(foldWord("քառասունք"));
  for (const word of ["qarasunq", "karasunk", "qarrasunq", "kharasunk"]) assert.equal(coarseLatin(word).replace("x", "k"), target, word);
  assert.equal(coarseLatin("mahacel"), coarseArmenian(foldWord("մահացել")));
  assert.equal(coarseLatin("cnund"), coarseArmenian(foldWord("ծնունդ")));
  assert.equal(coarseLatin("mkrtutyun"), coarseArmenian(foldWord("մկրտություն")));
  assert.equal(coarseLatin("pahq"), coarseArmenian(foldWord("պահք")));
  assert.equal(coarseLatin("chorekshabti"), coarseArmenian(foldWord("չորեքշաբթի")));
});

test("keyboard. անգլերեն դասավորությամբ գրված հայերեն", () => {
  assert.equal(foldWord(fromKeyboard("mwm")), "մոմ");
  assert.equal(foldWord(fromKeyboard("pahq")), "պահք");
});

test("stem. վերջավորություններ, արմատը՝ առնվազն 3 տառ", () => {
  assert.equal(stem(foldWord("մոմից")), "մոմ");
  assert.equal(stem(foldWord("քառասունքը")), "քառասունք");
  assert.equal(stem(foldWord("պահքի")), "պահք");
  assert.equal(stem(foldWord("եկեղեցիներից")), "եկեղեցի");
  assert.equal(stem(foldWord("մոմ")), "մոմ");
  assert.equal(stem(foldWord("ծնվել")), "ծնվ");
});

/** Առաջին արդյունքի վերնագիրը (intent քարտը՝ առաջինը)։ */
function first(query: string) {
  const result = findInChurch(index, query);
  if (result.intent?.type === "feast") return `feast:${result.intent.feast.title}`;
  if (result.intent?.type === "situation") return result.intent.hit.doc.title;
  return result.hits[0]?.doc.title ?? "";
}

// Պարտադիր հարցումներ (տիրոջ ցանկից) + իրատեսական լրացուցիչներ
const CASES: Array<[string, string]> = [
  ["ինչ հագնել", "Արտաքին տեսք"],
  ["գլխաշոր", "Արտաքին տեսք"],
  ["քառասունք", "Քառասունք"],
  ["քառասունքը", "Քառասունք"],
  ["qarasunq", "Քառասունք"],
  ["karasunk", "Քառասունք"],
  ["մոմից", "Մոմավառություն"],
  ["mom", "Մոմավառություն"],
  ["pahq", "Ինչ է պահքը"],
  ["պահքի", "Ինչ է պահքը"],
  ["Ծնունդ", "feast:Սուրբ Ծնունդ և Աստվածահայտնություն"],
  ["surb cnund", "feast:Սուրբ Ծնունդ և Աստվածահայտնություն"],
  ["հայրս մահացավ", "Մարդ է մահացել"],
  ["mard e mahacel", "Մարդ է մահացել"],
  ["կնքահայր", "Ո՞վ կարող է կնքահայր լինել"],
  ["մկրտւթյուն", "Մկրտություն"],
  // Լրացուցիչ
  ["Զատիկ", "feast:Սուրբ Զատիկ (Հարություն)"],
  ["Վարդավառ", "feast:Պայծառակերպություն (Վարդավառ)"],
  ["vardavar", "feast:Պայծառակերպություն (Վարդավառ)"],
  ["ինչ հագնեմ եկեղեցի", "Արտաքին տեսք"],
  ["կարելի՞ է շալվարով", "Արտաքին տեսք"],
  ["մոմ որտեղ դնեմ", "Մոմավառություն"],
  ["քավոր", "Ո՞վ կարող է կնքահայր լինել"],
  ["ուզում ենք ամուսնանալ", "Ուզում ենք ամուսնանալ"],
  ["psakvel", "Ուզում ենք ամուսնանալ"],
  ["երեխա է ծնվել", "Երեխա է ծնվել"],
  ["մայրս մահացավ", "Մարդ է մահացել"],
  ["ինչպես խոստովանվել", "Ուզում եմ խոստովանվել և հաղորդվել"],
  ["տնօրհնեք", "Ուզում ենք տնօրհնեք"],
  ["tnorhneq", "Ուզում ենք տնօրհնեք"],
  ["մատաղ", "Մատաղ"],
  ["matagh", "Մատաղ"],
  ["մեծ պահք", "Մեծ պահք"],
  ["յոթնօրեք", "Յոթնօրեք"],
  ["հոգեհանգիստ", "Հոգեհանգիստ"],
  ["Հավատամք", "Հավատո հանգանակ («Հավատամք»)"],
  ["burvar", "Բուրվառ և խնկաման"],
  ["ինչպես դիմել քահանային", "Հոգևորականի հետ"],
  ["ջրօրհնեք", "Ջրօրհնեք"],
  ["առաջին անգամ եմ գնում եկեղեցի", "Առաջին անգամ եմ գնում եկեղեցի"],
  ["կարասունք", "Քառասունք"],
];

for (const [query, expected] of CASES) {
  test(`որոնում. «${query}» → ${expected}`, () => {
    assert.equal(first(query), expected);
  });
}

test("որոնում. «asdfgh»՝ 0 արդյունք", () => {
  const result = findInChurch(index, "asdfgh");
  assert.equal(result.hits.length, 0);
  assert.equal(result.intent, null);
});

test("որոնում. նախորդ հարցման արդյունքը չի մնում (մաքուր ֆունկցիա)", () => {
  assert.ok(findInChurch(index, "մկրտություն").hits.length > 0);
  assert.equal(findInChurch(index, "asdfgh").hits.length, 0);
});

test("որոնում. ընդգծումը աշխատում է արմատով («մոմից» → «մոմ…» վերնագրում կամ հատվածում)", () => {
  const { hits } = findInChurch(index, "մոմից");
  const marked = hits.find((hit) => hit.titleMarks.length || hit.snippetMarks.length);
  assert.ok(marked);
  const [start, end] = marked.titleMarks[0] ?? marked.snippetMarks[0];
  const text = marked.titleMarks.length ? marked.doc.title : marked.snippet;
  assert.match(text.slice(start, end).toLowerCase(), /^մոմ/);
});

test("որոնում. քանակը իրական թիվն է (ոչ թե կտրված 20)", () => {
  assert.ok(findInChurch(index, "եկեղեցի").hits.length > 20);
});

test("որոնում. արագություն < 50 մվ", () => {
  const started = performance.now();
  for (const query of ["ինչ հագնել", "qarasunq", "մկրտւթյուն", "հայրս մահացավ", "asdfgh"]) findInChurch(index, query);
  assert.ok((performance.now() - started) / 5 < 50);
});

// Ինչ է անում այս ֆայլը. ստուգում է «Կարգեր և վարքեր»-ի որոնումը (հոմանիշներ, էջերի անուններ)։
