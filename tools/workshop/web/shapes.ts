// Մասը → պատրաստի մարմին, և պատերի անցքերը՝ ըստ վրան դրված դռների ու պատուհանների։
import type { BufferGeometry } from "three";
import { contour, Kit, ordered, type Hole } from "./kit";
import { INSIDE } from "./shapes-in";
import { outlineOf, OUTSIDE } from "./shapes-out";
import type { P2, Part } from "./types";

const HOLES: Record<string, Hole> = { door: "arch", window: "arch", "window-rect": "rect", "window-round": "round", niche: "arch", "window-in": "arch", "door-in": "arch", passage: "arch", apse: "arch" };
export const isOpening = (type: string) => type in HOLES;
const SHAPES = { ...OUTSIDE, ...INSIDE };
const rad = (turn: number) => (turn * Math.PI) / 180;

/** Տարածության կետը → մասի իր առանցքներով, և հակառակը։ */
export const toLocal = (part: Part, x: number, z: number): P2 => { const a = rad(part.rot), dx = x - part.at[0], dz = z - part.at[2]; return [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)]; };
export const toWorld = (part: Part, x: number, z: number): P2 => { const a = rad(part.rot); return [part.at[0] + x * Math.cos(a) + z * Math.sin(a), part.at[2] - x * Math.sin(a) + z * Math.cos(a)]; };

export type Edge = { from: P2; to: P2; long: number; /** Որ կողմ է նայում (տարածության մեջ, աստիճան)։ */ face: number };
const INWARD = new Set(["room", "free-room", "dome"]);
/** Մասի պատերը՝ որտեղ կարելի է կպցնել պատուհան կամ դուռ։ */
export function edgesOf(part: Part): Edge[] {
  const line = part.type === "dome" ? outlineOf({ ...part, type: "drum", count: part.count ?? 16 }) : outlineOf(part);
  if (!line) return [];
  const points = ordered(line);
  return points.map((from, i) => {
    const to = points[(i + 1) % points.length], dx = to[0] - from[0], dz = to[1] - from[1];
    const out = (Math.atan2(dz, -dx) * 180) / Math.PI;
    return { from, to, long: Math.hypot(dx, dz), face: out + part.rot + (INWARD.has(part.type) ? 180 : 0) };
  });
}
const turnGap = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/** Որ բացվածքն իսկապես տեղավորվում է պատի մեջ. չտեղավորվածը նստում է պատի երեսին։ */
export function holesOf(parent: Part, children: readonly Part[]) {
  const holes = new Map<number, P2[][]>(), cut = new Set<string>(), taken = new Map<number, [number, number, number, number][]>();
  const edges = edgesOf(parent), tall = parent.type === "dome" ? parent.size[1] * 0.45 : parent.size[1];
  for (const child of children) {
    const kind = child.type === "door" && child.count === 0 ? "rect" : HOLES[child.type];
    if (!kind) continue;
    const [x, z] = toLocal(parent, child.at[0], child.at[2]), y = Math.max(0.01, child.at[1] - parent.at[1]);
    edges.forEach(({ from, to, long, face }, i) => {
      if (cut.has(child.id) || turnGap(face, child.rot) > 4) return;
      const ux = (to[0] - from[0]) / long, uz = (to[1] - from[1]) / long, u = (x - from[0]) * ux + (z - from[1]) * uz;
      const off = Math.abs((x - from[0]) * uz - (z - from[1]) * ux), [w, h] = child.size;
      const box: [number, number, number, number] = [u - w / 2, y, u + w / 2, y + h];
      if (off > 0.25 || box[0] < 0.02 || box[2] > long - 0.02 || box[3] > tall - 0.02) return;
      const list = taken.get(i) ?? [];
      if (list.some((b) => box[0] < b[2] + 0.02 && box[2] > b[0] - 0.02 && box[1] < b[3] + 0.02 && box[3] > b[1] - 0.02)) return;
      taken.set(i, [...list, box]);
      holes.set(i, [...(holes.get(i) ?? []), contour(kind, w, h, u, y)]);
      cut.add(child.id);
    });
  }
  return { holes, cut };
}

export function build(part: Part, holes: Map<number, P2[][]> = new Map(), cut = false): { look: string; geometry: BufferGeometry }[] {
  const kit = new Kit();
  SHAPES[part.type]?.(kit, part, { cut, holes });
  return kit.done();
}

// Ինչ է անում այս ֆայլը. մասից կառուցում է մարմինը և հաշվում պատի անցքերը. կանչում են stage.ts-ը, thumbs.ts-ը, place.ts-ը, export.ts-ը։
