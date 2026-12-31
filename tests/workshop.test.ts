import assert from "node:assert/strict";
import test from "node:test";
import { BoxGeometry, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { everySide, mirror, row } from "../app/workshop/copies";
import { groundOf } from "../app/workshop/ground";
import { add, limit, moveBy, remove, resize, turnTo } from "../app/workshop/place";
import { readPath } from "../tools/workshop/server/path.mjs";
import { pack, unpack } from "../app/workshop/pack";
import { SAMPLES } from "../app/workshop/samples";
import { build, holesOf } from "../app/workshop/shapes";
import { ITEMS } from "../app/workshop/catalog";
import { slide, wallAt } from "../app/workshop/snap";
import type { Part } from "../app/workshop/types";

const near = (a: number, b: number, text = "") => assert.ok(Math.abs(a - b) < 1e-6, `${text} ${a} ≠ ${b}`);
const house = () => { const wall = add([], "out", "wall", 0); const roof = add(wall.parts, "out", "gable", 0, wall.id); const win = add(roof.parts, "out", "window", 90, wall.id); return { parts: win.parts, wall: wall.id, roof: roof.id, win: win.id }; };
const get = (parts: readonly Part[], id: string) => parts.find((part) => part.id === id)!;

test("ամեն մաս կառուցվում է, և թվերը ճիշտ են", () => {
  for (const item of ITEMS) {
    const pieces = build({ id: "x", type: item.type, space: item.space, at: [0, 0, 0], rot: 0, size: item.size, look: item.look, look2: item.look2, count: item.count?.[1] });
    assert.ok(pieces.length, item.type);
    for (const { geometry } of pieces) assert.ok([...geometry.attributes.position.array].every(Number.isFinite), item.type);
  }
});

test("տանիքը նստում է պատին, պատուհանը՝ այն կողմին, որ մարդը տեսնում է", () => {
  const { parts, wall, roof, win } = house(), body = get(parts, wall);
  near(get(parts, roof).at[1], body.size[1]);
  near(get(parts, win).at[0], body.size[0] / 2);
  near(get(parts, win).rot, 90);
  assert.equal(holesOf(body, parts.filter((part) => part.on === wall)).cut.has(win), true);
});

test("պատը փոխելիս տանիքն ու պատուհանը հետևում են", () => {
  const { parts, wall, roof, win } = house();
  const wide = resize(parts, wall, [10, 8, 12]);
  near(get(wide, roof).at[1], 8); near(get(wide, roof).size[0], 10.8); near(get(wide, win).at[0], 5);
  const moved = moveBy(wide, wall, 3, 0, 1);
  near(get(moved, win).at[0], 8); near(get(moved, roof).at[2], 1);
  const turned = turnTo(moved, wall, 90);
  near(get(turned, win).at[0], 3); near(get(turned, win).at[2], -4); near(get(turned, win).rot, 180);
  assert.equal(holesOf(get(turned, wall), turned.filter((part) => part.on === wall)).cut.has(win), true);
  assert.equal(remove(parts, wall).length, 0);
});

test("հայելի, շարք, բոլոր կողմերում", () => {
  const { parts, wall, win } = house(), both = mirror(parts, win)!;
  near(get(both.parts, both.id).at[0], -4); near(((get(both.parts, both.id).rot % 360) + 360) % 360, 270);
  assert.equal(mirror(both.parts, win), null);
  const lined = row(parts, win, 4)!.parts.filter((part) => part.type === "window");
  assert.equal(lined.length, 4);
  assert.equal(holesOf(get(parts, wall), lined).cut.size, 4);
  assert.equal(row(parts, win, 40), null);
  const drum = add(parts, "out", "drum", 0), one = add(drum.parts, "out", "window", 0, drum.id), all = everySide(one.parts, one.id)!.parts.filter((part) => part.on === drum.id);
  assert.equal(all.length, 12);
  assert.equal(holesOf(get(one.parts, drum.id), all).cut.size, 12);
});

test("քաշելիս պատուհանը մնում է պատին, խաչը չի կախվում օդում", () => {
  const { parts, wall, win } = house();
  const found = wallAt(parts, get(parts, win), { from: [0.4, 3, 40], way: [0, 0, -1] })!;
  assert.equal(found.host.id, wall); near(found.at[2], 6); near(((found.rot % 360) + 360) % 360, 0);
  const cross = add(parts, "out", "cross", 0), top = get(cross.parts, cross.id);
  assert.ok(top.at[1] > 6.5);
  near(slide(cross.parts, top, 30, 30).at[1], 0);
});

test("պատրաստի օրինակների բոլոր դռներն ու պատուհանները պատի մեջ են", () => {
  for (const sample of SAMPLES) {
    const parts = sample.make();
    for (const part of parts) {
      const mine = parts.filter((other) => other.on === part.id), { cut } = holesOf(part, mine);
      for (const other of mine) if (/door|window|apse/u.test(other.type)) assert.ok(cut.has(other.id), `${sample.id}: ${other.type}`);
    }
  }
});

test("պատուհանը պատից մեծ չի դառնում", () => {
  const { parts, wall, win } = house(), body = get(parts, wall), size = limit(parts, get(parts, win), [50, 50, 0.4]);
  assert.ok(size[0] < body.size[2] && size[1] < body.size[1]);
  assert.deepEqual(limit(parts, body, [50, 50, 50]), [50, 50, 50]);
});

test("նոր պատուհանը դռան վրա չի ընկնում", () => {
  let parts = add(house().parts, "out", "door", 0).parts;
  for (let i = 0; i < 3; i++) parts = add(parts, "out", "window", 0).parts;
  const front = parts.filter((part) => part.rot === 0 && /door|window/u.test(part.type));
  assert.equal(front.length, 4);
  front.forEach((a, i) => front.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.at[0] - b.at[0]) >= (a.size[0] + b.size[0]) / 2 || a.at[1] >= b.at[1] + b.size[1] || b.at[1] >= a.at[1] + a.size[1])));
});

