import assert from "node:assert/strict";
import test from "node:test";

import { computedFeasts, fastOn, fastPeriods, nearestSunday, plainDayLabel, todayLine, yearFeasts } from "../app/utils/church-calendar";

test("շարժական տոները՝ Զատկից (2026՝ ապրիլի 5)", () => {
  const feasts = computedFeasts(2026);
  const on = (title: string) => feasts.find((entry) => entry.title.startsWith(title))?.day;
  assert.equal(on("Սուրբ Զատիկ"), "2026-04-05");
  assert.equal(on("Ծաղկազարդ"), "2026-03-29");
  assert.equal(on("Համբարձում"), "2026-05-14");
  assert.equal(on("Հոգեգալուստ"), "2026-05-24");
  assert.equal(on("Պայծառակերպություն"), "2026-07-12");
});

test("Վերափոխումը և Խաչվերացը՝ ամենամոտ կիրակին", () => {
  assert.equal(nearestSunday(2026, 8, 15), "2026-08-16");
  assert.equal(nearestSunday(2026, 9, 14), "2026-09-13");
  assert.equal(new Date(`${nearestSunday(2027, 8, 15)}T00:00:00Z`).getUTCDay(), 0);
});

test("պահքի օրեր", () => {
  assert.equal(fastOn("2026-03-02"), "Մեծ պահք");          // Մեծ պահքի առաջին օրը
  assert.equal(fastOn("2026-04-08"), null);                 // չորեքշաբթի Զատկից հետո
  assert.equal(fastOn("2026-05-13"), null);                 // Համբարձումից (մայիսի 14) առաջ
  assert.equal(fastOn("2026-05-15"), "Ուրբաթ");             // Համբարձումից հետո, մինչև Հոգեգալուստ՝ պահք (տիրոջ որոշում, 2026-12-27)
  assert.equal(fastOn("2026-05-20"), "Չորեքշաբթի");
  assert.equal(fastOn("2026-06-03"), "Չորեքշաբթի");         // Հոգեգալուստից հետո
  for (const day of ["2026-08-19", "2026-08-21"]) assert.equal(fastOn(day), null, day); // Վերափոխման ինը օրը՝ մինչև տիրոջ պատասխանը
  assert.equal(fastOn("2026-08-26"), "Չորեքշաբթի");
  assert.equal(fastOn("2026-01-09"), null);                 // Ծննդից հետո ութ օր
  assert.equal(fastOn("2026-01-03"), "Սուրբ Ծննդյան պահք");
  assert.ok(fastPeriods(2026).every((period) => period.from <= period.to));
});

test("ձեռքով ուղղումները թաքցնում և ավելացնում են", () => {
  const overrides = [
    { id: 1, day: "2026-02-14", title: "Տյառնընդառաջ", kind: "feast" as const, hide: true },
    { id: 2, day: "2026-02-12", title: "Սուրբ Սարգիս", kind: "feast" as const, hide: false },
    { id: 3, day: "2026-06-03", title: "", kind: "fast" as const, hide: true },
  ];
  const feasts = yearFeasts(2026, overrides);
  assert.ok(!feasts.some((entry) => entry.title === "Տյառնընդառաջ"));
  assert.ok(feasts.some((entry) => entry.title === "Սուրբ Սարգիս" && entry.manual));
  assert.equal(todayLine("2026-06-03", overrides).fast, null);
  assert.deepEqual(todayLine("2026-04-05").feasts, ["Սուրբ Զատիկ (Հարություն)"]);
});

test("2026 թ. տոնացույցը համընկնում է Մայր Աթոռի ցանկի հետ", async () => {
  const feasts = computedFeasts(2026);
  const on = (title: string) => feasts.filter((entry) => entry.title.startsWith(title)).map((entry) => entry.day);
  const expected: Array<[string, string]> = [
    ["Անվանակոչություն", "2026-01-13"], ["Առաջավորաց պահքի Բարեկենդան", "2026-01-25"], ["Սուրբ Սարգիս", "2026-01-31"],
    ["Սուրբ Վարդանանց", "2026-02-12"], ["Բուն Բարեկենդան", "2026-02-15"], ["Սուրբ Գրիգոր Լուսավորչի մուտքը", "2026-03-21"],
    ["Երևման Սուրբ Խաչի", "2026-05-03"], ["Սուրբ Հռիփսիմյանց", "2026-06-01"], ["Սուրբ Գայանյանց", "2026-06-02"],
    ["Սուրբ Հովհաննես Կարապետ և Աթանագինես", "2026-06-04"], ["Սուրբ Գրիգոր Լուսավորչի ելքը", "2026-06-06"], ["Կաթողիկե", "2026-06-07"],
    ["Սուրբ Գրիգոր Լուսավորչի պահքի", "2026-06-14"], ["Սուրբ Գրիգոր Լուսավորչի նշխարների", "2026-06-20"], ["Սուրբ Թարգմանիչներ", "2026-06-25"],
    ["Վարդավառի պահքի", "2026-07-05"], ["Սուրբ Աստվածածնի պահքի", "2026-08-09"], ["Շողակաթի", "2026-08-15"],
    ["Սուրբ Խաչի պահքի", "2026-09-06"], ["Վարագա Սուրբ Խաչի Բարեկենդան", "2026-09-20"], ["Սուրբ Գևորգ", "2026-09-26"],
    ["Վարագա Սուրբ Խաչ", "2026-09-27"], ["Սուրբ Թարգմանիչ վարդապետներ", "2026-10-10"], ["Գյուտ Սուրբ Խաչի", "2026-10-25"],
    ["Սուրբ հրեշտակապետներ", "2026-11-07"], ["Հիսնակաց", "2026-11-15"], ["Սուրբ Թադեոս", "2026-11-28"],
    ["Սուրբ Հակոբի պահքի", "2026-12-06"], ["Սուրբ Հակոբ Մծբնա", "2026-12-12"],
  ];
  for (const [title, day] of expected) assert.ok(on(title).includes(day), `${title} ${day} ≠ ${on(title)}`);
});

test("Բարեկենդանը տոն չէ. պիտակը «Պահքի նախօրե» է", () => {
  const barekendans = computedFeasts(2026).filter((entry) => entry.title.includes("Բարեկենդան"));
  assert.ok(barekendans.length >= 9);
  for (const entry of barekendans) assert.equal(entry.kind, "barekendan", entry.title);
});

test("բոլոր տասը շաբաթապահքերը և Մեծ պահքը", () => {
  const periods = fastPeriods(2026);
  assert.equal(periods.length, 12);
  assert.equal(fastOn("2026-05-26"), "Եղիական պահք");
  assert.equal(fastOn("2026-11-17"), "Հիսնակաց պահք");
  assert.equal(fastOn("2026-12-08"), "Սուրբ Հակոբի պահք");
  assert.equal(fastOn("2026-09-22"), "Վարագա Սուրբ Խաչի պահք");
});

test("տոն չունեցող կիրակին «սովորական օր» չէ", () => {
  assert.equal(plainDayLabel("2026-12-20"), "Տերունի տոն");
  assert.equal(plainDayLabel("2026-12-21"), "Սովորական օր");
  assert.equal(plainDayLabel("2026-12-21", true), "սովորական օր");
});
