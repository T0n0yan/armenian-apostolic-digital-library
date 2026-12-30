import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CARVED_SIZE } from "../app/church3d/carving";
import { CAPITALS, LETTERS } from "../app/church3d/narekatsi-door/notrgir";
import { BEATITUDES, LORDS_PRAYER } from "../app/church3d/narekatsi-door/words";

const source = readFileSync("docs/content/church-types-2026-12-26.md", "utf8");
const words = (text: string) => text.toLowerCase().replaceAll("եւ", "և").match(/[ա-և]+/gu) ?? [];

test("Նարեկացու դռան խոսքերը բառացի նույնն են, ինչ պահված աղբյուրում", () => {
  assert.equal(BEATITUDES.length, 10);
  for (const rows of [...BEATITUDES, LORDS_PRAYER]) assert.ok(source.includes(rows.join(" / ")), rows.join(" / "));
});

test("Դռան «Հայր մեր»-ի բառերը նույնն են, ինչ կայքի աղոթքինը", () => {
  const prayer = /^Հա՛յր մեր, որ .*$/mu.exec(source)?.[0] ?? "";
  const clean = (text: string) => words(text.replaceAll("՛", ""));
  assert.ok(clean(prayer).length > 40);
  assert.deepEqual(clean(LORDS_PRAYER.slice(1).join(" ")), clean(prayer));
});

test("Դռան ամեն տառը գծված է, դատարկ տեղ չի մնում", () => {
  const carved = [...BEATITUDES.flat(), ...LORDS_PRAYER.slice(1, -1)].join("").replaceAll(" ", "");
  for (const letter of carved) assert.ok(letter in LETTERS, letter);
  for (const letter of `${LORDS_PRAYER[0]}${LORDS_PRAYER.at(-1)}`.replaceAll(" ", "")) assert.ok(letter in CAPITALS, letter);
});

test("Խաչքարի քանդակի քառակուսին նույնն է նկարում և մոդելում", () => {
  const stone = Number(/^STONE = ([\d.]+)/mu.exec(readFileSync("scripts/church3d/narekatsi_portal.py", "utf8"))?.[1]);
  assert.equal(CARVED_SIZE, stone / 12);
});

test("Դռան չափերը նույնն են փորագրության և մոդելի մեջ", () => {
  const door = readFileSync("app/church3d/narekatsi-door/door.ts", "utf8"), model = readFileSync("scripts/church3d/narekatsi_door.py", "utf8");
  const [, x, low, step] = /x: ([\d.]+), low: ([\d.]+), step: ([\d.]+)/u.exec(door) ?? [];
  assert.ok(model.includes(`PANEL_X, PANEL_LOW, PANEL_STEP = ${x}, ${low}, ${step}`));
  assert.equal(/FLOOR = ([\d.]+)/u.exec(door)?.[1], /^FLOOR, TOP = ([\d.]+)/mu.exec(model)?.[1]);
});

// Ինչ է անում այս ֆայլը. ստուգում է Նարեկացու դռան խոսքերը, տառերը և չափերը (app/church3d/narekatsi-door) և խաչքարի քանդակը (carving.ts)։
