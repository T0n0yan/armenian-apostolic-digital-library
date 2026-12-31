// Ներսի մասերի ձևերը։ Սենյակի պատերը երևում են միայն ներսից, որ դրսից նայելիս ներսը չփակվի։
import { CylinderGeometry, Matrix4, SphereGeometry, TorusGeometry } from "three";
import { contour, rect, ring, type Kit } from "./kit";
import { arch, column, cross, opening, outlineOf, stairs, trim, type Shape } from "./shapes-out";
import type { P2, Part, V3 } from "./types";

const room: Shape = (kit, part, { holes }) => kit.walls(part.look, outlineOf(part)!, 0, part.size[1], { inward: true, top: false, bottom: true, holes, cap: trim(part) });

/** Կիսագմբեթ կամ գմբեթ ներսից. `half`՝ միայն հետևի կեսը։ */
function bowl(kit: Kit, look: string, w: number, rise: number, d: number, y: number, half: boolean, z = 0) {
  const turns = half ? 16 : 32, rows = 8, eye: V3 = [0, y + rise * 0.3, half ? z - d * 0.1 : z];
  const at = (i: number, k: number): V3 => { const a = ((half ? Math.PI : 2 * Math.PI) * i) / turns, b = ((Math.PI / 2) * k) / rows; return [(w / 2) * Math.cos(a) * Math.cos(b), y + rise * Math.sin(b), z - (half ? d : d / 2) * Math.sin(a) * Math.cos(b)]; };
  for (let i = 0; i < turns; i++) for (let k = 0; k < rows; k++) {
    const [a, b, c, e] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
    kit.toward(look, eye, a, b, c);
    if (k < rows - 1) kit.toward(look, eye, a, c, e);
  }
}

/** Խորան՝ կիսակլոր խորք պատի մեջ, վրան կիսագմբեթ։ */
const apse: Shape = (kit, part) => {
  const [w, h, d] = part.size, spring = Math.max(0.2, h - w / 2), floor: P2[] = [], eye: V3 = [0, spring / 2, -d * 0.1];
  for (let i = 0; i <= 16; i++) { const a = (Math.PI * i) / 16; floor.push([(w / 2) * Math.cos(a), -d * Math.sin(a)]); }
  floor.slice(1).forEach(([x, z], i) => { const [px, pz] = floor[i], [a, b, c, e]: V3[] = [[px, 0, pz], [x, 0, z], [x, spring, z], [px, spring, pz]]; kit.toward(part.look, eye, a, b, c); kit.toward(part.look, eye, a, c, e); });
  kit.poly(trim(part), floor, (x, z) => [x, 0.005, z], true);
  bowl(kit, part.look, w, h - spring, d, spring, true);
};
const dome: Shape = (kit, part, { holes }) => {
  const [w, h, d] = part.size, drum = h * 0.45, sides = part.count ?? 16;
  kit.walls(part.look, ring(w, d, sides), 0, drum, { inward: true, top: false, holes });
  bowl(kit, part.look, w / Math.cos(Math.PI / sides), h - drum, d / Math.cos(Math.PI / sides), drum, false);
};
/** Կամարակապ առաստաղ՝ z-ի երկայնքով։ */
const vault: Shape = (kit, part) => {
  const [w, h, d] = part.size, at = (i: number): P2 => { const a = (Math.PI * i) / 18; return [(w / 2) * Math.cos(a), h * Math.sin(a)]; };
  for (let i = 0; i < 18; i++) { const [x, y] = at(i), [nx, ny] = at(i + 1), eye: V3 = [0, 0, 0]; const [a, b, c, e]: V3[] = [[x, y, -d / 2], [nx, ny, -d / 2], [nx, ny, d / 2], [x, y, d / 2]]; kit.toward(part.look, eye, a, b, c); kit.toward(part.look, eye, a, c, e); }
  const end = Array.from({ length: 19 }, (_, i) => at(i));
  kit.poly(part.look, end, (x, y) => [x, y, -d / 2]);
  kit.poly(part.look, end, (x, y) => [x, y, d / 2], true);
};
const ceiling: Shape = (kit, part) => { const [w, h, d] = part.size; kit.poly(part.look, rect(w, d), (x, z) => [x, h, z]); for (let z = -d / 2 + 1; z < d / 2; z += 1.6) kit.box(trim(part), 0, h - 0.22, z, w, 0.2, 0.2); };

