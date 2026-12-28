import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { checkBook } from "../app/utils/patarag-edit";
import { applyPatches } from "../app/utils/patarag-patches";
import { ASHKHARHABAR_PATCHES } from "../app/utils/patarag-patches-ashkharhabar";
import { FULL_PATCHES } from "../app/utils/patarag-patches-full";
import { applyGrqouyk, applyGrqouykOnly, applyGrqouykText, clearGrqouyk } from "../app/utils/patarag-grqouyk";
import { bookletRow, type PataragBook, sameVoice, visibleIn } from "../app/utils/patarag-book";

const book = JSON.parse(readFileSync("app/data/patarag-book.json", "utf8")) as PataragBook;
const text = (row: PataragBook["rows"][number]) => JSON.stringify(row);
const LATER = [...ASHKHARHABAR_PATCHES, ...FULL_PATCHES].map((patch) => patch.id);

test("Գրքույկ. բոլոր քայլերը գտնում են իրենց տողը (մինչ այդ եղած փոփոխություններից հետո)", () => {
  const before = applyPatches({ ...book, patches: ["2026-12-10-grqouyk", "2026-12-10-grqouyk-2", "2026-12-10-grqouyk-text", "2026-12-10-grqouyk-only", "2026-12-10-grqouyk-3", "2026-12-16-varagujr-kangnel", "2026-12-17-srbasacutyun-orhneal"] }).book;
  const rows = structuredClone(before.rows);
  assert.deepEqual(applyGrqouyk(rows).map((step) => step.has), []);
  // «Ամեն» կրկնված տողը տերը ավելացրել է միայն staging-ում (ռեպոյի գրքում չկա)
  assert.deepEqual(applyGrqouykText(rows).map((step) => step.has).filter((has) => has !== '"t":"Ամեն"'), []);
  assert.deepEqual(applyGrqouykOnly(rows), []);
});

test("Գրքույկ. քահանայի աղոթքները՝ ամբողջությամբ, ավելորդը՝ միայն «Ամբողջական»-ում, գրքույկի հավելումները՝ միայն «Գրքույկ»-ում", () => {
  const { rows } = applyPatches(book).book;
  const find = (needle: string) => rows.find((row) => text(row).includes(needle))!;
  const prayer = find("Ի մէջ տաճարիս");
  assert.ok(prayer.k === "say" && !prayer.inc && visibleIn(prayer, "grabar", "short"));
  const bishop = find("Ընտրեալդ յԱստուծոյ");
  assert.ok(!visibleIn(bishop, "grabar", "short") && visibleIn(bishop, "grabar", "full"));
  const republic = find("զՀանրապետութիւն Հայաստան");
  assert.ok(visibleIn(republic, "grabar", "short") && !visibleIn(republic, "grabar", "full") && visibleIn(republic, "ashkharhabar", "short"));
  // Գրքույկում «Խորհուրդ խորին»-ը երեք տնով է, կապույտում՝ երկու
  const khorhurd = rows.filter((row) => row.k === "say" && row.music === "004");
  assert.deepEqual(khorhurd.map((row) => row.only), ["full", "short"]);
  assert.ok(text(khorhurd[1]).includes("Անճառահրաշ") && !text(khorhurd[0]).includes("Անճառահրաշ"));
  // Օրից կախված տեղերը
  const vary = rows.filter((row) => row.k === "vary").map((row) => row.k === "vary" && row.title);
  assert.deepEqual(vary, ["Ժամամուտ", "Ճաշու սաղմոս և շարական", "Ընթերցումներ", "Օրվա Ավետարանը", "Սրբասացություն", "«Յարութեանն» կամ «Տէրութեանն»", "Քարոզ"]);
});

test("Գրքույկ. խմբագրիչի ստուգումը պահում է նոր դաշտերը (only, inc, vary)", () => {
  const patched = applyPatches(book).book;
  assert.deepEqual(checkBook(patched).rows, patched.rows);
  assert.throws(() => checkBook({ ...patched, rows: [{ k: "vary", page: 1, title: 5, a: "" }] }));
  const odd = checkBook({ ...patched, rows: [{ k: "secret", page: 1, only: "other", inc: [1, -2] }] }).rows[0];
  assert.deepEqual(odd, { k: "secret", page: 1 });
});

