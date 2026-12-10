import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { checkBook } from "../app/utils/patarag-edit";
import { applyPatches } from "../app/utils/patarag-patches";
import { applyGrqouyk, clearGrqouyk } from "../app/utils/patarag-grqouyk";
import { incipitParas, type PataragBook, visibleIn } from "../app/utils/patarag-book";

const book = JSON.parse(readFileSync("app/data/patarag-book.json", "utf8")) as PataragBook;
const text = (row: PataragBook["rows"][number]) => JSON.stringify(row);

test("Գրքույկ. բոլոր քայլերը գտնում են իրենց տողը (մինչ այդ եղած փոփոխություններից հետո)", () => {
  const before = applyPatches({ ...book, patches: ["2026-12-10-grqouyk", "2026-12-10-grqouyk-2"] }).book;
  assert.deepEqual(applyGrqouyk(structuredClone(before.rows)).map((step) => step.has), []);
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
  assert.deepEqual(vary, ["Օրվա մեղեդին", "Ժամամուտ", "Ճաշու սաղմոս և շարական", "Ընթերցումներ", "Օրվա Ավետարանը", "Սրբասացություն", "«Յարութեանն» կամ «Տէրութեանն»", "Քարոզ"]);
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
  const { rows } = applyPatches(book).book;
  const again = structuredClone(rows);
  clearGrqouyk(again);
  applyGrqouyk(again);
  assert.deepEqual(again, rows);
  // Տերը staging-ում ջնջել է առանց նոտայի կրկնվող «Յիշեա Տէր, եւ ողորմեա» տողերը (2026-12-10)
  const owner = structuredClone(rows);
  clearGrqouyk(owner);
  const cut = owner.filter((row) => !(row.k === "say" && !row.music && row.who === "choir" && row.page === 16));
  const missing = applyGrqouyk(cut).map((step) => step.has);
  assert.ok(missing.length <= 4 && missing.every((has) => /Յիշեա|Տէր ողորմեա|Քեզ Տեառնդ/u.test(has)), missing.join(", "));
  assert.equal(cut.filter((row) => row.k === "vary").length, 8);
  assert.ok(cut.some((row) => JSON.stringify(row).includes("զՀանրապետութիւն Հայաստան")));
});
