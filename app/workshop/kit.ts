// Մասերի «աղյուսները»՝ եռանկյուններ՝ ըստ նյութի։ Ամեն մաս կառուցվում է իր տեղում. 0՝ ներքևի մեջտեղը, +z՝ դեպի առաջ։
import { BufferGeometry, Float32BufferAttribute, Matrix4, ShapeUtils, Vector2, Vector3 } from "three";
import type { P2, V3 } from "./types";

const area = (points: readonly P2[]) => points.reduce((sum, [x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]; return sum + x * ny - nx * y; }, 0) / 2;
/** Նույն ուղղությամբ գծված ուրվագիծ (որ պատերը դուրս նայեն)։ */
export const ordered = (points: readonly P2[]): P2[] => (area(points) < 0 ? [...points].reverse() : [...points]);
export const rect = (w: number, d: number, x = 0, z = 0): P2[] => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
/** Բազմանիստ. `w`, `d`՝ նիստից նիստ լայնությունը։ Մի նիստը միշտ նայում է առաջ։ */
export const ring = (w: number, d: number, sides: number): P2[] => {
  const grow = 1 / Math.cos(Math.PI / sides);
  return Array.from({ length: sides }, (_, i) => { const a = Math.PI / 2 + Math.PI / sides + (2 * Math.PI * i) / sides; return [(w / 2) * grow * Math.cos(a), (d / 2) * grow * Math.sin(a)]; });
};

/** Բացվածքի ձևը (x՝ մեջտեղից, y՝ ներքևից)։ */
export type Hole = "arch" | "rect" | "round";
export function contour(kind: Hole, w: number, h: number, x = 0, y = 0): P2[] {
  const r = w / 2;
  if (kind === "rect") return [[x - r, y], [x + r, y], [x + r, y + h], [x - r, y + h]];
  if (kind === "round") return Array.from({ length: 20 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 10), y + h / 2 + (h / 2) * Math.sin((i * Math.PI) / 10)]);
  const rise = Math.min(r, h * 0.9), top = y + h - rise;
  return [[x - r, y], [x + r, y], ...Array.from({ length: 13 }, (_, i): P2 => [x + r * Math.cos((i * Math.PI) / 12), top + rise * Math.sin((i * Math.PI) / 12)])];
}

export class Kit {
  readonly sets = new Map<string, number[]>();

  tri(look: string, a: V3, b: V3, c: V3) {
    let set = this.sets.get(look);
    if (!set) this.sets.set(look, (set = []));
    set.push(...a, ...b, ...c);
  }
  /** Եռանկյուն՝ երեսով դեպի տրված կետը (կամարներ և գմբեթներ ներսից)։ */
  toward(look: string, eye: V3, a: V3, b: V3, c: V3) {
    const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const faces = n[0] * (eye[0] - a[0]) + n[1] * (eye[1] - a[1]) + n[2] * (eye[2] - a[2]) > 0;
    if (faces) this.tri(look, a, b, c); else this.tri(look, a, c, b);
  }
  quad(look: string, a: V3, b: V3, c: V3, d: V3) { this.tri(look, a, b, c); this.tri(look, a, c, d); }

  /** Հարթ կտոր՝ անցքերով. `map`-ը դնում է տարածության մեջ, `flip`-ը շրջում է երեսը։ */
  poly(look: string, points: readonly P2[], map: (x: number, y: number) => V3, flip = false, holes: readonly (readonly P2[])[] = []) {
    const main = ordered(points), inner = holes.map((hole) => ordered(hole).reverse()), all = [main, ...inner].flat();
    const faces = ShapeUtils.triangulateShape(main.map(([x, y]) => new Vector2(x, y)), inner.map((hole) => hole.map(([x, y]) => new Vector2(x, y))));
    for (const [i, j, k] of faces) {
      const turned = area([all[i], all[j], all[k]]) < 0 !== flip;
      const [a, b, c] = [i, turned ? k : j, turned ? j : k].map((n) => map(...all[n]));
      this.tri(look, a, b, c);
    }
  }

