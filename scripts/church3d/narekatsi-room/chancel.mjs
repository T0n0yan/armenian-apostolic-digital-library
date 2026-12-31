// Բազրիքը, վերնատունը, ավազանի խորշը և պատերի նկարները։
import { Shape, SphereGeometry } from "three";
import { arch, poly, rect, steps } from "./kit.mjs";
import { desk } from "./altar.mjs";
import { CHANCEL, DOOR_Z, EAST, GALLERY, GALLERY_Z, PIN, POUT, RAIL_Z, SIDE, WEST } from "./plan.mjs";

const PALE = [0.8, 0.56, 0.38], IRON = [0.06, 0.055, 0.055], NICHE = [0.66, 0.52, 0.38];
const BALUSTER = [[0.05, 0], [0.05, 0.05], [0.032, 0.07], [0.045, 0.12], [0.062, 0.2], [0.055, 0.3], [0.03, 0.46], [0.026, 0.52], [0.042, 0.55], [0.03, 0.58], [0.05, 0.62], [0.05, 0.66]];
const baluster = (kit, x, y, z, h, tint, thick = 1) => kit.lathe("plain", BALUSTER.map(([r, k]) => [r * thick, (k * h) / 0.66]), 7, { tint, at: [x, y, z] });

/** Քարե բազրիքի մի հատված՝ ներքևի շարան, ճաղեր, վերևի տախտակ։ */
function rail(kit, a, b) {
  kit.box("plain", [a, b], [CHANCEL, CHANCEL + 0.1], [RAIL_Z - 0.09, RAIL_Z + 0.09], { tint: PALE, split: 0.7 });
  kit.box("plain", [a, b], [CHANCEL + 0.76, CHANCEL + 0.83], [RAIL_Z - 0.08, RAIL_Z + 0.08], { tint: PALE, split: 0.7 });
  kit.box("plain", [a, b], [CHANCEL + 0.83, CHANCEL + 0.9], [RAIL_Z - 0.12, RAIL_Z + 0.12], { tint: PALE, split: 0.7 });
  const n = Math.max(2, Math.round((b - a) / 0.24));
  for (let i = 0; i < n; i++) baluster(kit, a + ((i + 0.5) * (b - a)) / n, CHANCEL + 0.1, RAIL_Z, 0.66, PALE);
}
function post(kit, x) {
  kit.box("plain", [x - 0.15, x + 0.15], [CHANCEL, CHANCEL + 0.96], [RAIL_Z - 0.15, RAIL_Z + 0.15], { tint: PALE, split: 0.6 });
  for (const [k, y0, y1] of [[0.19, 0, 0.1], [0.19, 0.96, 1], [0.16, 1, 1.04]]) kit.box("plain", [x - k, x + k], [CHANCEL + y0, CHANCEL + y1], [RAIL_Z - k, RAIL_Z + k], { tint: PALE });
  for (const f of ["z+", "z-"]) kit.wall("plain", arch(f === "z+" ? x : -x, CHANCEL + 0.2, 0.15, 0.64, Shape), f, RAIL_Z + (f === "z+" ? 0.154 : -0.154), { tint: [0.5, 0.3, 0.2] });
}
/** Դարբնած դռնակ՝ շրջանակ, մեջտեղում խաչ, անկյուններում գանգուրներ։ */
function gate(kit, a, b) {
  const o = { tint: IRON }, z = RAIL_Z, y0 = CHANCEL + 0.1, y1 = CHANCEL + 0.92, c = (a + b) / 2, m = y0 + 0.44;
  const bar = (p, q, t = 0.022) => kit.beam("plain", [...p, z], [...q, z], t, t, o);
  for (const y of [y0, y1 - 0.12, y1]) bar([a, y], [b, y]);
  for (const x of [a + 0.012, b - 0.012]) bar([x, y0], [x, y1]);
  bar([c, y0], [c, y1 - 0.12], 0.05); bar([a + 0.06, m], [b - 0.06, m], 0.05);
  const w = (b - a) / 2;
  for (const s of [-1, 1]) for (const k of [-1, 1]) kit.tube("plain", steps(8, 0, 4.7).map((t) => { const q = 0.03 + 0.017 * t; return [c + s * (w * 0.52 + q * Math.cos(t)), m + k * (0.17 + q * Math.sin(t)), z]; }), 0.009, o, 12, 4);
}
function railing(kit) {
  for (const s of [-1, 1]) {
    const span = (p, q) => [s * p, s * q].sort((x, y) => x - y);
    rail(kit, ...span(0.95, PIN)); post(kit, s * 0.8); rail(kit, ...span(POUT, 5.15)); post(kit, s * 5.3);
    gate(kit, ...span(5.46, SIDE - 0.02)); gate(kit, ...span(0, 0.64));
  }
}

