import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { computeHotspots } from "../app/church3d/model";
import { TEMPLATES } from "../app/church3d/templates";
import { NIGHT_LAMPS } from "../app/church3d/night-lamps";
import { CHURCH_TYPES, INSIDE_MODEL, INSIDE_PARTS } from "../app/church3d/types";

/** Նույն կապը, ինչ inside-stage.tsx-ի INSIDE_SPOT-ը (այն .tsx է և բեռնում է React)։ */
const INSIDE = { altar: "khoran", bema: "bem", curtain: "varaguyr", dask: "das", atyan: "atyan", nave: "nav", sacristy: "avandatun", font: "avazan", dome: "gmbet", narthex: "gavit" } as Record<string, string>;

test("Ամեն եկեղեցի ունի դրսի մոդել", () => {
  for (const church of CHURCH_TYPES) assert.ok(existsSync(`app/church3d/models/${church.id}.glb`), church.id);
});

test("Ամեն եկեղեցի գիշերը լուսավորված է, և լամպերը չեն անցնում shader-ի սահմանը", () => {
  const most = Number(/const MOST = (\d+)/u.exec(readFileSync("app/church3d/night.ts", "utf8"))?.[1]);
  for (const { id } of CHURCH_TYPES) {
    const count = (NIGHT_LAMPS[id] ?? []).reduce((sum, row) => sum + row.a.length * (row.u?.length ?? 1), 0);
    assert.ok(count > 0 && count <= most, `${id}: ${count}`);
  }
});

test("Ներսի ցանկի ամեն մասը երևում է ընդհանուր մոդելի վրա", () => {
  const model = TEMPLATES.find((item) => item.id === INSIDE_MODEL);
  assert.ok(model);
  const spots = new Set(computeHotspots(model).map((spot) => spot.id));
  for (const part of INSIDE_PARTS) assert.ok(spots.has(INSIDE[part]), part);
});

test("Իր ներսն ունեցող եկեղեցու ամեն մասը երևում է իր մոդելի վրա", () => {
  const own = CHURCH_TYPES.filter((church) => church.room);
  assert.deepEqual(own.map((church) => church.id), ["etchmiadzin", "narekatsi"]);
  for (const { id, room } of own) {
    const model = TEMPLATES.find((item) => item.id === room!.model);
    assert.ok(model, id);
    const spots = new Set(computeHotspots(model).map((spot) => spot.id));
    for (const part of room!.parts) assert.ok(spots.has(INSIDE[part]), `${id}: ${part}`);
  }
});

test("Դրսի մոդելները թեթևացված են (scripts/church3d/slim.py)", () => {
  for (const church of CHURCH_TYPES) {
    const file = readFileSync(`app/church3d/models/${church.id}.glb`);
    assert.ok(file.length < 220_000, `${church.id}: ${file.length}`);
    const doc = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12))) as { meshes: { primitives: { attributes: object }[] }[] };
    for (const mesh of doc.meshes) for (const part of mesh.primitives) assert.deepEqual(Object.keys(part.attributes), ["POSITION"], church.id);
  }
});

// Ինչ է անում այս ֆայլը. ստուգում է «Եկեղեցու կառուցվածքը» էջի եկեղեցիների և ներսի մասերի ցանկը (app/church3d/types.ts)։
