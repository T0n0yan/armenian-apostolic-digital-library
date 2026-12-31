// Դրսի մասերի ձևերը։ Չափերը գալիս են մասից (part.size), դրա համար ամեն ինչ կարելի է ձգել ու փոքրացնել։
import { CylinderGeometry, SphereGeometry } from "three";
import { contour, Kit, rect, ring, type Hole } from "./kit";
import type { P2, Part, V3 } from "./types";

/** Ինչ գիտի մասը իր տեղի մասին. `cut`՝ պատի մեջ իսկական անցք կա, `holes`՝ իր վրայի բացվածքները։ */
export type Around = { cut: boolean; holes: Map<number, P2[][]> };
export type Shape = (kit: Kit, part: Part, around: Around) => void;
export const trim = (part: Part) => part.look2 ?? part.look;

/** Պինդ մասի ուրվագիծը վերևից. սրանով են որոշվում պատերը, որոնց կպչում են պատուհանները։ */
export function outlineOf(part: Part): P2[] | null {
  const [w, , d] = part.size;
  if (part.type === "free" || part.type === "free-room") return part.points ?? rect(w, d);
  if (part.type === "wall" || part.type === "room") return rect(w, d);
  if (part.type === "drum" || part.type === "round") return ring(w, d, part.count ?? 12);
  return null;
}

const solid: Shape = (kit, part, { holes }) => kit.walls(part.look, outlineOf(part)!, 0, part.size[1], { holes, bottom: true });

/** Երկթեք տանիք. կատարը z-ի երկայնքով, տակը՝ ճակտոնի պատը։ */
const gable: Shape = (kit, part) => {
  const [w, h, d] = part.size, half = w / 2, thick = Math.min(0.35, h * 0.3), body = h - thick;
  kit.plate(part.look, [[-half, 0], [-half, thick], [0, h], [half, thick], [half, 0], [0, body]], -d / 2, d / 2, [], true);
  const inner = Math.max(0.1, half - 0.35), drop = (body * inner) / half;
  kit.plate(trim(part), [[-inner, 0], [inner, 0], [0, drop]], -d / 2 + 0.2, d / 2 - 0.2, [], true);
};
const shed: Shape = (kit, part) => {
  const [w, h, d] = part.size, half = w / 2, thick = Math.min(0.3, h * 0.4);
  kit.plate(part.look, [[-half, h - thick], [half, 0], [half, thick], [-half, h]], -d / 2, d / 2, [], true);
  kit.plate(trim(part), [[-half + 0.2, 0], [half - 0.2, 0], [-half + 0.2, h - thick]], -d / 2 + 0.2, d / 2 - 0.2, [], true);
};
const hip: Shape = (kit, part) => {
  const [w, h, d] = part.size, x = w / 2, z = d / 2, rx = Math.max(0, x - z), rz = Math.max(0, z - x), e = 0.15;
  kit.walls(part.look, rect(w, d), 0, e, { bottom: true });
  const [a, b, c, f]: V3[] = [[-x, e, -z], [x, e, -z], [x, e, z], [-x, e, z]], [p, q]: V3[] = [[-rx, h, -rz], [rx, h, rz]];
  if (rx > 0) { kit.quad(part.look, b, a, p, q); kit.quad(part.look, f, c, q, p); kit.tri(part.look, a, f, p); kit.tri(part.look, c, b, q); }
  else { kit.quad(part.look, a, f, q, p); kit.quad(part.look, c, b, p, q); kit.tri(part.look, b, a, p); kit.tri(part.look, f, c, q); }
};

const cone: Shape = (kit, part) => { const [w, h, d] = part.size, edge = ring(w, d, part.count ?? 12); kit.walls(part.look, edge, 0, 0.18, { bottom: true }); kit.spire(part.look, edge, 0.18, [0, h, 0]); };
/** Հովանոցաձև՝ ծալքավոր գլխիկ. ամեն ծալքը դուրս ու ներս։ */
const umbrella: Shape = (kit, part) => {
  const [w, h, d] = part.size, folds = part.count ?? 12;
  const edge = Array.from({ length: folds * 2 }, (_, i): P2 => { const a = Math.PI / 2 + (Math.PI * i) / folds, r = i % 2 ? 0.86 : 1; return [(w / 2) * r * Math.cos(a), (d / 2) * r * Math.sin(a)]; });
  kit.walls(part.look, edge, 0, 0.15, { bottom: true });
  kit.spire(part.look, edge, 0.15, [0, h, 0]);
};
const belfry: Shape = (kit, part) => {
  const [w, h, d] = part.size, count = part.count ?? 6, thick = Math.min(w, d) * 0.07, r = 1 - 0.18;
  const floor = h * 0.06, top = h * 0.58;
  kit.walls(part.look, ring(w, d, 12), 0, floor, { bottom: true });
  for (let i = 0; i < count; i++) { const a = Math.PI / 2 + (2 * Math.PI * (i + 0.5)) / count; kit.add(part.look, new CylinderGeometry(thick, thick * 1.1, top - floor, 10), (w / 2) * r * Math.cos(a), (floor + top) / 2, (d / 2) * r * Math.sin(a)); }
  kit.walls(part.look, ring(w, d, 12), top, top + h * 0.07, { bottom: true });
  kit.spire(trim(part), ring(w * 1.06, d * 1.06, 12), top + h * 0.07, [0, h, 0]);
};

