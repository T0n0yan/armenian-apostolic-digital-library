// Նարեկացու (Արմավիր) ներսը՝ ձևը, լույսը և պատրաստի GLB-ն։
// ROOM_TOOLS=<թղթապանակ, որտեղ տեղադրված են @gltf-transform/{core,functions,extensions} և meshoptimizer> node scripts/church3d/narekatsi-room/build.mjs
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { altar } from "./altar.mjs";
import { bake } from "./bake.mjs";
import { chancel } from "./chancel.mjs";
import { furniture } from "./furniture.mjs";
import { Kit } from "./kit.mjs";
import { CUT, DOOR_Z, EAST, NORTH, PIERS, PIN, POUT, SIDE, SILL, SOUTH, TALL, WEST, WIN } from "./plan.mjs";
import { chandeliers, roof } from "./roof.mjs";
import { shell } from "./shell.mjs";
import { stairs } from "./stairs.mjs";

const OUT = new URL("../../../app/church3d/rooms/narekatsi.glb", import.meta.url);
const tools = createRequire(`${process.env.ROOM_TOOLS}/x.js`), load = (name) => import(pathToFileURL(tools.resolve(name)).href);

const body = new Kit(), top = new Kit(); // `top`-ը (տանիք, ջահեր, պատերի վերևը) «Վերևից» տեսքում թաքնվում է, `cut`-ը՝ միայն այնտեղ երևում
shell(body); stairs(body); chancel(body);
const altarFlames = altar(body), flames = furniture(body);
roof(top);
const bulbs = chandeliers(top);

body.lift(CUT, top);
// «Վերևից» տեսքում կտրված պատերի վերևը
const cut = new Kit(), cap = { tint: [0.3, 0.17, 0.13] };
for (const s of [-1, 1]) { cut.patch("stone", 1, 1, (u, v) => [s * (PIN + (POUT - PIN) * u), CUT, EAST + (WEST - EAST) * v], { ...cap, toward: [0, 1, 0] }); for (const z of PIERS) cut.patch("stone", 1, 1, (u, v) => [s * (POUT + (SIDE - POUT) * u), CUT, z - 0.3 + 0.6 * v], { ...cap, toward: [0, 1, 0] }); }

const SKY = [0.62, 0.8, 1], many = (list, rgb, power) => list.map((at) => ({ at, rgb: rgb.map((c) => (c * power) / list.length), wide: 0.05 }));
/** Պատուհանը՝ մի քանի կետից լուսավորող ուղղանկյուն։ */
const window3 = (x, y, z, nx, nz, w, h, power) => [0, 1, 2].flatMap((i) => [-0.25, 0.25].map((k) => ({ at: [x + (nz ? k * w : 0), y + h * (0.2 + 0.28 * i), z + (nx ? k * w : 0)], normal: [nx, 0, nz], rgb: SKY.map((c) => (c * power) / 6), wide: 0.08 })));
const lights = [
  ...NORTH.flatMap((z) => window3(-SIDE - 0.36, SILL, z, 1, 0, WIN, TALL, 5.5)), ...SOUTH.flatMap((z) => window3(SIDE + 0.36, SILL, z, -1, 0, WIN, TALL, 5.5)),
  ...[-5.15, 5.15].flatMap((x) => window3(x, 3.2, WEST + 0.36, 0, -1, 0.6, 1.5, 3)),
  ...many(bulbs.slice(0, 16).filter((_, i) => i % 2 === 0), [1, 0.74, 0.42], 23), ...many(bulbs.slice(16, 28).filter((_, i) => i % 2 === 0), [1, 0.84, 0.6], 11),
  ...many([7, 3.6, 0.2, -3.2].flatMap((z) => [[-1.5, 8.1, z], [1.5, 8.1, z]]), [1, 0.7, 0.36], 7), // տաք լույսը, որ փայտը հետ է տալիս
  ...many([5.2, 0.4, -2.45].flatMap((z) => [[-0.5, 8.7, z], [0.5, 8.7, z]]), [1, 0.86, 0.6], 6),
  ...many([-1, 1].map((s) => [s * 2.35, 5.05, EAST + 0.1]), [0.9, 0.97, 1], 9), ...many([[-1.6, 4.4, EAST + 0.6], [1.6, 4.4, EAST + 0.6]], [1, 0.95, 0.85], 4),
  ...many(flames.filter((_, i) => i % 4 === 1), [1, 0.5, 0.17], 3.2), ...many(altarFlames, [1, 0.62, 0.28], 0.5), ...many([[SIDE - 0.4, 2.7, DOOR_Z], [0, 2.9, 9.4], [5, 2.8, 9.4]], [1, 0.75, 0.5], 1.6),
];
const parts = [["body", body], ["top", top], ["cut", cut]], baked = await bake(parts.slice(0, 2).map(([, kit]) => kit), lights);