test("Գրքույկ. տիրոջ ջնջած տողերից հետո որոնումը հեռու չի թռչում, կրկին կիրառելը նույնն է տալիս", () => {
  // Նկարների փոփոխությունը (2026-12-11) և աշխարհաբարի ուղղումները (2026-12-24) գրքույկից հետո են. այստեղ՝ առանց դրանց
  const { rows } = applyPatches({ ...book, patches: ["2026-12-11-glxavor-nkarner", ...LATER] }).book;
  const again = structuredClone(rows);
  clearGrqouyk(again);
  applyGrqouyk(again);
  applyGrqouykText(again);
  applyGrqouykOnly(again);
  assert.deepEqual(again, rows);
  // Տերը staging-ում ջնջել է առանց նոտայի կրկնվող «Յիշեա Տէր, եւ ողորմեա» տողերը (2026-12-10)
  const owner = structuredClone(rows);
  clearGrqouyk(owner);
  const cut = owner.filter((row) => !(row.k === "say" && !row.music && row.who === "choir" && row.page === 16));
  const missing = applyGrqouyk(cut).map((step) => step.has);
  assert.ok(missing.length <= 4 && missing.every((has) => /Յիշեա|Տէր ողորմեա|Քեզ Տեառնդ/u.test(has)), missing.join(", "));
  assert.equal(cut.filter((row) => row.k === "vary").length, 7);
  assert.ok(cut.some((row) => JSON.stringify(row).includes("զՀանրապետութիւն Հայաստան")));
});

test("Գրքույկ. գրաբարը՝ բառ առ բառ գրքույկից, կապույտինը մնում է «Ամբողջական»-ում", () => {
  const { rows } = applyPatches({ ...book, patches: LATER }).book; // տիրոջ խմբագրածից առաջ
  const short = rows.filter((row) => visibleIn(row, "grabar", "short")).map((row) => bookletRow(row, "short"));
  const shown = (needle: string) => short.find((row) => row.k === "say" && row.g?.paras.some((para) => "t" in para && para.t.includes(needle)));
  // «Հայր մեր»՝ գրքույկում «Զի Քո է արքայութիւն»-ով, «Յիշեալ լիջիք»՝ «Որդւոյն»
  assert.ok(shown("այլ փրկեա զմեզ ի չարէն: Զի Քո է արքայութիւն"));
  assert.ok(shown("անմահ Որդւոյն Աստուծոյ"));
  // Կապույտի տեքստը փոխված չէ
  assert.ok(rows.some((row) => row.k === "say" && row.g?.paras.some((para) => "t" in para && para.t === "Յիշեալ լիջիք առաջի անմահ գառինն Աստուծոյ:")));
  // Սաղմոս ՂԹ՝ երկու դասի միջև (8 տող), իրար հաջորդող դասերի անունը չի թաքնվում
  const choirs = short.filter((row) => row.k === "say" && /^Դպիրք [12]$/u.test(row.g?.label ?? ""));
  assert.equal(choirs.length, 8);
  assert.equal(sameVoice(choirs[0], choirs[1]), false);
  // Գրքույկում չեղած վերնագրերն ու ցուցումները՝ միայն «Ամբողջական»-ում
  assert.ok(!short.some((row) => row.k === "rubric" && row.g?.[0] === "Սաղմոս ԻԵ·"));
  assert.ok(short.some((row) => row.k === "rubric" && row.g?.[0]?.startsWith("Ս. Պատարագի ավարտին հավատացյալները")));
});

const saved = () => JSON.parse(readFileSync("app/data/patarag-saved.json", "utf8")) as PataragBook;
const plain = (row: PataragBook["rows"][number], side: "g" | "a") => row.k === "say" ? (row[side]?.paras ?? []).flatMap((para) => "t" in para ? [para.t] : []).join("\n") : "";

