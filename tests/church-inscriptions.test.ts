import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CARVED_SIZE } from "../app/church3d/carving";
import { BEATITUDES, LORDS_PRAYER } from "../app/church3d/inscriptions";

const source = readFileSync("docs/content/church-types-2026-12-26.md", "utf8");

test("Նարեկացու դռան խոսքերը բառացի նույնն են, ինչ պահված աղբյուրում", () => {
  assert.equal(BEATITUDES.length, 10);
  for (const line of [...BEATITUDES, LORDS_PRAYER]) assert.ok(source.includes(line), line);
});

test("Խաչքարի քանդակի քառակուսին նույնն է նկարում և մոդելում", () => {
  const stone = Number(/^STONE = ([\d.]+)/mu.exec(readFileSync("scripts/church3d/narekatsi_portal.py", "utf8"))?.[1]);
  assert.equal(CARVED_SIZE, stone / 12);
});

// Ինչ է անում այս ֆայլը. ստուգում է դռան արձանագրությունները (app/church3d/inscriptions.ts) և խաչքարի քանդակը (carving.ts)։
