import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { computeHotspots, insidePolygon, polygonOf, type Pt } from "../app/church3d/model";
import { TEMPLATES } from "../app/church3d/templates";
import { NIGHT_LAMPS } from "../app/church3d/night-lamps";
import { detour } from "../app/church3d/room/detour";
import { OWN_ROOMS } from "../app/church3d/room/narekatsi";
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
    const model = OWN_ROOMS[room!.model]?.model ?? TEMPLATES.find((item) => item.id === room!.model);
    assert.ok(model, id);
    const spots = new Set(computeHotspots(model).map((spot) => spot.id));
    for (const part of room!.parts) assert.ok(spots.has(INSIDE[part]), `${id}: ${part}`);
  }
});

test("Պատրաստի ներսը՝ մինչև 1 ՄԲ, ամեն նյութ հայտնի է, սրբապատկերները տեղում են", () => {
  const known = ["stone", "plain", "smooth", "floor", "planks", "wood", "cloth", "glass", "glow", "curtain", "rug-runner", "rug-red", "rug-navy", "rug-light"];
  for (const [id, { pictures }] of Object.entries(OWN_ROOMS)) {
    const file = readFileSync(`app/church3d/rooms/${id}.glb`);
    assert.ok(file.length < 1024 * 1024, `${id}: ${file.length}`);
    const doc = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12))) as { materials: { name: string }[]; nodes: { name?: string }[]; scenes: { extras: { flames: number[][]; bulbs: number[][] } }[] };
    for (const { name } of doc.materials) assert.ok(name.startsWith("pic-") ? existsSync(`public${pictures}/${name.slice(4)}.webp`) : known.includes(name), name);
    for (const part of ["body-", "top-", "cut-"]) assert.ok(doc.nodes.some((node) => node.name?.startsWith(part)), part);
    assert.ok(doc.scenes[0].extras.flames.length > 20 && doc.scenes[0].extras.bulbs.length === 28);
  }
});

test("Պատրաստի ներսում սկզբնական տեսքը և պարագաների մոտենալու տեղերը քայլելու տեղում են", () => {
  for (const [id, { model, enter }] of Object.entries(OWN_ROOMS)) {
    const free = (x: number, z: number) => model.rooms.some((room) => insidePolygon(polygonOf(room.outline), x, z));
    assert.ok(free(enter[0][0], enter[0][2]), id);
    for (const { type, at, rot = 0 } of model.items) {
      const [dx, dz] = [Math.sin((rot * Math.PI) / 180), Math.cos((rot * Math.PI) / 180)];
      assert.ok([1, 1.5, 2, 2.5].some((d) => free(at[0] + dx * d, at[1] + dz * d)), `${id}: ${type} ${at}`);
    }
  }
});

test("Սյունը ճանապարհին է՝ շրջանցում ենք, ուղիղ բաց ճանապարհին կանգառ չկա", () => {
  const { blocks, stops } = OWN_ROOMS.narekatsi, go = (from: Pt, to: Pt) => { const way: Pt[] = []; for (let at: Pt | null = from; at && way.length < 9; ) { at = detour(at, to, blocks, stops); if (at) way.push(at); } return way; };
  assert.deepEqual(go([0, 6], [0, -1]), []);
  for (const to of [[-4.4, -0.5], [4.9, -4.5], [-5, 6.5], [0, 9]] as Pt[]) for (const from of [[0, 6.9], [5, 0], [-5, 4]] as Pt[]) assert.ok(go(from, to).length < 4, `${from} → ${to}`);
  assert.ok(go([0, 6.9], [-4.4, -0.5]).length > 0);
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