function gallery(kit) {
  const slab = [0.3, 0.17, 0.14];
  kit.box("plain", [-PIN, PIN], [GALLERY - 0.38, GALLERY], [GALLERY_Z, WEST], { tint: slab, split: 0.5 });
  for (let i = 0; i < 11; i++) if (i % 3 !== 1) kit.wall("plain", rect(-PIN + i * 0.53, -PIN + (i + 1) * 0.53 - 0.01, GALLERY - 0.38, GALLERY), "z-", GALLERY_Z - 0.004, { tint: i % 3 ? [0.4, 0.15, 0.09] : [0.17, 0.14, 0.13] });
  const z = GALLERY_Z + 0.12;
  for (const x of steps(20, -PIN + 0.16, PIN - 0.16)) baluster(kit, x, GALLERY, z, 0.82, [1, 0.96, 0.9], 1.25);
  kit.box("wood", [-PIN, PIN], [GALLERY + 0.82, GALLERY + 0.89], [z - 0.08, z + 0.08], { tint: [0.22, 0.09, 0.06], grain: "x", split: 0.7 });
}

/** Ավազանի խորշը հյուսիսային պատին՝ քարե կամար, ծածկոցով դարակ, վերևում՝ աղավնին։ */
function niche(kit) {
  const u = -DOOR_Z, x = -SIDE, o = { tint: NICHE, split: 0.5 }, put = (shape, out, options = {}) => kit.wall("plain", shape, "x+", x + out, { ...o, ...options });
  const frame = arch(u, 0, 1.72, 3.0, Shape); frame.holes.push(arch(u, 1.05, 1.06, 1.68));
  put(frame, 0.16, { deep: 0.16 });
  put(arch(u, 1.05, 1.06, 1.68, Shape), 0.02, { tint: [0.42, 0.32, 0.26] });
  for (const s of [-1, 1]) {
    const c = u + s * 0.7;
    put(rect(c - 0.13, c + 0.13, 0, 2.14), 0.22, { deep: 0.06 });
    put(rect(c - 0.18, c + 0.18, 2.12, 2.2), 0.25, { deep: 0.25 }); put(rect(c - 0.2, c + 0.2, 0.95, 1.08), 0.27, { deep: 0.27 }); put(rect(c - 0.17, c + 0.17, 0, 0.14), 0.25, { deep: 0.25 });
    for (const k of [-0.055, 0.055]) put(rect(c + k - 0.016, c + k + 0.016, 1.2, 2.02), 0.224, { tint: [0.4, 0.31, 0.22] });
    // Պատի լամպը՝ մոմի ձևով
    const l = -(u + s * 1.12);
    kit.tube("plain", [[x, 2.0, l], [x + 0.14, 1.96, l], [x + 0.17, 2.06, l]], 0.012, { tint: IRON }, 6, 5);
    kit.rod("plain", 0.014, 0.1, { tint: [0.95, 0.93, 0.86], at: [x + 0.17, 2.06, l] });
  }
  kit.box("plain", [x, x + 0.52], [0.95, 1.05], [DOOR_Z - 0.6, DOOR_Z + 0.6], o);
  kit.box("plain", [x, x + 0.4], [0, 0.95], [DOOR_Z - 0.11, DOOR_Z + 0.11], o);
  kit.box("cloth", [x + 0.16, x + 0.56], [1.05, 1.065], [DOOR_Z - 0.56, DOOR_Z + 0.56], { split: 0.4 });
  // Ծածկոցի ալիքաձև եզրը՝ դեղին ծոպով
  const hem = (v) => 0.17 + 0.07 * Math.abs(Math.sin(v * Math.PI * 3)), side = (v) => DOOR_Z + 0.56 - 1.12 * v;
  kit.patch("cloth", 24, 3, (v, k) => [x + 0.565 + 0.01 * Math.sin(v * 30), 1.065 - hem(v) * (1 - k), side(v)], { uv: (v, k) => [(v * 1.12) / 0.5, (k * 0.24) / 0.5], toward: [1, 0, 0] });
  kit.patch("plain", 24, 1, (v, k) => [x + 0.568 + 0.01 * Math.sin(v * 30), 1.065 - hem(v) - 0.035 * (1 - k), side(v)], { tint: [0.95, 0.8, 0.12], toward: [1, 0, 0] });
  dove(kit, u, 2.2, x + 0.02);
}

