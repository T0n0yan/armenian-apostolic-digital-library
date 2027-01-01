import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { bibleLinks, checkReadings, dailyMessage, nextDailySend, parseReadingLine } from "../app/utils/daily-readings";

const sql = readFileSync(new URL("../migrations/0161_daily_readings.sql", import.meta.url), "utf8").replaceAll("'||char(59)||'", ";");
const rows = [...sql.matchAll(/^\('(\d{4}-\d\d-\d\d)','((?:[^']|'')*)','((?:[^']|'')*)','((?:[^']|'')*)'\)/gmu)]
  .map(([, day, name, readings, note]) => ({ day, name, title: "", readings, note }));
const none = { feasts: [], fast: null };

test("բազայում 2027–2036-ի բոլոր օրերն են, և ամեն տող կարդացվում է", () => {
  assert.equal(rows.length, 3653);
  assert.equal(new Set(rows.map((row) => row.day)).size, 3653);
  assert.equal(rows[0].day, "2027-01-01");
  assert.equal(rows.at(-1)?.day, "2036-12-31");
  for (const row of rows) {
    assert.ok(row.name, row.day);
    for (const line of row.readings.split("\n").filter(Boolean)) assert.ok(parseReadingLine(line), `${row.day}: ${line}`);
  }
});

test("ամեն օրվա հաղորդագրությունը տեղավորվում է Telegram-ի սահմանում", () => {
  for (const row of rows) {
    const visible = dailyMessage(row.day, row, none).replace(/<[^>]+>/gu, "");
    assert.ok(visible.length < 4096, `${row.day}: ${visible.length}`);
  }
});

test("2027 թ. հունվարի 1-ը և 2-ը համընկնում են տիրոջ ստուգածի հետ", () => {
  assert.equal(rows[0].readings, "# Ճաշու ժամ\nԵբրայեցիներին 13.10-16\nԱվետարան ըստ Ղուկասի 21.34-38");
  const text = dailyMessage(rows[1].day, rows[1], none);
  assert.match(text, /^📖 <b>2 ՀՈՒՆՎԱՐԻ, 2027<\/b>\nՇաբաթ\n/u);
  assert.ok(text.includes(`– <a href="https://www.bible.com/bible/2860/PRO.11.2-11">Առակներ 11.2–11</a>`));
  assert.ok(!text.includes("Ճաշու ժամ"), "մեկ ժամերգության դեպքում վերնագիր չկա");
});

test("հղումներ. մեկ գլուխ, երկու գլուխ, մեկ համար, գրաբար համար, Եսթեր", () => {
  const urls = (code: string, span: string) => bibleLinks(code, span).map((link) => link.url.replace("https://www.bible.com/bible/2860/", ""));
  assert.deepEqual(urls("LUK", "21.34-38"), ["LUK.21.34-38"]);
  assert.deepEqual(urls("HEB", "7.26-8.13"), ["HEB.7", "HEB.8"]);
  assert.deepEqual(urls("ISA", "61.9"), ["ISA.61.9"]);
  assert.deepEqual(urls("SNG", "9.1-6*"), []);
  assert.deepEqual(urls("ESG", "4.17-20"), ["ESG.1"]);
});

test("տիրոջ գրածը ստուգվում է, սխալ տողը ցույց է տրվում", () => {
  assert.deepEqual(checkReadings(" Եսայի 4.2–6 \n\n# Ճաշու ժամ"), { text: "Եսայի 4.2-6\n# Ճաշու ժամ", wrong: null });
  assert.equal(checkReadings("Եսայի 4.2-6\nԱնհայտ 1.1").wrong, "Անհայտ 1.1");
  assert.equal(checkReadings("Եսայի 4").wrong, "Եսայի 4");
});

test("առանց ընթերցման օր, բազայում չեղած օր, չհամեմատված տարի, վտանգավոր նշաններ", () => {
  const empty = rows.find((row) => row.day === "2027-01-18");
  assert.ok(empty && dailyMessage(empty.day, empty, none).includes("ընթերցում նշանակված չէ"));
  assert.ok(dailyMessage("2040-01-01", null, none).includes("բազայում չկա"));
  assert.ok(dailyMessage("2028-05-05", { ...rows[0], day: "2028-05-05" }, none).includes("2028 թ. ցանկը դեռ չի համեմատվել"));
  assert.ok(dailyMessage("2027-01-01", { ...rows[0], title: "<b>&" }, none).includes("&lt;b&gt;&amp;"));
});

test("23:00 Երևան. գնում է վաղվա օրը, տարվա սահմանին էլ", () => {
  const next = (now: string) => { const { at, day } = nextDailySend(Date.parse(now)); return [new Date(at).toISOString(), day]; };
  assert.deepEqual(next("2027-01-01T18:59:00Z"), ["2027-01-01T19:00:00.000Z", "2027-01-02"]);
  assert.deepEqual(next("2027-01-01T19:00:00Z"), ["2027-01-02T19:00:00.000Z", "2027-01-03"]);
  assert.deepEqual(next("2027-12-31T10:00:00Z"), ["2027-12-31T19:00:00.000Z", "2028-01-01"]);
});

// Ինչ է անում այս ֆայլը. ստուգում է օրվա ընթերցումների տվյալները (migration 0161), հաղորդագրությունը, հղումները և 23:00-ի հաշվարկը։
