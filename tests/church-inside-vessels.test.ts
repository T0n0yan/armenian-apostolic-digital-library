import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import test from "node:test";
import { TEMPLATES } from "../app/church3d/templates";
import { INSIDE_MODEL } from "../app/church3d/types";
import { furnish, vesselSpots } from "../app/church3d/vessel-places";

const inside = TEMPLATES.find((item) => item.id === INSIDE_MODEL)!;
const { model, places } = furnish(inside);

test("Ներսում պարզ պարագաների տեղը մեր մոդելներն են, մյուս պարագաները մնում են", () => {
  assert.deepEqual([...new Set(places.map((place) => place.vessel))].sort(), ["aghavni", "ashtanak", "burvar", "grakal", "kshots", "skih2"]);
  assert.equal(model.items.length + places.length - 1, inside.items.length); // -1՝ աղավնին, որը պարզ տարբերակ չուներ
  for (const type of ["altar", "gospel", "font", "chandelier"]) assert.ok(model.items.some((item) => item.type === type), type);
});

test("Ամեն մոդել իր ֆայլն ունի, և բոլորը միասին թեթև են (մինչև 600 ԿԲ)", () => {
  const files = [...new Set(places.map((place) => `app/church3d/vessels/${place.vessel}.glb`))];
  for (const file of files) assert.ok(existsSync(file), file);
  assert.ok(files.reduce((sum, file) => sum + statSync(file).size, 0) < 600 * 1024);
});

test("Կետ ունի միայն բացատրություն ունեցող առարկան, և կետերի id-ները չեն կրկնվում", () => {
  assert.equal(vesselSpots(inside, places, () => undefined).length, 0);
  const ids = vesselSpots(inside, places, (id) => id).map((spot) => spot.id);
  assert.equal(ids.length, places.length);
  assert.equal(new Set(ids).size, ids.length);
});

// Ինչ է անում այս ֆայլը. ստուգում է սպասքի տեղերն ու ֆայլերը եկեղեցու ներսում (app/church3d/vessel-places.ts)։
