import assert from "node:assert/strict";
import test from "node:test";

import { visitorPlace } from "../app/data/presence.server";
import { ARMENIA_REGIONS } from "../app/utils/armenia-regions";
import { regionAt } from "../app/utils/region-report";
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

test("Կետից մարզը (հեռախոսում)", () => {
  assert.equal(regionAt(40.1811, 44.5136), "ER"); // Երևան
  assert.equal(regionAt(40.1557, 44.0372), "AV"); // Արմավիր քաղաք
  assert.equal(regionAt(40.7894, 43.8475), "SH"); // Գյումրի
  assert.equal(regionAt(39.2077, 46.4057), "SU"); // Կապան
  assert.equal(regionAt(48.8566, 2.3522), null); // Փարիզ
});

test("Բոլոր 11 մարզերի սահմանները կան", () => {
  assert.deepEqual(Object.keys(ARMENIA_REGIONS).sort(), Object.keys(AM_REGIONS).sort());
  assert.equal(cityName("Gyumri", "AM"), "Գյումրի");
  assert.equal(cityName("Paris", "FR"), "Paris");
});
