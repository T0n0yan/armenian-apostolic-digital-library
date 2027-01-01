import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import CARDS from "../app/data/place-cards.json";
import { placeMeta } from "../app/utils/place-meta";
import { needsMapCard, placeCard, placeLink } from "../app/utils/place-share";
import { mapCardElement, nameSize } from "../scripts/place-cards/map-card";

const noon = new Date("2026-12-26T09:00:00Z"), evening = new Date("2026-12-26T17:00:00Z");
const cards: Record<string, { name: string; region: string; photo?: string }> = CARDS;
const place = (id: string) => ({ id, name: cards[id].name, region: cards[id].region, photos: cards[id].photo ? [cards[id].photo!] : [] });

test("Հղումը պահում է ցերեկը կամ գիշերը միայն քարտ ունեցող սրբավայրի համար", () => {
  const khor = { id: "khor-virap", cover: "a.webp" };
  assert.equal(placeLink(khor, noon), "/places/khor-virap?t=day");
  assert.equal(placeLink(khor, evening), "/places/khor-virap?t=night");
  assert.equal(placeLink({ id: "aruchi-vank", cover: null }, evening), "/places/aruchi-vank?t=night");
  assert.equal(placeLink({ id: "tatevi", cover: "a.webp" }, noon), "/places/tatevi");
  assert.equal(placeLink({ id: "constructor", cover: "a.webp" }, noon), "/places/constructor");
});

test("Լուսանկար չունեցողը ստանում է քարտեզով քարտ, լուսանկարը դնելուց հետո՝ ոչ", () => {
  const aruch = { id: "aruchi-vank", name: "Առուճի վանք", region: "Արագածոտնի մարզ, Արուճ", updatedAt: "2026-12-30T10:20:30.123Z" };
  assert.ok(needsMapCard(aruch, null));
  assert.equal(placeCard({ ...aruch, photos: [] }, "?t=night", "https://x")?.image, "https://x/og/card/places/aruchi-vank-night?v=20261230102030");
  assert.equal(needsMapCard(aruch, "a.webp"), false);
  assert.equal(placeCard({ ...aruch, photos: ["a.webp"] }, "?t=night"), null);
  assert.equal(needsMapCard(place("tegher"), null), false);
});

test("Քարտեզով քարտը. երկար անունը փոքրանում է, հասցեից մնում են մարզն ու բնակավայրը", () => {
  assert.ok(nameSize("Առուճի վանք") >= 68);
  assert.ok(nameSize("Հերոս Գոռ Աբազյանի և Հերոս Արտակ Հակոբջանյանի հուշակոթող") < 60);
  const spot = { id: "a", latitude: 40.3, longitude: 43.9 };
  const card = JSON.stringify(mapCardElement({ ...spot, name: "Առուճի վանք", region: "Արագածոտնի մարզ, Արուճ, գետի ափ", night: true }, [spot]));
  assert.ok(card.includes('"Արագածոտնի մարզ, Արուճ"'));
});

test("Ամեն քարտ ունի իր երկու նկարը", () => {
  assert.equal(Object.keys(cards).length, 20);
  for (const id of Object.keys(cards)) for (const time of ["day", "night"]) {
    assert.ok(existsSync(`public/og/places/${id}-${time}.jpg`), `${id}-${time}`);
    assert.equal(placeCard(place(id), `?t=${time}`, "https://x")?.image.split("?")[0], `https://x/og/places/${id}-${time}.jpg`);
  }
});

test("Լուսանկարով քարտը չի երևում, երբ փոխվել է անունը, տեղը կամ առաջին նկարը", () => {
  const khor = place("khor-virap");
  assert.ok(placeCard(khor, "", "", noon));
  assert.equal(placeCard({ ...khor, name: "Նոր անուն" }, ""), null);
  assert.equal(placeCard({ ...khor, region: "Երևան" }, ""), null);
  assert.equal(placeCard({ ...khor, photos: ["places/khor-virap/new.webp", ...khor.photos] }, ""), null);
});

test("Էջի meta-ն ցույց է տալիս քարտը, իսկ որոնիչի հասցեն մնում է նույնը", () => {
  const data = { place: { ...place("khor-virap"), kind: "church", description: "", latitude: 39.8, longitude: 44.5 }, origin: "https://apostolic.am", photoSizes: {} };
  const meta = placeMeta(data as unknown as Parameters<typeof placeMeta>[0], "?t=night") as unknown as Record<string, string>[];
  const property = (name: string) => meta.filter((tag) => tag.property === name).map((tag) => tag.content);
  assert.match(property("og:image")[0], /\/og\/places\/khor-virap-night\.jpg/u);
  assert.deepEqual(property("og:image:width"), ["1200"]);
  assert.equal(property("og:url")[0], "https://apostolic.am/places/khor-virap?t=night");
  assert.equal(meta.find((tag) => tag.rel === "canonical")?.href, "https://apostolic.am/places/khor-virap");
});

// Ինչ է անում այս ֆայլը. ստուգում է սրբավայրերի հղումներն ու քարտերը (app/utils/place-share.ts, place-meta.ts, scripts/place-cards/map-card.ts)։
