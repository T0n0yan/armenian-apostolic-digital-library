import assert from "node:assert/strict";
import test from "node:test";

import { regionFor, resolvePlaceRegion } from "../app/data/place-intake.server";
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

// Իրական դեպքը. ընթերցողը գրել էր «Գ. Առինջ», կետը Nominatim-ը «Երևան, Ավան» է համարում։
const PIN = { latitude: 40.21217, longitude: 44.57768 };
const yerevan = (async () => Response.json({ address: { city: "Երևան", suburb: "Ավան" } })) as unknown as typeof fetch;
function fakeDb(regions: Record<string, string>) {
  const statement = (sql: string, values: unknown[] = []) => ({
    bind: (...next: unknown[]) => statement(sql, next),
    first: async () => (sql.includes("WHERE id = ?") && regions[String(values[0])] !== undefined ? { region: regions[String(values[0])] } : null),
    all: async () => ({ results: Object.values(regions).filter((region) => region.includes(String(values[0]))).map((region) => ({ region })) }),
  });
  return { prepare: (sql: string) => statement(sql) } as unknown as D1Database;
}

test("լրացման ժամանակ մարզ չընտրվեց՝ մնում է տեղի եղած մարզը, ոչ թե geocoding-ի «Երևան»-ը", async () => {
  const db = fakeDb({ "surb-hovhannes-ekeghetsi-arinj": "Կոտայքի մարզ, Առինջ" });
  assert.equal(await resolvePlaceRegion(db, { regionCode: "", settlement: "" }, PIN, "surb-hovhannes-ekeghetsi-arinj", yerevan), "Կոտայքի մարզ, Առինջ");
  assert.equal(await resolvePlaceRegion(db, { regionCode: "", settlement: "Առինջ" }, PIN, "surb-hovhannes-ekeghetsi-arinj", yerevan), "Կոտայքի մարզ, Առինջ");
  // Ընտրված մարզը գերակա է։
  assert.equal(await resolvePlaceRegion(db, { regionCode: "ER", settlement: "Ավան" }, PIN, "surb-hovhannes-ekeghetsi-arinj", yerevan), "Երևան, Ավան");
});

test("նոր տեղ. քարտեզում արդեն եղած բնակավայրի մարզը գերակա է geocoding-ից, մնացածը՝ քարտեզով", async () => {
  const db = fakeDb({ a: "Կոտայքի մարզ, Առինջ", b: "Արագածոտնի մարզ, Զարինջա" });
  assert.equal(await resolvePlaceRegion(db, { regionCode: "", settlement: "Առինջ" }, PIN, null, yerevan), "Կոտայքի մարզ, Առինջ");
  // Անծանոթ բնակավայր և մարզ չկա՝ քարտեզով (geocoding)։
  assert.equal(await resolvePlaceRegion(db, { regionCode: "", settlement: "" }, PIN, null, yerevan), "Երևան");
  // Նույն անունով բնակավայր երկու մարզում՝ չի գուշակում։
  const twice = fakeDb({ a: "Կոտայքի մարզ, Նոր գյուղ", b: "Լոռու մարզ, Նոր գյուղ" });
  assert.equal(await resolvePlaceRegion(twice, { regionCode: "", settlement: "Նոր գյուղ" }, PIN, null, yerevan), "Երևան, Նոր գյուղ");
});
