import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { normalizePlaceName } from "../app/utils/place-names";

test("սրբավայրի անուն. «Սուրբ»՝ լրիվ և մեծատառ", () => {
  assert.equal(normalizePlaceName("Ս. Հովհաննես մատուռ"), "Սուրբ Հովհաննես մատուռ");
  assert.equal(normalizePlaceName("սբ. Աստվածածին եկեղեցի"), "Սուրբ Աստվածածին եկեղեցի");
  assert.equal(normalizePlaceName("Սռւրբ Կիրակի եկեղեցի"), "Սուրբ Կիրակի եկեղեցի");
  assert.equal(normalizePlaceName("Սուրբ խաչ վանք"), "Սուրբ Խաչ վանք");
});

test("սրբավայրի անուն. տեսակը վերջում, փոքրատառ, առանց հոդի", () => {
  assert.equal(normalizePlaceName("Եկեղեցի Սուրբ Գևորգ"), "Սուրբ Գևորգ եկեղեցի");
  assert.equal(normalizePlaceName("Մատուռ Թուխ Մանուկ (Մամաս)"), "Թուխ Մանուկ մատուռ (Մամաս)");
  assert.equal(normalizePlaceName("Սուրբ Թադեւոս Եկեղեցին"), "Սուրբ Թադևոս եկեղեցի");
  assert.equal(normalizePlaceName("Տաթևի Վանք"), "Տաթևի վանք");
  assert.equal(normalizePlaceName("Սուրբ Հակոբ", "chapel"), "Սուրբ Հակոբ մատուռ");
  assert.equal(normalizePlaceName("Սուրբ Աստվածածին (Սուրբ Սարգիս) եկեղեցի", "church"), "Սուրբ Աստվածածին (Սուրբ Սարգիս) եկեղեցի");
});

test("սրբավայրի անուն. ուղղագրություն, լատինատառ, գյուղը", () => {
  assert.equal(normalizePlaceName("Սուրբ Գայանէ մատուռ"), "Սուրբ Գայանե մատուռ");
  assert.equal(normalizePlaceName("Ս. Պօղոս-Պետրոս եկեղեցի"), "Սուրբ Պողոս-Պետրոս եկեղեցի");
  assert.equal(normalizePlaceName("Առուճի վանք (Aruchavank)"), "Առուճի վանք");
  assert.equal(normalizePlaceName("Սուրբ Սարգիս Եկեղեցիnam"), "Սուրբ Սարգիս եկեղեցի");
  assert.equal(normalizePlaceName("Սուրբ Հովհաննես եկեղեցի, Լեռնապատ"), "Սուրբ Հովհաննես եկեղեցի");
});

test("սրբավայրի անուն. գրաբար պատմական անունները և էջմիածինը մնում են", () => {
  for (const name of ["Զվարթնոց տաճար", "Սրբոց Հրեշտակապետաց եկեղեցի", "Թարգմանչաց վանք", "Էջմիածնի Մայր տաճար", "Հաղպատավանք"]) {
    assert.equal(normalizePlaceName(name, "church"), name);
  }
});

test("սրբավայրի անուն. ամբողջովին օտար անունը չի ջնջվում", () => {
  assert.equal(normalizePlaceName("Holy Cross"), "Holy Cross");
});

test("migration 0083-ի բոլոր նոր անունները արդեն կանոնի ձևով են", () => {
  const sql = readFileSync("migrations/0083_place_names_style.sql", "utf8");
  for (const [, name] of sql.matchAll(/SET name = '([^']+)'/g)) assert.equal(normalizePlaceName(name), name, name);
});

// ── Ինչ է անում այս ֆայլը ──
// Ստուգում է սրբավայրի անվան կանոնը (app/utils/place-names.ts) և որ migration 0083-ը չի խախտում այն։
