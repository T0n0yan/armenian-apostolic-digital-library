import assert from "node:assert/strict";
import test from "node:test";

import { detailParts } from "../app/church-v3/detail-parts";
import { addMiss, nextMidnight, type Misses } from "../app/utils/search-misses";
import type { GuideMore } from "../app/utils/guide-more";
import type { GuideBlock } from "../app/utils/guides";
import { hashId } from "../app/utils/hash-id";
import { cutAtWord, pageTitle } from "../app/utils/seo";
import { changesChurch, isChurchPage } from "../workers/app/church-pages";

const block = { id: "baptism", title: "Մկրտություն", text: "Կարճ։", prepare: "Պատրաստվել։", steps: "Քայլեր։", why: "Ինչու։" } as unknown as GuideBlock;
const more = (...titles: string[]) => ({ sections: titles.map((title) => ({ title, text: "Երկար։" })) }) as unknown as GuideMore;

test("խորհրդի էջում նույն հարցը երկու անգամ չի գրվում", () => {
  const full = detailParts(block, more("Ի՞նչ է խորհուրդը", "Պայմանները", "Ինչպե՞ս է կատարվում", "Ինչո՞ւ է պետք"));
  assert.deepEqual(full.map((part) => "own" in part), [false, false, false, false], "կա երկարը՝ կարճը չի երևում");
  const short = detailParts(block, more("Քավորը"));
  assert.deepEqual(short.map((part) => part.id), ["text", "prepare", "steps", "part-0", "why"]);
});

test("վնասված #հղումը սխալ չի տալիս", () => {
  assert.equal(hashId("#%"), "%");
  assert.equal(hashId("#%D5%A1"), "ա");
});

test("Google-ի վերնագիրն ու նկարագրությունը կարճ են և բառի կեսից չեն կտրվում", () => {
  const long = "Մկրտությունը քրիստոնեական կյանքի դուռն է, որով մարդը մտնում է Եկեղեցի։ ".repeat(5);
  assert.ok(cutAtWord(long).length <= 160);
  assert.match(cutAtWord(long), /[։…]$/u);
  assert.equal(cutAtWord("Կարճ  տեքստ։"), "Կարճ տեքստ։");
  assert.ok(pageTitle("Ծննդյան քառասունք (մոր և մանկան օրհնություն)", "Կարգեր և վարքեր").length <= 65);
});

test("չգտնված բառերը. նույնը մեկ անգամ է պահվում, բազա՝ Երևանի կեսգիշերին", () => {
  const day: Misses = {};
  assert.equal(addMiss(day, "Պողոս", "church").fresh, true);
  assert.equal(addMiss(day, "  պողոս ", "church").fresh, false, "նույն բառն է");
  assert.equal(addMiss(day, "Պետրոս", "church").fresh, true);
  assert.equal(addMiss(day, "ա", "church").fresh, false, "մեկ տառը բառ չէ");
  assert.deepEqual(Object.values(day), [2, 1]);
  for (let at = 0; at < 600; at++) addMiss(day, `բառ${at}`, "library");
  assert.equal(Object.keys(day).length, 500, "օրվա սահմանը");
  assert.equal(addMiss({}, "__proto__", "church").fresh, true);
  assert.equal(nextMidnight(Date.parse("2026-12-23T19:59:00Z")), Date.parse("2026-12-23T20:00:00Z"));
  assert.equal(nextMidnight(Date.parse("2026-12-23T20:00:00Z")), Date.parse("2026-12-24T20:00:00Z"));
});

test("պահոց. հրապարակված էջերը՝ այո, սևագիրը՝ ոչ. տիրոջ գրառումը թարմացնում է", () => {
  for (const page of ["/church", "/church/sacraments/baptism", "/api/church-v3-topic"]) assert.equal(isChurchPage(page), true, page);
  for (const page of ["/church/preview/rites", "/church/v3", "/churches", "/admin/texts"]) assert.equal(isChurchPage(page), false, page);
  const ask = (method: string, path: string) => changesChurch(new Request(`https://library.test${path}`, { method }));
  assert.equal(ask("POST", "/admin/texts/section:rites.data"), true);
  assert.equal(ask("POST", "/admin/calendar"), true);
  assert.equal(ask("GET", "/admin/texts"), false);
  assert.equal(ask("POST", "/admin/places"), false);
});

// Ինչ է անում այս ֆայլը. ստուգում է «Կարգեր և վարքեր»-ի փոքր կանոնները՝ կրկնություն, հղումներ, վերնագրեր, չգտնված բառեր, պահոց։
