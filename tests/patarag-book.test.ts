import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import { isFreshPlace, type PataragBook, partOf, PLACE_TTL, sectionsOf, visibleIn } from "../app/utils/patarag-book";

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
  const requiem = partOf(book, "hogehangist");
  const liturgy = partOf(book, "patarag");
  assert.ok(requiem.rows.length > 10);
  assert.ok(requiem.rows.every((row) => row.page >= book.requiemFrom));
  assert.equal(requiem.rows[0].k, "h");
  assert.ok(liturgy.rows.every((row) => row.page < book.requiemFrom));
  assert.equal(liturgy.rows.length + requiem.rows.length, book.rows.length);
  assert.equal(requiem.offset, liturgy.rows.length);
});

test("Պատարագամատույց. ծածուկի նշում կա, բացատրությունները բոլոր ռեժիմներում են (փակ)", () => {
  assert.ok(book.rows.some((row) => row.k === "secret" || (row.k === "say" && row.g?.paras.some((para) => "secret" in para))));
  const explain = book.rows.find((row) => row.k === "explain")!;
  assert.equal(visibleIn(explain, "grabar"), true);
  const onlyAshkharhabar = book.rows.find((row) => row.k === "say" && row.a && !row.g)!;
  assert.equal(visibleIn(onlyAshkharhabar, "grabar"), false);
  assert.equal(visibleIn(onlyAshkharhabar, "ashkharhabar"), true);
});

test("Պատարագամատույց. նկարներն ու նոտաները ունեն WebP ֆայլ", () => {
  const files = [
    ...book.rows.flatMap((row) => row.k === "image" ? [row.file] : []),
    ...Object.values(book.music).flatMap((scan) => scan.file ? [scan.file] : []),
  ];
  assert.ok(files.length > 60);
  for (const file of files) assert.ok(existsSync(`public/patarag/${file}.webp`), file);
});

test("Պատարագամատույց. «Որտե՞ղ ենք»-ի պահերը իրենց տողերին են", () => {
  assert.ok(book.landmarks.some((mark) => mark.title === "«Հայր մեր»"));
  assert.ok(book.landmarks.filter((mark) => mark.title.startsWith("Վարագույրը")).length >= 5);
  for (const mark of book.landmarks) assert.equal(book.rows[mark.row].page, mark.page);
});

test("Պատարագամատույց. բաժինները՝ ըստ վերնագրերի, եզակի id-ներով, տողերի համարները ամբողջ գրքից", () => {
  const { rows, offset } = partOf(book, "hogehangist");
  const sections = sectionsOf(rows, "hogehangist", offset);
  assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
  assert.equal(sections.flatMap((section) => section.rows)[0].index, offset + 1);
});

test("Պատարագամատույց. վերջին տեղը հիշվում է 3 ժամ և միայն նույն մասի համար", () => {
  const now = Date.now();
  assert.equal(isFreshPlace({ part: "patarag", row: 40, t: now - 1000 }, "patarag", now), true);
  assert.equal(isFreshPlace({ part: "patarag", row: 40, t: now - PLACE_TTL - 1 }, "patarag", now), false);
  assert.equal(isFreshPlace({ part: "hogehangist", row: 40, t: now }, "patarag", now), false);
  assert.equal(isFreshPlace(null, "patarag", now), false);
});
