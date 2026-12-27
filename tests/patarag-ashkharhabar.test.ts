import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { type BookRow, type PataragBook } from "../app/utils/patarag-book";
import { regrqouyk } from "../app/utils/patarag-patch-kit";
import { applyPatches, PATCHES } from "../app/utils/patarag-patches";
import { ASHKHARHABAR_PATCHES, FIXES, fixText } from "../app/utils/patarag-patches-ashkharhabar";

const saved = () => JSON.parse(readFileSync("app/data/patarag-saved.json", "utf8")) as PataragBook;
const ownerRows = JSON.parse(readFileSync("app/data/patarag-owner-rows.json", "utf8")) as Array<{ bk?: string[]; a?: unknown[] }>;
const plain = (row?: BookRow) => row?.k === "say" ? (row.a?.paras ?? []).map((para) => "t" in para ? para.t : "").join(" / ") : "";
const shown = (rows: BookRow[]) => rows.filter((row) => row.only !== "full");

test("Աշխարհաբար. ուղղումները տեղում են, կրկին կիրառելը ոչինչ չի փոխում, գրաբարը անփոփոխ է", () => {
  const ids = ASHKHARHABAR_PATCHES.map((patch) => patch.id);
  const before = applyPatches({ ...saved(), patches: [...saved().patches ?? [], ...ids] }).book.rows;
  const after = applyPatches(saved()).book.rows;
  const grabar = (rows: BookRow[]) => rows.map((row) => "g" in row ? row.g : null);
  assert.deepEqual(grabar(after), grabar(before));
  const text = after.map(plain).join("\n");
  for (const [from] of FIXES) assert.ok(!text.includes(from), from);
  for (const [, to] of FIXES) assert.equal(fixText(to), to);
  assert.ok(text.includes("դատելու ողջերին և մեռելներին") && text.includes("Քո բանական հոտին"));
  assert.ok(!shown(after).some((row) => /եւ|Եւ/u.test(plain(row))));
  assert.equal(fixText("«Յիշեսջիր եւ զմեզ»-ը եւ մյուսը"), "«Յիշեսջիր եւ զմեզ»-ը և մյուսը");
});

test("Աշխարհաբար. Սաղմոս ԽԲ-ի վերջին տողերը համընկնում են գրաբարին, չորս «Տեր, ողորմիր»", () => {
  const rows = shown(applyPatches(saved()).book.rows);
  const at = rows.findIndex((row) => row.k === "say" && row.only === "short" && JSON.stringify(row.g).includes("խռովես զիս"));
  assert.match(plain(rows[at]), /հոգի իմ.*Աստված է/u);
  assert.match(plain(rows[at + 1]), /^Փառք Հորը/u);
  assert.match(plain(rows[at + 2]), /^Այժմ և միշտ/u);
  assert.equal(rows.filter((row) => row.only === "short" && plain(row) === "Տեր, ողորմիր, Տեր, ողորմիր, Տեր, ողորմիր, Տեր, ողորմիր:").length, 2);
});

test("Գրքույկի նշումները նորից կիրառելը չի ջնջում տիրոջ խմբագրածը, ջնջվածը վերականգնվում է", () => {
  const { book } = applyPatches(saved());
  const again = structuredClone(book.rows);
  regrqouyk(again);
  const mine = (rows: BookRow[]) => rows.filter((row) => row.k === "say" && row.only === "short");
  assert.deepEqual(mine(again), mine(book.rows)); // բովանդակությունը, ոչ թե JSON-ի դաշտերի հերթականությունը
  // staging-ի վիճակը. տիրոջ տեքստի տեղում հինն է
  const lost = structuredClone(saved().rows);
  for (const item of ownerRows) for (const row of lost) {
    if (row.k !== "say") continue;
    if (item.bk && row.bk?.t === item.bk[1]) row.bk.t = item.bk[0];
    if (item.a && row.a && JSON.stringify(row.a.paras) === JSON.stringify(item.a[1])) row.a.paras = item.a[0] as typeof row.a.paras;
  }
  assert.notDeepEqual(lost, saved().rows);
  PATCHES.find((patch) => patch.id === "2026-12-24-tiroj-khmbagrumner")!.apply(lost, {});
  assert.deepEqual(lost.map((row) => [plain(row), row.bk?.t]), saved().rows.map((row) => [plain(row), row.bk?.t]));
});

// Ինչ է անում այս ֆայլը. ստուգում է Պատարագամատույցի աշխարհաբարի ուղղումները և տիրոջ խմբագրածի պահպանումը (bash scripts/check.sh)։
