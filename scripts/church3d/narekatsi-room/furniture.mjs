// Նստարանները, գորգերը, մոմերի սեղանները, աթոռները և մոմի խցիկը։
import { BoxGeometry, ConeGeometry, Shape } from "three";
import { rect, steps } from "./kit.mjs";
import { CHANCEL, DOOR_Z, PIERS, SIDE, WEST } from "./plan.mjs";

const PEW = [0.3, 0.115, 0.045], SOFT = [0.2, 0.012, 0.06], LEG = [0.42, 0.2, 0.09], IRON = [0.1, 0.085, 0.075], HONEY = [0.42, 0.16, 0.06];

/** Մեջքով նստարան՝ դեմքով դեպի խորան. մեջքի վերևը թեթև ալիքաձև է։ */
function pew(kit, x0, x1, z) {
  const w = x1 - x0, back = new Shape(), y = 0.98;
  back.moveTo(x0, 0.42); back.lineTo(x1, 0.42); back.lineTo(x1, y - 0.06);
  back.bezierCurveTo(x1 - w * 0.12, y - 0.05, x1 - w * 0.2, y + 0.06, x1 - w * 0.32, y + 0.05); back.lineTo(x0 + w * 0.32, y + 0.05); back.bezierCurveTo(x0 + w * 0.2, y + 0.06, x0 + w * 0.12, y - 0.05, x0, y - 0.06);
  kit.wall("wood", back, "z+", z + 0.24, { deep: 0.05, tint: PEW, split: 0.6 });
  kit.wall("wood", rect(x0 + 0.1, x1 - 0.1, 0.5, 0.86), "z+", z + 0.246, { tint: PEW.map((c) => c * 1.18), split: 0.6 });
  kit.box("plain", [x0 + 0.05, x1 - 0.05], [0.43, 0.49], [z - 0.24, z + 0.2], { tint: SOFT, split: 0.6 });
  kit.box("wood", [x0, x1], [0.36, 0.43], [z - 0.24, z + 0.2], { tint: PEW, grain: "x", split: 0.6 });
  for (const x of [x0, x1 - 0.06]) {
    kit.box("wood", [x, x + 0.06], [0, 0.66], [z - 0.26, z - 0.18], { tint: PEW }); kit.box("wood", [x, x + 0.06], [0, y - 0.06], [z + 0.18, z + 0.26], { tint: PEW });
    kit.box("wood", [x - 0.01, x + 0.07], [0.66, 0.7], [z - 0.3, z + 0.24], { tint: PEW, grain: "z" }); kit.box("wood", [x + 0.01, x + 0.05], [0.12, 0.36], [z - 0.2, z + 0.2], { tint: PEW, grain: "z" });
  }
}

/** Փափուկ ծածկոցով երկար նստարան՝ առանց մեջքի. `along`՝ որ առանցքով է։ */
function bench(kit, along, c, a, b, y = 0) {
  const at = (p, q) => (along === "x" ? [p, q] : [q, p]), wide = [c - 0.2, c + 0.2], box = (mat, p, h, q, o) => kit.box(mat, ...((m) => [m[0], h, m[1]])(at(p, q)), o);
  box("plain", [a, b], [y + 0.44, y + 0.53], wide, { tint: SOFT, split: 0.5 });
  box("wood", [a, b], [y + 0.39, y + 0.44], wide, { tint: LEG, grain: along });
  box("wood", [a + 0.05, b - 0.05], [y + 0.14, y + 0.18], [c - 0.02, c + 0.02], { tint: LEG, grain: along });
  for (const p of steps(3, a + 0.06, b - 0.06)) for (const s of [-1, 1]) box("wood", [p - 0.03, p + 0.03], [y, y + 0.39], [c + s * 0.15 - 0.025, c + s * 0.15 + 0.025], { tint: LEG });
}

