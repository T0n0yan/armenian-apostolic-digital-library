import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { churchCard, churchLink, sharedChurch } from "../app/church3d/share";
import { CHURCH_TYPES } from "../app/church3d/types";

// Երևանում ձմռանը արևը մայր է մտնում մոտ 16:35-ին, ամռանը՝ մոտ 20:35-ին (UTC+4)
const winterNoon = new Date("2026-12-26T09:00:00Z"), winterEvening = new Date("2026-12-26T14:00:00Z"), summerEvening = new Date("2027-06-21T14:00:00Z");

test("Ցերեկն ուղարկածը ցերեկային քարտով է, մայրամուտից հետո՝ գիշերային", () => {
  assert.equal(churchLink("gayane", winterNoon), "/church/structure?church=gayane&t=day");
  assert.equal(churchLink("gayane", winterEvening), "/church/structure?church=gayane&t=night");
  assert.equal(churchLink("gayane", summerEvening), "/church/structure?church=gayane&t=day");
});

test("Ուղարկված հղման քարտը հետո չի փոխվում, առանց ժամի հղումինը՝ հիմիկվա ժամով է", () => {
  assert.match(churchCard("?church=gayane&t=night", "https://x", winterNoon)!.image, /^https:\/\/x\/og\/churches\/gayane-night\.jpg/u);
  assert.match(churchCard("?church=gayane", "", winterEvening)!.image, /gayane-night/u);
  assert.match(churchCard("?church=gayane&t=x", "", winterNoon)!.image, /gayane-day/u);
});

test("Ամեն եկեղեցի ունի երկու քարտ, անծանոթ անունը՝ ոչ մի", () => {
  for (const { id } of CHURCH_TYPES) for (const time of ["day", "night"]) assert.ok(existsSync(`public/og/churches/${id}-${time}.jpg`), `${id}-${time}`);
  assert.equal(churchCard("?church=../../x"), null);
  assert.equal(sharedChurch(""), undefined);
  assert.equal(sharedChurch("?church=hripsime&t=day"), "hripsime");
});

// Ինչ է անում այս ֆայլը. ստուգում է եկեղեցիների հղումներն ու քարտերը (app/church3d/share.ts)։