// Մթին մասերը փափուկ բարձրացնում ենք, վառերը չենք այրում։ Գույնը պահվում է արմատով (√), որ մութ երանգները չաստիճանվեն
const tone = (x) => 1.5 * (1 - Math.exp(-(x + 0.02) * 1.15)), LIMIT = 1.4, SPAN = 32; // նույն թվերն են app/church3d/room/shell.ts-ում
const { Document, NodeIO } = await load("@gltf-transform/core"), { ALL_EXTENSIONS } = await load("@gltf-transform/extensions"), { meshopt } = await load("@gltf-transform/functions"), { MeshoptEncoder } = await load("meshoptimizer");
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
let at = 0;
for (const [name, kit] of parts) for (const [mat, part] of kit.parts) {
  const light = baked[at++] ?? [], pos = [], uv = [], color = [], index = [], known = new Map();
  for (let i = 0; i < part.pos.length / 3; i++) {
    const shade = [0, 1, 2].map((k) => { const lit = mat === "glow" ? 1.3 : mat === "glass" ? 1.05 : name === "cut" ? 0.9 : tone(light[i * 3 + k]); return Math.round(255 * Math.sqrt(Math.min(1, (lit * part.tint[i * 3 + k]) / LIMIT))); });
    const p = part.pos.slice(i * 3, i * 3 + 3), t = part.uv.slice(i * 2, i * 2 + 2).map((v) => (v + SPAN / 2) / SPAN), id = [...p.map((v) => v.toFixed(3)), ...t.map((v) => v.toFixed(5)), ...shade].join();
    if (!known.has(id)) { known.set(id, pos.length / 3); pos.push(...p); uv.push(...t); color.push(...shade, 255); }
    index.push(known.get(id));
  }
  const make = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const mesh = doc.createPrimitive().setMaterial(doc.createMaterial(mat)).setIndices(make("SCALAR", new Uint32Array(index))).setAttribute("POSITION", make("VEC3", new Float32Array(pos)))
    .setAttribute("COLOR_0", make("VEC4", new Uint8Array(color)).setNormalized(true));
  if (!["glow", "glass", "smooth"].includes(mat)) mesh.setAttribute("TEXCOORD_0", make("VEC2", new Float32Array(uv)));
  scene.addChild(doc.createNode(`${name}-${mat}`).setMesh(doc.createMesh().addPrimitive(mesh)));
}
scene.setExtras({ flames: [...flames, ...altarFlames].map((p) => p.map((v) => +v.toFixed(3))), bulbs: bulbs.map((p) => p.map((v) => +v.toFixed(3))) });
await MeshoptEncoder.ready;
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeTexcoord: 16 }));
const bytes = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder }).writeBinary(doc);
writeFileSync(OUT, bytes);
console.log(`rooms/narekatsi.glb՝ ${(bytes.length / 1024).toFixed(0)} ԿԲ`);

// Ինչ է անում այս ֆայլը. կառուցում է Նարեկացու ներսի մոդելը. գործարկում ենք ձեռքով, երբ ձևը կամ լույսը փոխվում է։