  /** Պատեր ուրվագծով. `inward`՝ երեսը դեպի ներս (սենյակ), `holes`՝ անցքերը ըստ պատի համարի։ */
  walls(look: string, outline: readonly P2[], y0: number, y1: number, { inward = false, top = true, bottom = false, open = [] as readonly number[], holes = new Map<number, P2[][]>(), cap = look } = {}) {
    const points = ordered(outline);
    points.forEach(([x, z], i) => {
      if (open.includes(i)) return;
      const [nx, nz] = points[(i + 1) % points.length], long = Math.hypot(nx - x, nz - z);
      if (long < 1e-4) return;
      this.poly(look, [[0, y0], [long, y0], [long, y1], [0, y1]], (u, y) => [x + ((nx - x) * u) / long, y, z + ((nz - z) * u) / long], !inward, holes.get(i));
    });
    if (top) this.poly(cap, points, (x, z) => [x, y1, z], !inward);
    if (bottom) this.poly(cap, points, (x, z) => [x, y0, z], inward);
  }
  box(look: string, x: number, y: number, z: number, w: number, h: number, d: number) { this.walls(look, rect(w, d, x, z), y, y + h, { bottom: true }); }

  /** Ուրվագծից դեպի մեկ կետ (կոն, վրան)։ */
  spire(look: string, outline: readonly P2[], y: number, apex: V3, inward = false) {
    const points = ordered(outline);
    points.forEach(([x, z], i) => { const [nx, nz] = points[(i + 1) % points.length]; const [a, b]: V3[] = [[x, y, z], [nx, y, nz]]; if (inward) this.tri(look, a, b, apex); else this.tri(look, b, a, apex); });
    if (!inward) this.poly(look, points, (x, z) => [x, y, z]);
  }

  /** Թիթեղ դեմքով առաջ՝ z0-ից z1, անցքերով (շրջանակ, դուռ)։ */
  plate(look: string, points: readonly P2[], z0: number, z1: number, holes: readonly (readonly P2[])[] = [], back = false) {
    this.poly(look, points, (x, y) => [x, y, z1], false, holes);
    if (back) this.poly(look, points, (x, y) => [x, y, z0], true, holes);
    this.rim(look, points, z0, z1);
    for (const hole of holes) this.rim(look, hole, z0, z1, true);
  }
  /** Թիթեղի կողքը. `inside`՝ անցքի ներսի պատերը։ */
  rim(look: string, points: readonly P2[], z0: number, z1: number, inside = false) {
    const list = ordered(points);
    list.forEach(([x, y], i) => { const [nx, ny] = list[(i + 1) % list.length]; const [a, b, c, d]: V3[] = [[x, y, z1], [x, y, z0], [nx, ny, z0], [nx, ny, z1]]; if (inside) this.quad(look, d, c, b, a); else this.quad(look, a, b, c, d); });
  }

  /** three.js-ի պատրաստի մարմին (գունդ, գլան)՝ տեղափոխված։ */
  add(look: string, geometry: BufferGeometry, x: number, y: number, z: number, turn?: Matrix4) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry, at = flat.attributes.position, p = new Vector3(), set: V3[] = [];
    for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); if (turn) p.applyMatrix4(turn); set.push([p.x + x, p.y + y, p.z + z]); }
    for (let i = 0; i < set.length; i += 3) this.tri(look, set[i], set[i + 1], set[i + 2]);
  }

  done() {
    return [...this.sets].map(([look, positions]) => { const geometry = new BufferGeometry(); geometry.setAttribute("position", new Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals(); return { look, geometry }; });
  }
}

// Ինչ է անում այս ֆայլը. պատերի, թիթեղների և տանիքների երկրաչափությունը. կանչում են shapes-out.ts-ը և shapes-in.ts-ը։
