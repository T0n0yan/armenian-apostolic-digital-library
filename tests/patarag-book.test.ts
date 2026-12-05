import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

import { type PataragBook, rowsOf, sectionsOf, visibleIn } from "../app/utils/patarag-book";

const book = JSON.parse(readFileSync("app/data/patarag-book.json", "utf8")) as PataragBook;
const texts = (row: PataragBook["rows"][number]) => JSON.stringify(row);

test("Պատարագամատույց. JSON-ը համընկնում է md ֆայլերին (սկրիպտը նորից գործարկված է)", () => {
  const before = readFileSync("app/data/patarag-book.json", "utf8");
  execFileSync("node", ["scripts/build-pataragamatuyc.mjs"], { stdio: "pipe" });
  assert.equal(readFileSync("app/data/patarag-book.json", "utf8"), before, "գործարկեք node scripts/build-pataragamatuyc.mjs և commit արեք JSON-ը");
});

test("Պատարագամատույց. նշիչներ և markdown չեն մնացել տեքստում", () => {
  for (const row of book.rows) assert.doesNotMatch(texts(row), /\[\[|\*\*|<!--/u, `էջ ${row.page}`);
});

test("Պատարագամատույց. Հոգեհանգստյան կարգը առանձին մաս է", () => {
  const requiem = rowsOf(book, "hogehangist");
  assert.ok(requiem.length > 10);
  assert.ok(requiem.every((row) => row.page >= book.requiemFrom));
  assert.equal(requiem[0].k, "h");
  assert.ok(rowsOf(book, "patarag").every((row) => row.page < book.requiemFrom));
});

test("Պատարագամատույց. ծածուկի նշում կա, բացատրությունը միայն աշխարհաբարում", () => {
  assert.ok(book.rows.some((row) => row.k === "secret" || (row.k === "say" && row.g?.paras.some((para) => "secret" in para))));
  const explain = book.rows.find((row) => row.k === "explain")!;
  assert.equal(visibleIn(explain, "grabar"), false);
  assert.equal(visibleIn(explain, "both"), true);
});

test("Պատարագամատույց. բաժինները՝ ըստ վերնագրերի, եզակի id-ներով", () => {
  const sections = sectionsOf(rowsOf(book, "patarag"), "patarag");
  assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
  assert.ok(sections.filter((section) => section.heading?.level === 1).length >= 4);
});
