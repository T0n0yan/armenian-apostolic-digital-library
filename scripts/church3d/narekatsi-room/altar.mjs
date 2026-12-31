// Բեմը, Ավագ խորանի սեղանը, պատկերակալը, վարագույրը։
import { Shape } from "three";
import { poly, rect } from "./kit.mjs";
import { APSE_R, APSE_Z, ARCH_R, BEMA, BEMA_Z, CHANCEL, EAST } from "./plan.mjs";

const MARBLE = [0.55, 0.3, 0.2], LIGHT = [0.72, 0.5, 0.34], STONE = [0.8, 0.68, 0.45], IRON = [0.06, 0.06, 0.06], GOLD = [0.85, 0.62, 0.22], SILVER = [0.4, 0.385, 0.37];
const Z = -6.75, TABLE = BEMA + 0.98; // սեղանի առջևի եզրը և բարձրությունը

function bema(kit) {
  const [x, z] = [2.85, BEMA_Z];
  kit.box("plain", [-x, x], [CHANCEL, BEMA - 0.07], [z, EAST - 0.05], { tint: MARBLE, split: 0.5 });
  kit.box("plain", [-x - 0.06, x + 0.06], [BEMA - 0.09, BEMA], [z, EAST - 0.05], { tint: LIGHT, split: 0.5 });
  kit.box("plain", [-x - 0.08, x + 0.08], [BEMA - 0.1, BEMA - 0.01], [z - 0.03, z + 0.08], { tint: LIGHT, split: 0.5 });
  kit.box("plain", [-x, x], [CHANCEL, CHANCEL + 0.1], [z - 0.02, z + 0.07], { tint: LIGHT });
  for (const u of [-2.1, -0.75, 0.75, 2.1]) kit.wall("plain", rect(u - 0.008, u + 0.008, CHANCEL + 0.1, BEMA - 0.1), "z+", z + 0.004, { tint: [0.4, 0.28, 0.22] });
  // Սալերի վրա փորագրված խաչերը
  for (const u of [-1.42, 1.42]) {
    kit.wall("plain", rect(u - 0.27, u + 0.27, CHANCEL + 0.12, BEMA - 0.12), "z+", z + 0.02, { deep: 0.02, tint: [0.6, 0.34, 0.23] });
    kit.wall("plain", cross(u, 0.36, 0.5), "z+", z + 0.024, { tint: [0.16, 0.08, 0.05] });
  }
  // Երկու կողմի աստիճանները՝ կողքից դեպի բեմ
  const n = 6, rise = (BEMA - CHANCEL) / n;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = x + 0.3 * (n - 1 - i), b = a + 0.3, h = CHANCEL + rise * i;
    if (h <= CHANCEL) continue;
    kit.box("plain", s < 0 ? [-b, -x] : [x, b], [h - rise, h], [EAST, z - 0.05].sort((p, q) => p - q), { tint: i % 2 ? LIGHT : [0.64, 0.44, 0.3] });
  }
}

/** Լայնացող թևերով խաչ՝ քարի փորագրության համար. `y`՝ ներքևը։ */
export function cross(cx, y, h) {
  const w = h * 0.33, c = y + h * 0.62, t = h * 0.045, e = h * 0.1, p = (a, b) => [cx + a, b];
  return poly(p(-e, y), p(e, y), p(t, c - t), p(w, c - e), p(w, c + e), p(t, c + t), p(e, y + h), p(-e, y + h), p(-t, c + t), p(-w, c + e), p(-w, c - e), p(-t, c - t));
}

function table(kit) {
  const w = 1.22, back = Z - 0.75;
  kit.box("plain", [-w + 0.12, w - 0.12], [BEMA, TABLE - 0.12], [back, Z - 0.16], { tint: [0.36, 0.2, 0.11], split: 0.4 });
  // Քարե ոտքը՝ վերևում լայնացող, ինչպես իսկական սեղանին
  const leg = new Shape(); const [y, t] = [BEMA, TABLE - 0.12];
  leg.moveTo(-0.13, y); leg.lineTo(0.13, y); leg.lineTo(0.13, t - 0.34); leg.quadraticCurveTo(0.16, t - 0.08, 0.72, t - 0.03); leg.lineTo(0.72, t); leg.lineTo(-0.72, t); leg.lineTo(-0.72, t - 0.03); leg.quadraticCurveTo(-0.16, t - 0.08, -0.13, t - 0.34);
  kit.wall("plain", leg, "z+", Z - 0.06, { deep: 0.1, tint: STONE });
  for (const s of [-1, 1]) kit.box("plain", s < 0 ? [-w + 0.08, -w + 0.26] : [w - 0.26, w - 0.08], [y, t], [back, Z - 0.08], { tint: STONE });
  kit.box("plain", [-w + 0.06, w - 0.06], [y, y + 0.07], [back, Z - 0.04], { tint: STONE });
  kit.box("plain", [-w, w], [t, TABLE], [back, Z], { tint: STONE });
  // Երեք աստիճան՝ կապույտ-սպիտակ ծածկոցով և դեղին ծոպերով
  for (const [half, y0, h, z] of [[w + 0.05, TABLE, 0.03, Z + 0.03], [0.98, TABLE + 0.03, 0.15, Z - 0.22], [0.8, TABLE + 0.18, 0.14, Z - 0.38], [0.62, TABLE + 0.32, 0.12, Z - 0.52]]) {
    kit.box("cloth", [-half, half], [y0, y0 + h], [back - 0.05, z], { split: 0.4 });
    const drop = y0 === TABLE ? 0.16 : 0, low = y0 - drop;
    if (drop) kit.wall("cloth", rect(-half, half, low, y0 + 0.01), "z+", z + 0.004, { split: 0.4 });
    kit.box("plain", [-half - 0.004, half + 0.004], [low - 0.01, low + 0.025], [z - 0.01, z + 0.012], { tint: [0.95, 0.8, 0.12] });
  }
}

