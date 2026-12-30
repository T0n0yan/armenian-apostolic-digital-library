import assert from "node:assert/strict";
import test from "node:test";
import { createPace } from "../app/vessels3d/pace";
import { keptLevel, createGovernor, nextLevel, PRESETS, weakGpu, type Level } from "../app/vessels3d/quality";

test("Թույլ հեռախոսների վիդեոքարտերը ճանաչվում են, հզորներինը՝ ոչ", () => {
  for (const name of ["Mali-G52 MC2", "Mali-G57 MC2", "Mali-T880", "Adreno (TM) 610", "Adreno (TM) 619", "Adreno (TM) 506", "PowerVR Rogue GE8320"]) assert.ok(weakGpu(name), name);
  for (const name of ["Apple GPU", "Adreno (TM) 740", "Adreno (TM) 660", "Mali-G78 MP14", "Mali-G610 MC6", "Mali-G715", "ANGLE (NVIDIA, GeForce RTX 3060)", "Mali-G510"]) assert.ok(!weakGpu(name), name);
});

test("Դանդաղ կադրերը իջեցնում են որակը, արագները՝ ոչ, և երբեք չի բարձրանում", () => {
  assert.equal(nextLevel(3, 17), 3);
  assert.equal(nextLevel(3, 33.4), 3, "մարտկոցի խնայման 30 կադրը դանդաղություն չէ");
  assert.equal(nextLevel(3, 45), 2);
  assert.equal(nextLevel(3, 120), 1);
  assert.equal(nextLevel(1, 34), 1);
  assert.equal(nextLevel(1, 90), 0);
  assert.equal(nextLevel(0, 500), 0);
});

test("Չափիչը մեկ վայրկյանի ընթացքում իջեցնում է, իսկ դադարը չի շփոթում դանդաղության հետ", () => {
  const seen: Level[] = [];
  const slow = createGovernor(3, (level) => seen.push(level));
  for (let i = 1; i < 60; i++) slow.drawn(i * 100);
  assert.deepEqual(seen.slice(0, 2), [1, 0]);
  const fine = createGovernor(3, () => assert.fail("չպիտի իջնի"));
  for (let i = 1, now = 0; i < 300; i++) { now += i % 9 ? 16 : 5000; if (i % 9 === 0) fine.pause(); fine.drawn(now); }
});

test("Թույլ հեռախոսում ոլորելիս չի նկարվում, հզորում տեսքը չի փոխվում", () => {
  const pace = createPace();
  const calm = { spinning: true, alive: true };
  pace.scrolled(1000);
  assert.equal(pace.due(1050, { ...calm, level: 1 }), false);
  assert.equal(pace.due(1050, { ...calm, level: 3 }), true);
  assert.equal(pace.due(1300, { ...calm, level: 1 }), true);
  assert.equal(pace.due(1310, { ...calm, level: 1 }), false, "30 կադր");
  assert.equal(pace.due(2000, { spinning: false, alive: true, level: 0 }), false);
  pace.wake(2000);
  assert.equal(pace.due(2001, { spinning: false, alive: true, level: 0 }), true, "մատը դրեց՝ նկարվում է");
  assert.equal(PRESETS[3].detail, 1);
});

// Ինչ է անում այս ֆայլը. ստուգում է սպասքի 3D-ի որակի ընտրությունը և նկարելու ռիթմը (app/vessels3d/quality.ts, pace.ts)։

test("իջեցված որակը ժամկետանց է լինում, ընդմիշտ չի մնում", () => {
  assert.deepEqual(keptLevel("0:2000", 1000), { level: 0, until: 2000 });
  assert.equal(keptLevel("0:2000", 2000), null);
  assert.equal(keptLevel("0", 1000), null); // հին ձևը
  assert.equal(keptLevel(null, 1000), null);
});
