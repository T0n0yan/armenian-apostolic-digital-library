import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import type { PataragBook } from "../app/utils/patarag-book";
import { dayVariant, liturgyDay } from "../app/utils/patarag-day";
import { applyPatches } from "../app/utils/patarag-patches";
import { PRIEST_PATCHES } from "../app/utils/patarag-patches-priest";

test("Պատարագամատույց. ինչ գրքերում չկա, կայքում էլ չկա («Նոր ծաղիկ», եպիսկոպոսի նախադասությունը)", () => {
  // patarag-book.json-ը ստուգում է patarag-book.test.ts-ը (այն նույն պահին նորից է գրում ֆայլը)
  // 2026-12-27-ի արտահանման մեջ այս փոփոխությունն արդեն կիրառված է, ուստի ստուգվում է արդյունքը, ոչ թե գրառումը
  const { book } = applyPatches(JSON.parse(readFileSync("app/data/patarag-saved.json", "utf8")) as PataragBook);
  const priest = PRIEST_PATCHES.filter((patch) => patch.note.includes("գրքերում չկա"));
  assert.ok(priest.length > 0 && priest.every((patch) => book.patches?.includes(patch.id)));
  const all = JSON.stringify([book.rows, book.music, book.landmarks]);
  assert.doesNotMatch(all, /Նոր ծաղիկ|nor-tsaghik|Րենական|Երբ Պատարագին ներկա է եպիսկոպոսը/u);
  // Գրքերում եղածը մնում է
  for (const kept of ["Ողորմեսցի քեզ Աստուած", "Ընտրեալդ յԱստուծոյ", "Բարեխօսութեամբ մօր Քո", "Զթագաւորն փառաց Քրիստոս"]) assert.ok(all.includes(kept), kept);
  assert.deepEqual(applyPatches(book).notes, []);
  // Լուծված հարցերի նշանները հանված են, սևագիր թարգմանություններինը (12)՝ ոչ
  const chosen = book.rows.filter((row) => /Ընտրեալդ յԱստուծոյ|Բարեխօսութեամբ մօր Քո եւ կուսի, ընկալ/u.test(JSON.stringify(row)));
  assert.ok(chosen.length >= 2 && chosen.every((row) => !row.check));
  assert.deepEqual([...new Set(all.match(/⚑ Հարց [\d,]+/gu))], ["⚑ Հարց 12"]);
});

test("Երեքսրբեան. Մեծ պահքի կիրակիները՝ «որ խաչեցար», Ծննդյան ութօրեքը՝ «որ յայտնեցար»", () => {
  // 2027. Զատիկ՝ մարտի 28. Բուն Բարեկենդան՝ փետրվարի 7 (պահքը դեռ չի սկսվել)
  assert.equal(dayVariant("2027-02-07").key, "harutyun");
  for (const day of ["2027-02-21", "2027-02-28", "2027-03-07", "2027-03-14"]) assert.deepEqual(dayVariant(day), { key: "khach", title: "Մեծ պահքի կիրակի" });
  assert.equal(dayVariant("2027-02-14").key, "galoc"); // Տյառնընդառաջը պահքի կիրակիից առաջ է
  assert.equal(dayVariant("2027-03-21").key, "galoc"); // Ծաղկազարդ
  assert.equal(dayVariant("2027-03-28").key, "harutyun"); // Զատիկ
  for (const day of ["2027-01-07", "2027-01-10", "2027-01-13"]) assert.equal(dayVariant(day).key, "haytnutyun");
  assert.equal(dayVariant("2027-01-17").key, "harutyun");
  assert.match(liturgyDay("2027-01-08").line, /Սուրբ Ծննդյան ութօրեք$/u);
});

test("Պատարագամատույց. աշխարհաբար անունը «Քահանան» է, staging-ի տարբերակում էլ ուղղվում է", () => {
  const book = JSON.parse(readFileSync("app/data/patarag-saved.json", "utf8")) as PataragBook;
  const wrong = (rows: PataragBook["rows"]) => rows.filter((row) => row.k === "say" && row.a?.label === "Քահանայն").length;
  assert.equal(wrong(book.rows), 0);
  const old = structuredClone(book);
  old.patches = old.patches?.filter((id) => id !== "2026-12-27-qahanan-anun");
  for (const row of old.rows) if (row.k === "say" && row.a && JSON.stringify(row.a).includes("Թող մարդասեր Աստված ընդունի")) row.a.label = "Քահանայն";
  assert.equal(wrong(old.rows), 1);
  assert.deepEqual(applyPatches(old).book.rows, applyPatches(book).book.rows);
});

// Ինչ է անում այս ֆայլը. ստուգում է տիրոջ 2026-12-23-ի որոշումները Պատարագամատույցում (գրքում չեղածը հանված է, Երեքսրբեանի օրերը)։
