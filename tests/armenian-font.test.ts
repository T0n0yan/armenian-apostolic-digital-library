import assert from "node:assert/strict";
import test from "node:test";
import { lacksLetters } from "../app/utils/armenian-font";

test("Հայերեն տառ չունեցող սարքը ճանաչվում է դատարկ քառակուսիների հավասար լայնությամբ", () => {
  assert.equal(lacksLetters([24, 24, 24, 24]), true);
  assert.equal(lacksLetters([20.4, 9.1, 26, 31]), false);
  assert.equal(lacksLetters([]), false);
});

// Ինչ է անում այս ֆայլը. ստուգում է հայերեն տառի պահեստային տարբերակի որոշումը (app/utils/armenian-font.ts)։