/** Բացվածք՝ խորը նստած, շրջանակով։ Եթե պատը կտրված չէ, նստում է երեսին։ */
export const opening = (kind: Hole, fill: string, edge: number): Shape => (kit, part, { cut }) => {
  const [w, h, d] = part.size, shape = contour(kind, w, h), back = cut ? -d : 0.03;
  if (cut) kit.rim(trim(part), shape, back, 0, true);
  kit.poly(fill || part.look, shape, (x, y) => [x, y, back]);
  if (edge) {
    const outer = contour(kind, w + edge * 2, h + (kind === "round" ? edge * 2 : edge), 0, kind === "round" ? -edge : 0);
    // Դռան և կամարի շրջանակը ներքևում բաց է
    kit.plate(trim(part), outer, 0, 0.1, [contour(kind, w, h - (kind === "round" ? 0 : 0.01), 0, kind === "round" ? 0 : 0.01)]);
  }
};
const door: Shape = (kit, part, around) => {
  const arch = part.count !== 0, [w, h, d] = part.size;
  opening(arch ? "arch" : "rect", "", Math.min(0.35, w * 0.2))(kit, part, around);
  const z = around.cut ? -d + 0.01 : 0.04;
  kit.box("iron", 0, 0, z, 0.04, h * 0.98, 0.03);
  for (const x of [-0.12, 0.12]) kit.box("gold", x * Math.min(1, w), h * 0.38, z + 0.02, 0.05, 0.16, 0.05);
};

/** Պարզ խաչ՝ առանց զարդի։ */
export const cross: Shape = (kit, part) => { const [w, h] = part.size, t = Math.max(0.04, h * 0.1); kit.box(part.look, 0, 0, 0, t, h, t); kit.box(part.look, 0, h * 0.6, 0, w, t, t * 0.96); };
const khachkar: Shape = (kit, part) => {
  const [w, h, d] = part.size, e = w * 0.1, z = d / 2;
  kit.box(part.look, 0, 0, 0, w, h, d);
  kit.plate(trim(part), contour("rect", w, h), z, z + 0.05, [contour("rect", w - e * 2, h - e * 2, 0, e)]);
  kit.plate(trim(part), contour("rect", w * 0.1, h * 0.62, 0, h * 0.2), z, z + 0.06);
  kit.plate(trim(part), contour("rect", w * 0.52, w * 0.1, 0, h * 0.58), z, z + 0.055);
};
const cornice: Shape = (kit, part) => { const [w, h, d] = part.size; kit.walls(part.look, rect(w, d), h * 0.45, h, { bottom: true }); kit.walls(part.look, rect(w - 0.25, d - 0.25), 0, h * 0.45, { bottom: true }); };
const base: Shape = (kit, part) => { const [w, h, d] = part.size, steps = part.count ?? 3; for (let i = 0; i < steps; i++) kit.walls(part.look, rect(Math.max(0.2, w - i * 0.7), Math.max(0.2, d - i * 0.7)), (h * i) / steps, (h * (i + 1)) / steps, { bottom: true }); };
export const column: Shape = (kit, part) => {
  const [w, h, d] = part.size, wide = Math.min(w, d);
  kit.box(part.look, 0, 0, 0, w, wide * 0.3, d);
  if (part.count === 4) kit.box(part.look, 0, wide * 0.3, 0, w * 0.8, h - wide * 0.6, d * 0.8); else kit.add(part.look, new CylinderGeometry(wide * 0.36, wide * 0.4, h - wide * 0.6, 16), 0, h / 2, 0);
  kit.box(part.look, 0, h - wide * 0.3, 0, w, wide * 0.3, d);
};
export const arch: Shape = (kit, part) => { const [w, h, d] = part.size, leg = Math.min(0.5, w * 0.16); kit.plate(part.look, contour("rect", w, h), -d / 2, d / 2, [contour("arch", w - leg * 2, h - leg, 0, 0.01)], true); };
export const stairs: Shape = (kit, part) => { const [w, h, d] = part.size, count = part.count ?? 4; for (let i = 0; i < count; i++) kit.box(part.look, 0, 0, -d / 2 + (d * (count - i)) / count / 2, w, (h * (i + 1)) / count, (d * (count - i)) / count); };
const bell: Shape = (kit, part) => {
  const [w, h] = part.size;
  kit.add(part.look, new CylinderGeometry(w * 0.2, w * 0.5, h * 0.75, 18, 1, true), 0, h * 0.375, 0);
  kit.add(part.look, new SphereGeometry(w * 0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, h * 0.75, 0);
  kit.add("iron", new SphereGeometry(w * 0.09, 10, 8), 0, h * 0.04, 0);
};

export const OUTSIDE: Record<string, Shape> = {
  wall: solid, free: solid, round: solid, drum: solid, base, gable, shed, hip, cone, umbrella, belfry, door, cross, khachkar, cornice, column, arch, stairs, bell,
  window: opening("arch", "glass", 0.16), "window-rect": opening("rect", "glass", 0.14), "window-round": opening("round", "glass", 0.14), niche: opening("arch", "", 0),
};

// Ինչ է անում այս ֆայլը. նկարում է դրսի մասերը. կանչում է shapes.ts-ը։
