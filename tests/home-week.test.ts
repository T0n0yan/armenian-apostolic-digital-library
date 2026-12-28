import assert from "node:assert/strict";
import test from "node:test";

import { aroundToday, dayText, homeWeek, weekYears } from "../app/utils/home-week";

test("գլխավորի շաբաթը՝ այսօրը մեջտեղում, տոները տոնացույցից", () => {
  const days = homeWeek("2026-12-28");
  const week = aroundToday(days, "2026-12-28");
  assert.deepEqual(week.map((item) => item.day.slice(8)), ["25", "26", "27", "28", "29", "30", "31"]);
  assert.equal(dayText(week[3]), "Սուրբ Պետրոս և Պողոս առաքյալներ");
  assert.equal(week[3].feast, true);
  assert.equal(dayText(week[2]), "Տերունի տոն");
  assert.equal(dayText(week[5]), "Պահք");
  assert.equal(week[5].feast, false);
});

test("քեշից բացված էջը ցույց է տալիս իսկական այսօրը, շատ հինը՝ իր օրը", () => {
  const days = homeWeek("2026-12-28");
  assert.equal(aroundToday(days, "2026-12-29")[3].day, "2026-12-29");
  assert.equal(aroundToday(days, "2026-12-31")[3].day, "2026-12-31");
  assert.equal(aroundToday(days, "2027-01-01")[3].day, "2026-12-28");
  assert.equal(aroundToday(days, "2026-12-27")[3].day, "2026-12-28");
});

test("Նոր տարվա շուրջ՝ երկու տարվա ուղղումները", () => {
  assert.deepEqual(weekYears("2026-12-28"), [2026, 2027]);
  assert.deepEqual(weekYears("2026-06-10"), [2026]);
  const added = homeWeek("2026-12-30", [{ id: 1, day: "2027-01-02", title: "Փորձ", kind: "feast", hide: false }]);
  assert.equal(added.find((item) => item.day === "2027-01-02")?.lines[0], "Փորձ");
});

test("հիշատակը, մեռելոցը և Բարեկենդանը գրվում են, բայց տոն չեն նշվում", () => {
  const on = (day: string) => homeWeek(day)[3];
  assert.equal(dayText(on("2027-03-26")).startsWith("Ավագ Ուրբաթ"), true);
  for (const day of ["2027-01-07", "2027-02-07", "2027-03-26", "2027-04-24"]) assert.equal(on(day).feast, false, day);
  for (const day of ["2026-12-29", "2027-01-06", "2027-03-28"]) assert.equal(on(day).feast, true, day);
});

// Ինչ է անում այս ֆայլը. ստուգում է գլխավոր էջի շաբաթվա օրերը (app/utils/home-week.ts)։