/** Պատկերակալը. ճակատին՝ տիրոջ լուսանկարը (քար և սրբապատկեր միասին), հետևը՝ իսկական խորությամբ քար։ Տեղը՝ լուսանկարի կետերով (340 × 415)։ */
function retable(kit) {
  const wide = 1.68, high = (wide * 882) / 720, y0 = TABLE + 0.44, z = Z - 0.66;
  const at = (px, py) => [(px / 340 - 0.5) * wide, y0 + (1 - py / 416.5) * high];
  const body = poly(at(27, 416), at(311, 416), at(311, 74), at(329, 46), at(333, 12), at(172, -1), at(12, 28), at(18, 58), at(27, 78));
  kit.wall("plain", body, "z+", z - 0.005, { deep: 0.42, tint: STONE });
  kit.wall("pic-astvatsatsin", body, "z+", z, { split: 0.5, project: ([x, y]) => [x / wide + 0.5, (y - y0) / high] });
  const top = at(172, 0)[1];
  kit.wall("plain", cross(0, top - 0.02, 0.52), "z+", z - 0.12, { deep: 0.1, tint: STONE });
  kit.box("plain", [-0.13, 0.13], [top - 0.1, top + 0.03], [z - 0.3, z - 0.06], { tint: STONE });
}

function vessels(kit, flames) {
  const candle = (x, y, z, h, foot = 0.16) => {
    kit.lathe("plain", [[0.045, 0], [0.012, 0.03], [0.02, foot * 0.5], [0.01, foot * 0.7], [0.03, foot]], 8, { tint: GOLD, at: [x, y, z] });
    kit.rod("plain", 0.011, h, { tint: [0.96, 0.94, 0.86], at: [x, y + foot, z] }, 6);
    flames.push([x, y + foot + h + 0.03, z]);
    kit.ball("glow", 0.014, { tint: [1, 0.75, 0.35], at: [x, y + foot + h + 0.02, z], seen: false }, 5);
  };
  for (const s of [-1, 1]) { candle(s * 1.12, TABLE + 0.03, Z - 0.1, 0.2); candle(s * 1.12, TABLE + 0.03, Z - 0.36, 0.2); candle(s * 0.9, TABLE + 0.18, Z - 0.42, 0.2); candle(s * 0.72, TABLE + 0.44, Z - 0.6, 0.24); }
  // Բեմի եզրին՝ երկու մեծ արծաթե աշտանակ, գնդերով, վրան հաստ մոմ
  const knobs = [0, 1, 2, 3, 4, 5].flatMap((i) => [[0.034, 0.22 + i * 0.135], [0.062, 0.265 + i * 0.135], [0.058, 0.305 + i * 0.135]]);
  for (const s of [-1, 1]) {
    const at = [s * 1.2, BEMA + 0.012, BEMA_Z - 0.32];
    kit.lathe("plain", [[0.17, 0], [0.16, 0.03], [0.07, 0.13], [0.03, 0.2], ...knobs, [0.03, 1.04], [0.085, 1.1], [0.08, 1.12], [0, 1.12]], 12, { tint: SILVER, at });
    kit.rod("plain", 0.034, 0.12, { tint: [0.96, 0.94, 0.88], at: [at[0], at[1] + 1.12, at[2]] }, 10);
  }
  // Կարմիր Ավետարանը սեղանի մեջտեղում (արծաթե խաչը պատկերակալի լուսանկարում է)
  kit.box("plain", [-0.1, 0.1], [TABLE + 0.03, TABLE + 0.27], [Z - 0.19, Z - 0.14], { tint: [0.4, 0.012, 0.035] });
  kit.wall("plain", cross(0, TABLE + 0.07, 0.15), "z+", Z - 0.136, { tint: GOLD });
}

