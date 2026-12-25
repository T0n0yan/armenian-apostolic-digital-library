import assert from "node:assert/strict";
import test from "node:test";
import { isSlow } from "../app/utils/glass-speed";

const frames = (count: number, time: number) => Array.from({ length: count }, () => time);

test("ապակու պահապան. անջատում է միայն իսկապես դանդաղ ոլորելիս", () => {
  assert.equal(isSlow(frames(60, 17), frames(12, 17)), false);
  assert.equal(isSlow([...frames(30, 17), ...frames(30, 34)], frames(12, 17)), true);
  assert.equal(isSlow([...frames(58, 17), ...frames(2, 50)], frames(12, 17)), false, "մի քանի դանդաղ կադրը նորմալ է");
  assert.equal(isSlow(frames(60, 33), frames(12, 33)), false, "մարտկոցի խնայողություն՝ կադրերը միշտ նոսր են");
  assert.equal(isSlow(frames(60, 9), frames(12, 8)), false, "120 կադրանոց էկրան");
  assert.equal(isSlow(frames(10, 50), frames(12, 17)), null, "քիչ տվյալ");
  assert.equal(isSlow([...frames(60, 30), 900], frames(12, 17)), null, "էջի բեռնում");
});

// Ինչ է անում այս ֆայլը. ստուգում է ապակու արագության որոշումը (app/utils/glass-speed.ts)։