const bema: Shape = (kit, part) => { const [w, h, d] = part.size; kit.box(part.look, 0, 0, 0, w, h, d); kit.box(trim(part), 0, h - 0.08, d / 2 + 0.02, w + 0.08, 0.1, 0.1); };
const altar: Shape = (kit, part) => {
  const [w, h, d] = part.size, table = h * 0.55;
  kit.box(part.look, 0, 0, 0, w, table, d * 0.62);
  kit.box(trim(part), 0, table, 0, w * 1.04, h * 0.05, d * 0.68);
  for (const [k, share] of [0.92, 0.74].entries()) kit.box(part.look, 0, table, -d * (0.36 + k * 0.08), w * share, h * (0.17 + k * 0.17), d * 0.18);
};
const curtain: Shape = (kit, part) => {
  const [w, h] = part.size, folds = Math.max(6, Math.round(w * 5)), points = Array.from({ length: folds * 4 + 1 }, (_, i): P2 => [-w / 2 + (w * i) / (folds * 4), Math.sin((i * Math.PI) / 2) * 0.06]);
  points.slice(1).forEach(([x, z], i) => { const [px, pz] = points[i], [a, b, c, e]: V3[] = [[px, 0, pz], [x, 0, z], [x, h, z], [px, h, pz]]; kit.quad(part.look, a, b, c, e); kit.quad(part.look, e, c, b, a); });
  kit.box(trim(part), 0, h, 0, w + 0.2, 0.07, 0.07);
};
/** Նկար շրջանակով. նկարն ինքը դնում է stage.ts-ը («image» նյութով)։ */
const icon: Shape = (kit, part) => { const [w, h, d] = part.size, e = Math.min(w, h) * 0.07; kit.plate(part.look, contour("rect", w, h), 0, d, [contour("rect", w - e * 2, h - e * 2, 0, e)]); kit.poly("image", contour("rect", w - e * 2, h - e * 2, 0, e), (x, y) => [x, y, d * 0.5]); };
const lectern: Shape = (kit, part) => {
  const [w, h, d] = part.size, y = h * 0.82;
  kit.box(part.look, 0, 0, 0, w * 0.8, h * 0.06, d * 0.8);
  kit.box(part.look, 0, h * 0.06, 0, w * 0.16, y - h * 0.06, d * 0.16);
  kit.plate(part.look, [[-w / 2, 0], [w / 2, 0], [w / 2, 0.05], [-w / 2, 0.05]], -d / 2, d / 2, [], true);
  const top = kit.sets.get(part.look)!;
  for (let i = top.length - 36 * 3; i < top.length; i += 3) { const [yy, z] = [top[i + 1], top[i + 2]]; top[i + 1] = y + h * 0.08 + yy * 0.86 - z * 0.45; top[i + 2] = z * 0.86 + yy * 0.45; }
};
const font: Shape = (kit, part) => {
  const [w, h, d] = part.size;
  kit.walls(part.look, ring(w * 0.6, d * 0.6, 8), 0, h * 0.12); kit.walls(part.look, ring(w * 0.36, d * 0.36, 8), h * 0.12, h * 0.6);
  kit.add(part.look, new CylinderGeometry(w / 2, w * 0.22, h * 0.4, 8, 1, true), 0, h * 0.8, 0, new Matrix4().makeRotationY(Math.PI / 8));
  kit.poly("glass", ring(w * 0.86, d * 0.86, 8), (x, z) => [x, h * 0.95, z], true);
};
const candle = (kit: Kit, x: number, y: number, z: number, h: number) => { kit.add("white", new CylinderGeometry(0.012, 0.012, h, 6), x, y + h / 2, z); kit.add("light-in", new SphereGeometry(0.02, 6, 5), x, y + h + 0.02, z, new Matrix4().makeScale(1, 1.8, 1)); };
const candles: Shape = (kit, part) => {
  const [w, h, d] = part.size, y = h * 0.86;
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.box(part.look, x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05), 0.05, y, 0.05);
  kit.box(part.look, 0, y, 0, w, h * 0.06, d);
  for (let i = 0; i < 14; i++) candle(kit, ((i % 7) / 6 - 0.5) * w * 0.8, y + h * 0.06, (i > 6 ? 0.2 : -0.2) * d, 0.12 + ((i * 7) % 5) * 0.02);
};
const chandelier: Shape = (kit, part) => {
  const [w, h] = part.size, count = part.count ?? 12, ringY = h * 0.18;
  kit.box(part.look, 0, ringY, 0, 0.04, h - ringY, 0.04);
  kit.add(part.look, new TorusGeometry(w / 2, 0.035, 6, 32), 0, ringY, 0, new Matrix4().makeRotationX(Math.PI / 2));
  for (const turn of [0, Math.PI / 2]) kit.add(part.look, new CylinderGeometry(0.02, 0.02, w, 6), 0, ringY, 0, new Matrix4().makeRotationY(turn).multiply(new Matrix4().makeRotationZ(Math.PI / 2)));
  for (let i = 0; i < count; i++) candle(kit, (w / 2) * Math.cos((2 * Math.PI * i) / count), ringY + 0.03, (w / 2) * Math.sin((2 * Math.PI * i) / count), 0.16);
};
const candlestick: Shape = (kit, part) => { const [w, h] = part.size; kit.add(part.look, new CylinderGeometry(w * 0.25, w * 0.5, h * 0.08, 14), 0, h * 0.04, 0); kit.add(part.look, new CylinderGeometry(w * 0.09, w * 0.12, h * 0.72, 10), 0, h * 0.44, 0); kit.add(part.look, new CylinderGeometry(w * 0.3, w * 0.12, h * 0.05, 14), 0, h * 0.82, 0); candle(kit, 0, h * 0.845, 0, h * 0.13); };
const bench: Shape = (kit, part) => { const [w, h, d] = part.size, seat = h * 0.5; kit.box(part.look, 0, seat - 0.05, 0, w, 0.05, d); kit.box(part.look, 0, seat, -d / 2 + 0.03, w, h - seat, 0.05); for (const x of [-1, 1]) kit.box(part.look, x * (w / 2 - 0.04), 0, 0, 0.06, seat - 0.05, d); };
const rug: Shape = (kit, part) => { const [w, h, d] = part.size; kit.box(trim(part), 0, 0, 0, w, h, d); kit.poly(part.look, rect(w - 0.24, d - 0.24), (x, z) => [x, h + 0.004, z], true); };
const plan: Shape = (kit, part) => { const [w, , d] = part.size; kit.poly("image", rect(w, d), (x, z) => [x, 0.03, z], true); };
const photo: Shape = (kit, part) => { const [w, h] = part.size; kit.poly("image", contour("rect", w, h), (x, y) => [x, y, 0]); };

export const INSIDE: Record<string, Shape> = {
  room, "free-room": room, apse, dome, vault, ceiling, bema, altar, curtain, icon, lectern, font, candles, chandelier, candlestick, bench, rug, plan, photo, column, arch, stairs, cross,
  "window-in": opening("arch", "light-in", 0.1), "door-in": opening("arch", "", 0.14), "passage": opening("arch", "dark", 0.12),
};

// Ինչ է անում այս ֆայլը. նկարում է ներսի մասերը. կանչում է shapes.ts-ը։
