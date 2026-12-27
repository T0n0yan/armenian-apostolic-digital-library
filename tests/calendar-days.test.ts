import assert from "node:assert/strict";
import test from "node:test";
import { calendarMonths, yearShare } from "../app/utils/calendar-days";
import { fastPeriods, yearFeasts } from "../app/utils/church-calendar";

const months = calendarMonths(2026, yearFeasts(2026), fastPeriods(2026));
const day = (value: string) => months[Number(value.slice(5, 7)) - 1].days[Number(value.slice(8)) - 1];

test("Տոնացույցի ցանցը. 12 ամիս, 365 օր, ամսի 1-ը իր շաբաթվա օրվա տակ", () => {
  assert.equal(months.length, 12);
  assert.equal(months.reduce((sum, month) => sum + month.days.length, 0), 365);
  assert.equal(months[0].lead, 3, "2026-ի հունվարի 1-ը հինգշաբթի է");
  assert.equal(months[1].lead, 6, "փետրվարի 1-ը կիրակի է");
});

test("Տոնացույցի ցանցը. տաղավար տոները հինգն են, պահքը ճիշտ օրերին է", () => {
  assert.equal(months.flatMap((month) => month.days).filter((item) => item.mark === "taghavar").length, 5);
  assert.equal(day("2026-04-05").mark, "taghavar");
  assert.equal(day("2026-04-05").fast, null);
  assert.deepEqual([day("2026-03-10").fast, day("2026-03-10").long], ["Մեծ պահք", true]);
  assert.deepEqual([day("2026-10-14").fast, day("2026-10-14").long], ["Չորեքշաբթի", false]);
});

test("Տոնացույցի ցանցը. ադմինի հանած պահքը չի երևում, ավելացրածը երևում է", () => {
  const [october] = calendarMonths(2026, [{ day: "2026-10-13", title: "Հատուկ պահք", kind: "fast" }], fastPeriods(2026), ["2026-10-14"]).slice(9);
  assert.equal(october.days[13].fast, null);
  assert.deepEqual([october.days[12].fast, october.days[12].mark], ["Հատուկ պահք", null]);
});

test("Տարվա անիվը. հունվարի 1-ը սկիզբն է, հուլիսը՝ կեսի մոտ", () => {
  assert.equal(yearShare("2026-01-01"), 0);
  assert.ok(Math.abs(yearShare("2026-07-02") - 0.5) < 0.01);
  assert.ok(yearShare("2028-12-31") < 1);
});

// Ինչ է անում այս ֆայլը. ստուգում է Տոնացույցի ցանցը (app/utils/calendar-days.ts)։
