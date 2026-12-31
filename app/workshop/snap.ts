// Քաշելիս օգնողը. կողքի մասերին հավասարեցնելը և պատի վրայով սահելը։ Միայն թվեր։
import { family, isSolid, rest, round } from "./place";
import { edgesOf, toWorld } from "./shapes";
import type { Part, V3 } from "./types";

const NEAR = 0.28;
const straight = (part: Part) => Math.abs(part.rot % 90) < 0.5;
const half = (part: Part, axis: 0 | 2) => { const turned = Math.abs(Math.round(part.rot / 90)) % 2 === 1; return part.size[turned ? (axis === 0 ? 2 : 0) : axis] / 2; };

/** Մոտ է ուրիշ մասի մեջտեղին կամ եզրին՝ կպնում է, այլապես՝ 5 սմ-ի քայլով։ */
export function magnet(parts: readonly Part[], part: Part, x: number, z: number): [number, number] {
  const own = family(parts, part.id), near = parts.filter((other) => other.space === part.space && !own.has(other.id) && isSolid(other));
  return ([[x, 0], [z, 2]] as const).map(([value, axis]) => {
    let best = round(value, 0.05), far = NEAR;
    for (const other of near) {
      const marks = [other.at[axis]];
      if (straight(part) && straight(other)) { const a = half(part, axis), b = half(other, axis); marks.push(other.at[axis] - b - a, other.at[axis] + b + a, other.at[axis] - b + a, other.at[axis] + b - a); }
      for (const mark of marks) if (Math.abs(mark - value) < far) [best, far] = [mark, Math.abs(mark - value)];
    }
    return best;
  }) as [number, number];
}

/** Գետնին կամ վերևում կանգնածի նոր տեղը։ */
export function slide(parts: readonly Part[], part: Part, x: number, z: number): { at: V3; on?: string } {
  const [sx, sz] = magnet(parts, part, x, z), { y, on } = rest(parts, part, sx, sz);
  return { at: [sx, y, sz], on };
}

export type Ray = { from: V3; way: V3 };
/** Որ պատին է դիպչում ճառագայթը. հաշվվում է թվերով, որովհետև պատուհանի տեղում պատն արդեն անցք է։ */
export function wallAt(parts: readonly Part[], part: Part, ray: Ray): { host: Part; at: V3; rot: number } | null {
  let found: { host: Part; at: V3; rot: number } | null = null, near = Infinity;
  for (const host of parts) {
    if (host.space !== part.space || !isSolid(host)) continue;
    const tall = host.type === "dome" ? host.size[1] * 0.45 : host.size[1];
    for (const edge of edgesOf(host)) {
      const a = (edge.face * Math.PI) / 180, nx = Math.sin(a), nz = Math.cos(a), slope = ray.way[0] * nx + ray.way[2] * nz;
      if (slope > -0.02) continue;
      const [x0, z0] = toWorld(host, ...edge.from), [x1, z1] = toWorld(host, ...edge.to);
      const t = ((x0 - ray.from[0]) * nx + (z0 - ray.from[2]) * nz) / slope;
      if (t <= 0 || t >= near) continue;
      const x = ray.from[0] + ray.way[0] * t, y = ray.from[1] + ray.way[1] * t, z = ray.from[2] + ray.way[2] * t;
      const ux = (x1 - x0) / edge.long, uz = (z1 - z0) / edge.long, u = (x - x0) * ux + (z - z0) * uz;
      if (u < -0.3 || u > edge.long + 0.3 || y < host.at[1] - 1 || y > host.at[1] + tall + 1) continue;
      const w = part.size[0] / 2 + 0.03, mid = edge.long / 2;
      let along = edge.long > w * 2 ? Math.min(edge.long - w, Math.max(w, u)) : mid;
      if (Math.abs(along - mid) < 0.18) along = mid;
      const top = host.at[1] + Math.max(0, tall - part.size[1] - 0.03), low = Math.min(top, Math.max(host.at[1], y - part.size[1] / 2));
      near = t;
      found = { host, at: [x0 + ux * along, low < host.at[1] + 0.2 ? host.at[1] : round(low, 0.05), z0 + uz * along], rot: edge.face };
    }
  }
  return found;
}

// Ինչ է անում այս ֆայլը. հաշվում է քաշվող մասի տեղը. կանչում է stage-input.ts-ը։
