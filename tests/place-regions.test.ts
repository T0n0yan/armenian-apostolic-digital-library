import assert from "node:assert/strict";
import test from "node:test";

import { regionFor } from "../app/data/place-intake.server";
import { regionAt } from "../app/utils/region-report";
import { composeRegion, normalizeRegion, regionCodeOf, splitRegion } from "../app/utils/place-regions";

// Նույնը, ինչ places.server.ts-ի placeRegion-ը (այն ներմուծում է Worker-ի տիպեր)։
const placeRegion = (raw: string, latitude: number, longitude: number) => normalizeRegion(raw, regionAt(latitude, longitude));

// Առինջ (Կոտայքի մարզ)
const ARINJ = { latitude: 40.2346, longitude: 44.5722 };

test("«Գ. Առինջ»-ը մարզ չէ. կոորդինատից դառնում է Կոտայքի մարզ", () => {
  assert.equal(splitRegion("Գ. Առինջ").code, null);
  assert.equal(normalizeRegion("Գ. Առինջ"), "");
  assert.equal(placeRegion("Գ. Առինջ", ARINJ.latitude, ARINJ.longitude), "Կոտայքի մարզ, Առինջ");
});

test("մարզի տարբեր գրությունները բերվում են մեկ անվան", () => {
  assert.equal(regionCodeOf("Կոտայքի մարզ"), "KT");
  assert.equal(regionCodeOf("Կոտայք"), "KT");
  assert.equal(regionCodeOf("Kotayk Province"), "KT");
  assert.equal(regionCodeOf("AM-KT"), "KT");
  assert.equal(regionCodeOf("Լոռի"), "LO");
  assert.equal(regionCodeOf("ք. Երևան"), "ER");
  assert.equal(regionCodeOf("Շիրակամուտ"), null);
  assert.equal(normalizeRegion("Վայոց ձոր, գ. Արենի"), "Վայոց ձորի մարզ, Արենի");
  assert.equal(normalizeRegion("Առինջ, Կոտայք"), "Կոտայքի մարզ, Առինջ");
  assert.equal(normalizeRegion("Երևան, Երևան"), "Երևան");
});

test("ընտրված մարզը գերակա է կոորդինատից", () => {
  assert.equal(composeRegion("AV", "Վաղարշապատ"), "Արմավիրի մարզ, Վաղարշապատ");
  assert.equal(composeRegion("XX", "Վաղարշապատ"), "");
  assert.equal(placeRegion("Արմավիրի մարզ, Վաղարշապատ", ARINJ.latitude, ARINJ.longitude), "Արմավիրի մարզ, Վաղարշապատ");
});

test("reverse geocoding-ի պատասխանը բերվում է 11 մարզերից մեկին", async () => {
  const answer = (address: Record<string, string>) => (async () => new Response(JSON.stringify({ address }))) as unknown as typeof fetch;
  assert.equal(await regionFor(ARINJ, answer({ state: "Կոտայքի մարզ", village: "Առինջ" })), "Կոտայքի մարզ, Առինջ");
  assert.equal(await regionFor(ARINJ, answer({ state: "Kotayk Province", village: "Arinj" })), "Կոտայքի մարզ, Arinj");
  // Մարզ չկա պատասխանում՝ կոորդինատից։
  assert.equal(await regionFor(ARINJ, answer({ village: "Գ. Առինջ" })), "Կոտայքի մարզ, Առինջ");
  assert.equal(await regionFor(ARINJ, (async () => { throw new Error("offline"); }) as unknown as typeof fetch), "Կոտայքի մարզ");
});
