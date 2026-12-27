import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { checkBook } from "../app/utils/patarag-edit";
import { applyPatches } from "../app/utils/patarag-patches";
import { ASHKHARHABAR_PATCHES } from "../app/utils/patarag-patches-ashkharhabar";
import { applyGrqouyk, applyGrqouykOnly, applyGrqouykText, clearGrqouyk } from "../app/utils/patarag-grqouyk";
import { bookletRow, incipitParas, type PataragBook, sameVoice, visibleIn } from "../app/utils/patarag-book";

const book = JSON.parse(readFileSync("app/data/patarag-book.json", "utf8")) as PataragBook;
const text = (row: PataragBook["rows"][number]) => JSON.stringify(row);
const LATER = ASHKHARHABAR_PATCHES.map((patch) => patch.id);

test("Գրքույկ. բոլոր քայլերը գտնում են իրենց տողը (մինչ այդ եղած փոփոխություններից հետո)", () => {
  const before = applyPatches({ ...book, patches: ["2026-12-10-grqouyk", "2026-12-10-grqouyk-2", "2026-12-10-grqouyk-text", "2026-12-10-grqouyk-only", "2026-12-10-grqouyk-3", "2026-12-16-varagujr-kangnel", "2026-12-17-srbasacutyun-orhneal"] }).book;
  const rows = structuredClone(before.rows);
  assert.deepEqual(applyGrqouyk(rows).map((step) => step.has), []);
  // «Ամեն» կրկնված տողը տերը ավելացրել է միայն staging-ում (ռեպոյի գրքում չկա)
  assert.deepEqual(applyGrqouykText(rows).map((step) => step.has).filter((has) => has !== '"t":"Ամեն"'), []);
  assert.deepEqual(applyGrqouykOnly(rows), []);
});

test("Գրքույկ. քահանայի աղոթքներից՝ սկիզբը, ավելորդը՝ միայն «Ամբողջական»-ում, գրքույկի հավելումները՝ միայն «Գրքույկ»-ում", () => {
  const { rows } = applyPatches(book).book;
  const find = (needle: string) => rows.find((row) => text(row).includes(needle))!;
  const prayer = find("Ի մէջ տաճարիս");
  assert.ok(prayer.k === "say" && prayer.inc);
  assert.deepEqual(incipitParas(prayer.g!, prayer.inc!).paras, [{ t: "Ի մէջ տաճարիս …", b: true, gap: false }]);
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

test("Գրքույկ. կարճ աղոթքը ամբողջությամբ է, «…» միայն եթե շարունակություն կա", () => {
  const side = { label: "", paras: [{ secret: true as const }, { t: "Զի Քո է արքայութիւն· ամէն:", b: true }] };
  assert.deepEqual(incipitParas(side, [1, 99]), { paras: [{ t: "Զի Քո է արքայութիւն· ամէն:", b: true, gap: false }], cut: false });
  const two = { label: "", paras: [{ t: "Ա Բ Գ Դ,", b: true }, { t: "Ե Զ" }] };
  assert.deepEqual(incipitParas(two, [0, 2]), { paras: [{ t: "Ա Բ …", b: true, gap: false }], cut: true });
  assert.deepEqual(incipitParas(two, [0, 9]), { paras: [{ t: "Ա Բ Գ Դ, …", b: true, gap: false }], cut: true });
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
  const short = rows.filter((row) => visibleIn(row, "grabar", "short")).map((row) => bookletRow(row, "short", false).row);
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

test("Գրքույկ. աղոթքի սկիզբը՝ գրքույկի բառերով, «Ամբողջ աղոթքը»-ով՝ կապույտի ամբողջ տեքստը", () => {
  const { rows } = applyPatches(book).book;
  const row = rows.find((item) => item.k === "say" && item.bk?.t.startsWith("Եւ վասն սրբուհւոյ Աստուածածնի"))!;
  const cut = bookletRow(row, "short", false);
  assert.equal(cut.cut, true);
  assert.deepEqual(cut.row.k === "say" ? cut.row.g?.paras[0] : null, { t: "Եւ վասն սրբուհւոյ Աստուածածնի բարեխօսութեանն …" });
  assert.equal(bookletRow(row, "short", true).row, row);
  assert.equal(bookletRow(row, "full", false).row, row);
  const checked = checkBook({ ...book, rows: [row] });
  assert.deepEqual(checked.rows[0].bk, row.bk);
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
  // Ըստ օրվա փոխվող աղոթքը («զյարութիւնդ»)՝ առանց «Ամբողջ աղոթքը»-ի
  const varying = short.find((row) => row.k === "say" && row.bk?.t.startsWith("Ի մէջ տաճարիս"))!;
  assert.equal(varying.k === "say" && varying.bk?.v, true);
  assert.equal(bookletRow(varying, "short", false).cut, false);
  assert.ok(!short.some((row) => row.k === "say" && !row.bk && row.g?.paras.some((para) => "t" in para && /^Տէր,? ողորմեա:$/u.test(para.t))));
});