function drapes(kit) {
  kit.beam("plain", [-3.0, 5.25, EAST + 0.12], [3.0, 5.25, EAST + 0.12], 0.045, 0.045, { tint: IRON });
  for (const s of [-1, 1]) { kit.box("plain", s < 0 ? [-3.05, -2.95] : [2.95, 3.05], [5.17, 5.33], [EAST, EAST + 0.16], { tint: IRON }); kit.ball("glow", 0.07, { tint: [0.95, 0.98, 1], at: [s * 2.42, 5.12, EAST + 0.16], seen: false }, 8); }
  // Վարագույրը հավաքված է հարավային կողմում
  const wave = (u) => 0.055 * Math.sin(u * Math.PI * 9);
  kit.patch("curtain", 54, 10, (u, v) => { const half = 0.27 + 0.07 * (1 - v) + 0.05 * Math.abs(v - 0.55); return [2.62 + (u - 0.5) * 2 * half, 1.75 + 3.48 * v, EAST + 0.13 + wave(u) * (1.15 - 0.4 * v)]; }, { uv: (u, v) => [u, v], toward: [0, 0, 1] });
  kit.patch("plain", 27, 5, (u, v) => { const half = 0.27 + 0.07 * (1 - v); return [2.62 + (u - 0.5) * 2 * half, 1.75 + 3.48 * v, EAST + 0.07 + wave(u)]; }, { tint: [0.12, 0.01, 0.05], toward: [0, 0, -1] });
  // Խորանի կողերին՝ փոքր դրոշներ խաչով, ձողերի վրա
  for (const s of [-1, 1]) {
    const x = s * (ARCH_R - 0.03), f = s < 0 ? "x+" : "x-", u = s < 0 ? 6.35 : -6.35;
    kit.wall("plain", rect(u - 0.23, u + 0.23, BEMA + 1.1, BEMA + 1.95), f, x, { deep: 0.015, tint: [0.2, 0.02, 0.07] });
    kit.wall("plain", cross(u, BEMA + 1.4, 0.38), f, x - s * 0.006, { tint: GOLD });
    kit.wall("plain", rect(u - 0.23, u + 0.23, BEMA + 1.1, BEMA + 1.16), f, x - s * 0.006, { tint: GOLD });
    for (const [a, h] of [[0.42, 1.7], [0.6, 1.9]]) { const px = s * APSE_R * Math.cos(a) * 0.93, pz = APSE_Z - APSE_R * Math.sin(a) * 0.93; kit.rod("plain", 0.014, h, { tint: GOLD, at: [px, BEMA, pz] }); kit.ball("plain", 0.045, { tint: GOLD, at: [px, BEMA + h, pz] }, 7); }
  }
}

/** Բեմի գորգը և գրակալը՝ կապույտ ծածկոցով, վրան կարմիր գիրք։ */
function carpets(kit) {
  kit.patch("rug-light", 1, 1, (u, v) => [-2.5 + 5 * u, BEMA + 0.012, BEMA_Z - 0.2 - 2 * v], { split: 0.5, uv: (u, v) => [u, v], toward: [0, 1, 0] });
  desk(kit, 0.35, BEMA_Z - 0.3, BEMA, 0.62, 0.42);
}
export function desk(kit, x, z, y, w, h) {
  const top = y + h + 0.12, half = w / 2;
  for (const s of [-1, 1]) { kit.beam("wood", [x + s * (half - 0.06), y, z + 0.2], [x + s * (half - 0.06), top, z - 0.2], 0.04, 0.05, { tint: [0.45, 0.24, 0.12] }); kit.beam("wood", [x + s * (half - 0.06), y, z - 0.2], [x + s * (half - 0.06), top - 0.1, z + 0.16], 0.04, 0.05, { tint: [0.45, 0.24, 0.12] }); }
  const line = [[z + 0.27, y + h * 0.35], [z + 0.24, y + h], [z - 0.2, top], [z - 0.25, y + h * 0.45]];
  for (let i = 0; i < 3; i++) kit.patch("cloth", 6, 3, (u, v) => { const [a, b] = [line[i], line[i + 1]]; return [x - half + w * u, a[1] + (b[1] - a[1]) * v + (i ? 0 : 0.02 * Math.sin(u * 14) * (1 - v)), a[0] + (b[0] - a[0]) * v]; }, { uv: (u, v) => [u * w / 0.5, (i * 0.5 + v * 0.5) / 0.5], toward: i === 0 ? [0, 0, 1] : i === 1 ? [0, 1, 0.4] : [0, 0, -1] });
  kit.beam("plain", [x - half, line[0][1], line[0][0] + 0.004], [x + half, line[0][1], line[0][0] + 0.004], 0.012, 0.035, { tint: [0.95, 0.8, 0.12] });
  kit.beam("plain", [x - 0.13, (y + h + top) / 2 + 0.05, z + 0.03], [x + 0.13, (y + h + top) / 2 + 0.05, z + 0.03], 0.2, 0.05, { tint: [0.62, 0.04, 0.12] });
}

export function altar(kit) { const flames = []; bema(kit); table(kit); retable(kit); vessels(kit, flames); drapes(kit); carpets(kit); return flames; }

// Ինչ է անում այս ֆայլը. կառուցում է բեմը և Ավագ խորանը. կանչում է build.mjs-ը։
