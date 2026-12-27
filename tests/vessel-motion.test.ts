import assert from "node:assert/strict";
import test from "node:test";
import { springy } from "../app/vessels3d/motion";

const run = (move: (goal: number, dt: number) => number, goal: number, seconds: number, dt: number) => {
  let at = 0;
  for (let t = 0; t < seconds; t += dt) at = move(goal, dt);
  return at;
};

test("Զսպանակը գնում է դեպի նպատակը և հետո հանդարտվում է 0-ում", () => {
  const move = springy(60, 6, 0.8);
  assert.ok(run(move, 0.5, 0.2, 1 / 60) > 0.1);
  assert.ok(Math.abs(run(move, 0, 5, 1 / 60)) < 0.001);
});

test("Զսպանակը սահմանից դուրս չի գալիս", () => {
  assert.ok(Math.abs(run(springy(60, 2, 0.8), 50, 1, 1 / 60)) <= 0.8);
});

test("Դանդաղ սարքում (10 կադր) շարժումը չի պայթում", () => {
  const slow = run(springy(120, 5, 1), 0.4, 6, 0.1), quick = run(springy(120, 5, 1), 0.4, 6, 1 / 120);
  assert.ok(Math.abs(slow - quick) < 0.01, `${slow} ${quick}`);
});

// Ինչ է անում այս ֆայլը. ստուգում է մոմի բոցի և բուրվառի իներցիան (app/vessels3d/motion.ts)։
