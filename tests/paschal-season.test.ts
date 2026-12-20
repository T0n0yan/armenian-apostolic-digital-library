import assert from "node:assert/strict";
import test from "node:test";

import { fillPaschalSeason, paschalSeason, paschalSeasonText } from "../app/utils/paschal-season";

test("Զատիկ–Հոգեգալուստ. Հոգեգալստից հետո՝ հաջորդ տարվանը, մինչ այդ՝ ընթացիկ տարվանը", () => {
  assert.equal(paschalSeasonText("2026-12-19"), "2027-ին՝ մարտի 28-ից մայիսի 16");
  assert.deepEqual(paschalSeason("2027-01-10"), { year: 2027, from: "2027-03-28", to: "2027-05-16" });
  assert.equal(paschalSeason("2027-05-16").year, 2027);
  assert.equal(paschalSeason("2027-05-17").year, 2028);
  assert.equal(paschalSeasonText("2027-06-01"), "2028-ին՝ ապրիլի 16-ից հունիսի 4");
});

test("տեքստում հին տարին փոխվում է, մնացածը՝ ոչ", () => {
  const text = "Սուրբ Ծննդյան ութօրյակին, Զատկից մինչև Հոգեգալուստ (2027-ին՝ մարտի 28-ից մայիսի 16), նոր տուն մտնելիս";
  assert.equal(fillPaschalSeason({ when: text, n: 1 }, "2027-07-01").when, text.replace("2027-ին՝ մարտի 28-ից մայիսի 16", "2028-ին՝ ապրիլի 16-ից հունիսի 4"));
  assert.equal(fillPaschalSeason("Զատկից հետո", "2027-07-01"), "Զատկից հետո");
});

// Ինչ է անում այս ֆայլը. ստուգում է տնօրհնեքի Զատիկ–Հոգեգալուստ ամսաթվերի հաշվարկը (app/utils/paschal-season.ts)։
