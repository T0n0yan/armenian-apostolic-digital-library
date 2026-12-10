import assert from "node:assert/strict";
import test from "node:test";

import { visitorPlace } from "../app/data/presence.server";
import { ARMENIA_REGIONS } from "../app/utils/armenia-regions";
import { AM_REGIONS, amRegionCode, cityName } from "../app/utils/visitor-geo";

test("Cloudflare-ի տեղից պահվում է միայն երկիր, մարզ, քաղաք և կլորացված կետ", () => {
  const place = visitorPlace({ country: "AM", regionCode: "SH", region: "Shirak", city: "Gyumri", latitude: "40.78942", longitude: "43.84753" });
  assert.deepEqual(place, { country: "AM", regionCode: "SH", region: "Shirak", city: "Gyumri", latitude: 40.79, longitude: 43.85 });
});

test("Մարզի կոդը՝ անունից, եթե կոդ չկա", () => {
  assert.equal(amRegionCode(null, "Vayots Dzor Province"), "VD");
  assert.equal(amRegionCode("AM-KT", null), "KT");
  assert.equal(amRegionCode(undefined, "Unknown"), null);
});

test("Անհայտ երկիր (Tor, XX)՝ տեղ չի պահվում", () => {
  assert.equal(visitorPlace({ country: "T1", city: "X", latitude: "1", longitude: "1" }).city, null);
  assert.equal(visitorPlace(undefined).country, null);
});

test("Բոլոր 11 մարզերի սահմանները կան", () => {
  assert.deepEqual(Object.keys(ARMENIA_REGIONS).sort(), Object.keys(AM_REGIONS).sort());
  assert.equal(cityName("Gyumri", "AM"), "Գյումրի");
  assert.equal(cityName("Paris", "FR"), "Paris");
});