test("Գրքույկ. ոչ մի աղոթք կիսատ չէ. սկիզբը՝ գրքույկից, շարունակությունը՝ կապույտից", () => {
  for (const source of [book, saved()]) {
    const { rows } = applyPatches(source).book;
    const short = rows.filter((row) => visibleIn(row, "grabar", "short")).map((row) => bookletRow(row, "short"));
    // Մնում է միայն Ավետարանչի անվան տեղը («որ ըստ …»)
    assert.deepEqual(short.map((row) => plain(row, "g")).filter((value) => value.includes("…")), ["Սրբոյ Աւետարանիս Յիսուսի Քրիստոսի որ ըստ …"]);
    assert.ok(!rows.some((row) => row.inc && row.only !== "full"));
    const shown = (start: string) => plain(short.find((row) => plain(row, "g").startsWith(start))!, "g");
    assert.equal(shown("Եւ վասն սրբուհւոյ"), "Եւ վասն սրբուհւոյ Աստուածածնի բարեխօսութեանն, Տէր, ընկալ զաղաչանս մեր եւ կեցո զմեզ:");
    assert.equal(shown("✣ Եւ եղիցի ողորմութիւն"), "✣ Եւ եղիցի ողորմութիւն մեծիս Աստուծոյ եւ փրկչիս մերոյ Յիսուսի Քրիստոսի, ընդ ձեզ ընդ ամենեսեան:");
    assert.match(shown("Զսաղմոսերգութիւնս"), /ի հաճոյս բարերար կամաց իւրոց.*ամէն:$/u);
    // Ծածուկ «Տէր տէրանց»-ը չի երևում ոչ գրաբար, ոչ աշխարհաբար
    assert.ok(!short.some((row) => /Տէր տէրանց|Տերերի Տեր/u.test(text(row))));
  }
});

test("Գրքույկ. լրացնելիս ոչ մի շարունակություն չի կորչում, կրկին կիրառելը ոչինչ չի փոխում", () => {
  const before = saved();
  const { book: after } = applyPatches(before);
  assert.equal(after.rows.length, before.rows.length);
  before.rows.forEach((row, index) => {
    if (row.k !== "say" || !row.inc || row.only === "full") return;
    const blue = plain(row, "g").split(/\s+/u);
    const now = plain(bookletRow(after.rows[index], "short"), "g").split(/\s+/u);
    assert.deepEqual(now.slice(-2), blue.slice(-2), blue.join(" "));
    if (!blue.join(" ").startsWith("Տէր տէրանց")) assert.ok(now.length >= blue.length - 1, now.join(" "));
  });
  assert.deepEqual(applyPatches(after).notes, []);
});

test("Գրքույկ. չորս բառը՝ սպիտակ գրքույկի պես (էջ 29, 30, 34, 39)", () => {
  const { rows } = applyPatches(saved()).book;
  const shown = rows.filter((row) => visibleIn(row, "grabar", "short")).map((row) => plain(bookletRow(row, "short"), "g")).join("\n");
  for (const word of ["Բարդուղիմէոսի", "Անտօնի", "մեծիս Աստուծոյ", "Երկիւղիւ եւ հաւատով"]) assert.ok(shown.includes(word), word);
  for (const word of ["Բարթուղիմէոսի", "Անտոնի", "մեծին Աստուծոյ", "Երկիւղի եւ հաւատով"]) assert.ok(!shown.includes(word), word);
});

test("Գրքույկ. կայքում միայն գրքույկն է՝ առանց ծածուկ աղոթքների, կապույտի նշանների և «Փոխվում է» տուփերի", () => {
  const { rows } = applyPatches(book).book;
  const short = rows.filter((row) => visibleIn(row, "grabar", "short"));
  assert.ok(!short.some((row) => row.k === "secret" || row.k === "vary"));
  assert.ok(!short.some((row) => row.k === "h" && /Ոսկեբերան/u.test(row.g ?? "")));
  assert.ok(!short.some((row) => row.k !== "explain" && (text(row).includes("Խոստովանիմ առաջի Աստուծոյ") || text(row).includes("Նոր ծաղիկ"))));
  // Կանգնել/նստել/ծնկել՝ կապույտից (ծնկելն էլ), առանց իրար հաջորդող նույն նշանի
  const signs = short.flatMap((row) => row.k === "sign" ? [row.sign] : []);
  assert.ok(signs.length > 10 && signs.includes("↘"));
  assert.ok(signs.every((sign, index) => index === 0 || sign !== signs[index - 1]));
  assert.ok(!short.some((row) => row.k === "say" && !row.bk && row.g?.paras.some((para) => "t" in para && /^Տէր,? ողորմեա:$/u.test(para.t))));
});

// Ինչ է անում այս ֆայլը. ստուգում է սպիտակ գրքույկի տեսքը, ամբողջական աղոթքները և չորս ուղղված բառը։