/** Մոմերի սեղան՝ դարբնած ոտքերով, ավազով տաշտ, վրան վառվող մոմեր։ */
function candles(kit, along, x, z, n, flames) {
  const turn = along === "x" ? 0 : Math.PI / 2, o = { tint: IRON, at: [x, 0, z], turn }, put = (px, pz) => (along === "x" ? [x + px, z + pz] : [x + pz, z - px]);
  const box = (a, h, b, tint, mat = "plain") => kit.add(mat, boxOf(a, h, b), { ...o, tint });
  box([-0.55, 0.55], [0.86, 0.9], [-0.2, 0.2], [0.32, 0.18, 0.11]);
  for (const s of [-1, 1]) { box([-0.55, 0.55], [0.9, 0.95], [s * 0.2 - 0.015, s * 0.2 + 0.015], [0.4, 0.22, 0.13]); box([s * 0.55 - 0.015, s * 0.55 + 0.015], [0.9, 0.95], [-0.2, 0.2], [0.4, 0.22, 0.13]); }
  box([-0.53, 0.53], [0.9, 0.915], [-0.18, 0.18], [0.75, 0.52, 0.26]);
  for (const s of [-1, 1]) {
    const px = s * 0.4;
    kit.tube("plain", [[px, 0.86, 0], [px, 0.5, 0], [px, 0.2, 0]], 0.016, o, 6, 6);
    for (const k of [-1, 1]) kit.tube("plain", [[px, 0.24, 0], [px, 0.2, k * 0.12], [px, 0.08, k * 0.2], [px, 0.012, k * 0.27], [px, 0.04, k * 0.32]], 0.014, o, 10, 5);
  }
  box([-0.4, 0.4], [0.3, 0.325], [-0.012, 0.012], IRON); box([-0.4, 0.4], [0.72, 0.745], [-0.012, 0.012], IRON);
  for (const px of [-0.27, 0, 0.27]) for (const k of [-1, 1]) kit.tube("plain", steps(8, 0, 5).map((t) => { const q = 0.02 + 0.017 * t; return [px + k * q * Math.cos(t), 0.52 + k * (0.09 - q) + q * Math.sin(t) * 0.8, 0]; }), 0.009, o, 12, 4);
  for (let i = 0; i < n; i++) {
    const px = -0.47 + 0.94 * ((i * 0.618034) % 1), pz = -0.13 + 0.26 * ((i * 0.7549) % 1), h = 0.05 + 0.13 * ((i * 0.43 + 0.2) % 1), [wx, wz] = put(px, pz);
    kit.rod("plain", 0.006, h, { tint: [0.98, 0.75, 0.25], at: [wx, 0.915, wz] }, 5);
    kit.add("glow", drop(), { tint: [1, 0.72, 0.28], at: [wx, 0.915 + h, wz], seen: false });
    flames.push([wx, 0.945 + h, wz]);
  }
}
const boxOf = ([a, b], [c, d], [e, f]) => new BoxGeometry(b - a, d - c, f - e).translate((a + b) / 2, (c + d) / 2, (e + f) / 2);
const drop = () => new ConeGeometry(0.009, 0.045, 5).translate(0, 0.022, 0);

function chair(kit, x, z) {
  const y = CHANCEL, o = { tint: [0.42, 0.18, 0.09] }, h = 0.2;
  kit.box("wood", [x - h, x + h], [y + 0.42, y + 0.46], [z - h, z + h], o);
  for (const s of [-1, 1]) { kit.box("wood", [x + s * 0.18 - 0.02, x + s * 0.18 + 0.02], [y, y + 0.42], [z - 0.2, z - 0.16], o); kit.box("wood", [x + s * 0.18 - 0.02, x + s * 0.18 + 0.02], [y, y + 1.0], [z + 0.16, z + 0.2], o); }
  kit.box("wood", [x - h, x + h], [y + 0.86, y + 0.98], [z + 0.165, z + 0.195], { ...o, grain: "x" });
  for (const k of [-0.09, 0, 0.09]) kit.box("wood", [x + k - 0.018, x + k + 0.018], [y + 0.46, y + 0.86], [z + 0.17, z + 0.19], o);
}

