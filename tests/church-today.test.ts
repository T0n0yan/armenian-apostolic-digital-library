import assert from "node:assert/strict";
import test from "node:test";

import { daysBetween, getTodayAndNext } from "../app/utils/church-calendar";
import { yerevanDay } from "../app/utils/liturgy";

test("«Այսօր». դեկտեմբերի վերջ → հաջորդը հունվարին (տարվա սահմանը)", () => {
  const today = getTodayAndNext("2026-12-31");
  assert.equal(today.next?.day, "2027-01-05");
  assert.equal(today.next?.title, "Ճրագալույց Սուրբ Ծննդյան");
  assert.equal(today.next?.inDays, 5);
  assert.equal(today.fast, "Սուրբ Ծննդյան պահք");
});

test("«Այսօր». տոնի օր (Սուրբ Ծնունդ) և հաջորդը՝ առանց Մեռելոցի", () => {
  const today = getTodayAndNext("2027-01-06");
  assert.deepEqual(today.feasts, ["Սուրբ Ծնունդ և Աստվածահայտնություն"]);
  assert.equal(today.fast, null);
  assert.equal(today.next?.title, "Անվանակոչություն");
  assert.equal(today.next?.inDays, 7);
});

test("«Այսօր». պահքի օր (չորեքշաբթի) և սովորական օր", () => {
  assert.equal(getTodayAndNext("2026-12-02").fast, "Չորեքշաբթի");
  const plain = getTodayAndNext("2026-12-03");
  assert.equal(plain.fast, null);
  assert.deepEqual(plain.feasts, []);
  assert.ok(plain.next && plain.next.day > "2026-12-03");
});

test("«Այսօր». նահանջ տարի (փետրվարի 29)", () => {
  assert.equal(daysBetween("2028-02-28", "2028-03-01"), 2);
  assert.equal(daysBetween("2027-02-28", "2027-03-01"), 1);
  const today = getTodayAndNext("2028-02-29");
  assert.ok(today.next && today.next.day > "2028-02-29");
  assert.equal(today.next.inDays, daysBetween("2028-02-29", today.next.day));
});

test("«Այսօր». Երևանի ժամային գոտի (UTC+4)", () => {
  assert.equal(yerevanDay(Date.UTC(2026, 11, 31, 20, 30)), "2027-01-01");
  assert.equal(yerevanDay(Date.UTC(2026, 11, 31, 19, 30)), "2026-12-31");
});