test("տեսախցիկի ճանապարհից գտնում է վերևը և բաց մնացած կողմը", () => {
  const lean = 0.4, walk = Array.from({ length: 60 }, (_, i) => { const turn = (i / 60) * Math.PI * 2, x = Math.sin(turn) * 5, z = Math.cos(turn) * 6; return [x, -z * Math.sin(lean), z * Math.cos(lean)]; });
  const { up, gap, box } = readPath(walk);
  assert.ok(up && Math.abs(up[1] - Math.cos(lean)) < 0.01 && Math.abs(up[2] - Math.sin(lean)) < 0.01);
  assert.ok(gap < 15);
  assert.ok(box && box.half[0] + box.half[2] > 10.8 && box.half[0] + box.half[2] < 11.1, "տուփը շրջանի չափով է");
  assert.equal(readPath(walk.slice(0, 40)).box, null, "կիսատ շրջանից ոչինչ չի կտրվում");
  assert.ok(readPath(walk.slice(0, 40)).gap > 90);
  assert.equal(readPath(walk.map((_, i) => [i, 0, 0])).up, null, "ուղիղ գծից վերևը չի երևում");
});

test("թեք և պտտված սկանն ինքը գտնում է գետինն ու պատերի ուղղությունը", () => {
  const scan = mergeGeometries([new BoxGeometry(40, 0.2, 40, 8, 1, 8).translate(0, -0.1, 0), new BoxGeometry(8, 6, 12).translate(0, 3, 0)]), lean = 0.12;
  scan.rotateY((20 * Math.PI) / 180).translate(0, 2, 0).rotateX(lean);
  const { tilt, y, turn } = groundOf(scan, new Quaternion());
  assert.ok(tilt.angleTo(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -lean)) < 0.01);
  assert.ok(Math.abs(y - 2) < 0.1, `${y}`);
  assert.ok(Math.abs(turn + 20) < 1, `${turn}`);
});

test("Եկեղեցին մեկ ֆայլով տեղափոխվում է նույնությամբ, սխալ ֆայլը մերժվում է", async () => {
  const parts = SAMPLES.find(({ id }) => id === "small")!.make(), scan = { file: "scan/out-1.glb", at: [1, 0, 2], scale: 3, turn: 0, tilt: [0, 0, 0, 1], cut: 0, clear: 0 } as const;
  const files = [{ path: "images/1.jpg", blob: new Blob(["նկար"], { type: "image/jpeg" }) }, { path: scan.file, blob: new Blob(["glTF…"]) }];
  const whole = pack({ name: "Փորձ", parts, scans: { out: { ...scan, at: [...scan.at], tilt: [...scan.tilt] }, in: { ...scan, file: "scan/չկա.glb", at: [0, 0, 0], tilt: [0, 0, 0, 1] } }, files });
  const back = await unpack(whole);
  assert.equal(back.name, "Փորձ");
  assert.deepEqual(back.parts, JSON.parse(JSON.stringify(parts)));
  assert.deepEqual(Object.keys(back.scans), ["out"]); // առանց ֆայլի սկանը չի գալիս
  assert.deepEqual(await Promise.all(back.files.map(({ blob }) => blob.text())), ["նկար", "glTF…"]);
  assert.equal(back.files[0].blob.type, "image/jpeg");
  for (const bad of [new Blob([]), new Blob(["սա ուրիշ ֆայլ է, ոչ եկեղեցի"]), whole.slice(0, whole.size - 2), whole.slice(0, 40)]) await assert.rejects(unpack(bad), /արհեստանոցի ֆայլ չէ/u);
  await assert.rejects(unpack(pack({ name: "Վնասված", parts: [{ ...parts[0], at: [NaN, 0, 0] }], scans: {}, files: [] })), /արհեստանոցի ֆայլ չէ/u);
});

// Ինչ է անում այս ֆայլը. ստուգում է արհեստանոցի մասերի տեղադրումը, հետևելը և կրկնելը։