/** Մոմի խցիկը հարավ-արևմտյան անկյունում՝ փայտե տախտակներ, վերևում ապակի։ */
function booth(kit) {
  const z = PIERS[0] + 0.35, a = 3.8, b = SIDE - 0.2, put = (u0, u1, y0, y1, out, tint, deep = 0.05) => kit.wall("wood", rect(-u1, -u0, y0, y1), "z-", z - out, { deep, tint, split: 0.6 });
  put(a, b, 0, 1.12, 0, HONEY); put(a, b, 1.12, 2.15, -0.03, [0.045, 0.032, 0.026]);
  for (const u of steps(5, a + 0.05, b - 0.05)) put(u - 0.04, u + 0.04, 0, 2.15, 0.03, HONEY);
  for (const y of [1.08, 2.1]) put(a, b, y, y + 0.09, 0.04, HONEY);
  const w = (b - a) / 4;
  for (let i = 0; i < 4; i++) { put(a + i * w + 0.11, a + (i + 1) * w - 0.07, 0.14, 0.98, 0.02, HONEY.map((c) => c * 0.8)); put(a + i * w + 0.17, a + (i + 1) * w - 0.13, 0.2, 0.92, 0.035, HONEY.map((c) => c * 1.08)); }
}

export function furniture(kit) {
  const flames = [];
  for (const s of [-1, 1]) {
    for (const z of steps(6, 3.75, -1.05)) pew(kit, ...(s < 0 ? [-2.72, -0.78] : [0.78, 2.72]), z);
    for (const z of [5.35, 5.85]) bench(kit, "x", z, ...(s < 0 ? [-3.1, -0.85] : [0.85, 3.1]));
    for (const x of [1.25, 2.3]) chair(kit, s * x, -2.75);
  }
  bench(kit, "z", -SIDE + 0.32, 1.62, 4.15); bench(kit, "z", SIDE - 0.32, 1.7, 4.15);
  candles(kit, "z", -SIDE + 0.42, 6.3, 13, flames); candles(kit, "z", -SIDE + 0.5, 4.95, 11, flames);
  candles(kit, "x", -3.3, 7.05, 6, flames); candles(kit, "z", SIDE - 0.45, 1.05, 14, flames);
  // Հարավային պատի մոտ՝ մուգ կարմիր ծածկոցով պատվանդան խաչով
  kit.box("plain", [SIDE - 0.42, SIDE - 0.08], [0, 0.92], [6.05, 6.55], { tint: [0.17, 0.015, 0.05], split: 0.4 });
  booth(kit);
  const rug = (name, x0, x1, z0, z1, y, long = 1) => kit.patch(name, 1, 1, (u, v) => [x0 + (x1 - x0) * u, y + 0.012, z1 + (z0 - z1) * v], { split: 0.5, uv: (u, v) => [u, v * long], toward: [0, 1, 0] });
  rug("rug-runner", -0.5, 0.5, -1.85, 6.6, 0, 5);
  rug("rug-red", -6.1, -4.1, DOOR_Z - 1.2, DOOR_Z + 1.45, 0);
  rug("rug-navy", -2.7, -0.1, -4.35, -2.7, CHANCEL); rug("rug-red", 0.0, 2.75, -4.35, -2.7, CHANCEL + 0.004);
  rug("rug-navy", -5.6, -3.4, -4.6, -2.75, CHANCEL); rug("rug-navy", 3.4, 5.6, -4.6, -2.75, CHANCEL);
  rug("rug-red", -0.9, 0.9, 9.2, WEST - 0.4, 0);
  return flames;
}

// Ինչ է անում այս ֆայլը. դնում է ներսի կահույքը, գորգերը և մոմերը. կանչում է build.mjs-ը։