/** Աղավնու քանդակը՝ գլխիվայր, բացված թևերով և պոչով, կտուցի տակ՝ կաթիլ. `y`՝ մեջքի բարձրությունը։ */
function dove(kit, u, y, x) {
  const tint = [0.93, 0.9, 0.85], k = 0.0021, at = (px, py) => [u + (px - 220) * k, y + (200 - py) * k];
  const half = [[220, 45], [315, 82], [262, 150], [300, 165], [420, 130], [385, 250], [345, 308], [290, 290], [268, 262], [244, 290], [236, 335], [220, 358]];
  const shape = poly(...half.map((p) => at(...p)), ...half.slice(1, -1).reverse().map(([a, b]) => at(440 - a, b)));
  kit.wall("plain", shape, "x+", x + 0.045, { deep: 0.045, tint });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { // փետուրներ
    const [a, b] = [at(220 + s * (60 + i * 6), 200 + i * 14), at(220 + s * (190 - i * 12), 140 + i * 26)], c = at(220 + s * (4 + i * 15), 60 + i * 5), d = at(220 + s * (3 + i * 6), 140);
    for (const [p, q] of [[a, b], [c, d]]) kit.beam("plain", [x + 0.047, p[1], -p[0]], [x + 0.047, q[1], -q[0]], 0.012, 0.014, { tint });
  }
  kit.add("plain", ball(), { tint, at: [x + 0.05, at(220, 240)[1], -at(220, 240)[0]] });
  kit.wall("plain", poly(at(218, 415), at(222, 415), at(246, 545), at(178, 545)), "x+", x + 0.03, { deep: 0.03, tint });
}
const ball = () => new SphereGeometry(0.075, 10, 8).scale(0.6, 1.7, 0.8);

/** Պատից կախված նկար. լուսանկարի մեջ արդեն կա ոսկեզօծ շրջանակը, հետևը՝ բարակ տուփ։ */
function picture(kit, name, facing, u, plane, y, w, h) {
  const sign = facing[1] === "+" ? 1 : -1, flip = facing === "x+" ? -1 : 1, axis = facing[0] === "x" ? 2 : 0;
  kit.wall("plain", rect(u - w / 2, u + w / 2, y, y + h), facing, plane + sign * 0.05, { deep: 0.05, tint: [0.7, 0.48, 0.2] });
  kit.wall(`pic-${name}`, rect(u - w / 2, u + w / 2, y, y + h), facing, plane + sign * 0.054, { split: 0.4, project: (c) => [(flip * c[axis] - u) / w + 0.5, (c[1] - y) / h] });
}

export function chancel(kit) {
  railing(kit); gallery(kit); niche(kit);
  picture(kit, "mkrtutyun", "x+", -2.9, -SIDE, 1.05, 1.32, 1.94);
  picture(kit, "khachelutyun", "x-", 2.9, SIDE, 1.05, 1.48, 1.93);
  picture(kit, "grigor", "x-", DOOR_Z, SIDE, 2.98, 1.72, 2.16);
  picture(kit, "tadeos", "z+", -4.55, EAST, 2.15, 1.2, 1.63);
  picture(kit, "bartoghimeos", "z+", 4.55, EAST, 2.15, 1.2, 1.66);
  desk(kit, 1.75, -3.2, CHANCEL, 0.72, 0.62);
}

// Ինչ է անում այս ֆայլը. կառուցում է բազրիքը, վերնատունը, ավազանի խորշը և կախում նկարները. կանչում է build.mjs-ը։
