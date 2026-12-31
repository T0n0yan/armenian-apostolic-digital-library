// Մասերի «խելքը»՝ որտեղ նստի նոր մասը և ինչ շարժվի իր հետ։ Միայն թվեր, առանց 3D-ի, որ հեշտ ստուգվի։
import { itemOf, type Item } from "./catalog";
import { rect } from "./kit";
import { outlineOf } from "./shapes-out";
import { edgesOf, isOpening, toLocal, toWorld } from "./shapes";
import type { P2, Part, Space, V3 } from "./types";

export const round = (value: number, step = 0.01) => Math.round(value / step) * step;
export const newId = () => Math.random().toString(36).slice(2, 10);
const SOLID = new Set(["wall", "free", "round", "drum", "room", "free-room", "dome"]);
const PLATFORM = new Set(["base", "bema"]);
export const isSolid = (part: Part) => SOLID.has(part.type);

const insideOf = (points: readonly P2[], x: number, z: number) => { let hit = false; points.forEach(([ax, az], i) => { const [bx, bz] = points[(i + 1) % points.length]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit; }); return hit; };

/** Մասի մակերեսի բարձրությունը այս կետում, կամ null՝ կետը դրսում է։ */
function surface(part: Part, wx: number, wz: number): number | null {
  const [x, z] = toLocal(part, wx, wz), [w, h, d] = part.size, sx = Math.abs(x) / (w / 2), sz = Math.abs(z) / (d / 2);
  if (part.type === "room" || part.type === "free-room" || isSolid(part) || PLATFORM.has(part.type)) return insideOf(outlineOf(part) ?? rect(w, d), x, z) ? part.at[1] + h : null;
  if (sx > 1 || sz > 1) return null;
  if (part.type === "gable") return part.at[1] + h * (1 - sx);
  if (part.type === "shed") return part.at[1] + h * (0.5 - x / w);
  if (part.type === "hip") return part.at[1] + h * Math.min(1, (1 - sx) * Math.max(1, w / d), (1 - sz) * Math.max(1, d / w));
  if (["cone", "umbrella", "belfry"].includes(part.type)) { const r = Math.hypot(sx, sz); return r > 1 ? null : part.at[1] + h * (part.type === "belfry" ? 0.65 + 0.35 * (1 - r) : 1 - r); }
  return part.type === "cornice" ? part.at[1] + h : null;
}

/** Մասի ներքևը այս տեղում. `on`՝ ում վրա է կանգնում։ */
export function rest(parts: readonly Part[], part: Part, x: number, z: number): { y: number; on?: string } {
  const item = itemOf(part.space, part.type), own = family(parts, part.id), free = parts.filter((other) => other.space === part.space && !own.has(other.id));
  const best = (px: number, pz: number, list: readonly Part[]) => list.reduce<{ y: number; on?: string }>((top, other) => { const y = surface(other, px, pz); return y !== null && y > top.y ? { y, on: other.id } : top; }, { y: 0 });
  if (item?.seat === "ground") return best(x, z, free.filter((other) => PLATFORM.has(other.type)));
  if (item?.seat !== "top") return { y: part.at[1], on: part.on };
  const mid = best(x, z, free), reach = ["drum", "belfry"].includes(part.type) ? 0.48 : 0.28;
  if (!mid.on) return mid;
  // Լայն մասը խորանում է թեք տանիքի մեջ, որ տակը օդ չմնա
  const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([sx, sz]) => best(...toWorld({ ...part, at: [x, 0, z] }, sx * part.size[0] * reach, sz * part.size[2] * reach), free).y).filter((y) => y > 0);
  return { y: Math.min(mid.y, ...around), on: mid.on };
}

/** Մասը և այն ամենը, ինչ իր վրա է։ */
export function family(parts: readonly Part[], id: string): Set<string> {
  const all = new Set([id]);
  for (let size = 0; size !== all.size;) { size = all.size; for (const part of parts) if (part.on && all.has(part.on)) all.add(part.id); }
  return all;
}

export function moveBy(parts: readonly Part[], id: string, dx: number, dy: number, dz: number): Part[] {
  const all = family(parts, id);
  return parts.map((part) => (all.has(part.id) ? { ...part, at: [part.at[0] + dx, part.at[1] + dy, part.at[2] + dz] } : part));
}
export function turnTo(parts: readonly Part[], id: string, rot: number): Part[] {
  const main = parts.find((part) => part.id === id)!, all = family(parts, id), next = { ...main, rot };
  return parts.map((part) => {
    if (part.id === id) return { ...part, rot: ((rot % 360) + 360) % 360 };
    if (!all.has(part.id)) return part;
    const [x, z] = toWorld(next, ...toLocal(main, part.at[0], part.at[2]));
    return { ...part, at: [x, part.at[1], z], rot: part.rot + rot - main.rot };
  });
}

/** Չափը փոխելիս վրայինները հետևում են. տանիքը մեծանում է, պատուհանը մնում է պատին, խաչը՝ գագաթին։ */
export function resize(parts: readonly Part[], id: string, size: V3): Part[] {
  const main = parts.find((part) => part.id === id)!, grow = size.map((v, i) => v - main.size[i]) as V3, ratio = size.map((v, i) => v / main.size[i]) as V3;
  const next: Part = { ...main, size, points: main.points?.map(([x, z]) => [x * ratio[0], z * ratio[2]]) };
  let list = parts.map((part) => (part.id === id ? next : part));
  for (const child of parts.filter((part) => part.on === id)) {
    const item = itemOf(child.space, child.type), [x, z] = toLocal(main, child.at[0], child.at[2]), wall = item?.seat === "wall";
    const stick = (v: number, k: 0 | 2) => (Math.abs(v) > main.size[k] * 0.2 || !wall ? v * ratio[k] : v);
    const [wx, wz] = toWorld(next, stick(x, 0), stick(z, 2)), up = item?.seat === "top" ? grow[1] : wall && child.at[1] - main.at[1] > 0.3 ? child.at[1] * (ratio[1] - 1) - main.at[1] * (ratio[1] - 1) : item?.seat === "ground" ? grow[1] : 0;
    list = moveBy(list, child.id, wx - child.at[0], up, wz - child.at[2]);
    if (item?.fit) { const side = Math.abs(Math.round((child.rot - main.rot) / 90)) % 2 === 1; list = resize(list, child.id, [Math.max(0.3, child.size[0] + grow[side ? 2 : 0]), child.size[1], Math.max(0.3, child.size[2] + grow[side ? 0 : 2])]); }
  }
  return list;
}

/** Դուռն ու պատուհանը պատից մեծ չեն դառնում, այլապես անցք չի ստացվի։ */
export function limit(parts: readonly Part[], part: Part, size: V3): V3 {
  const at = isOpening(part.type) ? parts.find((other) => other.id === part.on) : undefined, edge = at && [...edgesOf(at)].sort((a, b) => gap(a.face, part.rot) - gap(b.face, part.rot) || b.long - a.long)[0];
  if (!at || !edge) return size;
  const tall = at.size[1] * (at.type === "dome" ? 0.45 : 1) - (part.at[1] - at.at[1]);
  return [Math.max(0.1, Math.min(size[0], edge.long - 0.1)), Math.max(0.1, Math.min(size[1], tall - 0.05)), size[2]];
}

export const remove = (parts: readonly Part[], id: string) => { const all = family(parts, id); return parts.filter((part) => !all.has(part.id)); };

const largest = (parts: readonly Part[]) => [...parts].sort((a, b) => b.size[0] * b.size[2] * b.size[1] - a.size[0] * a.size[2] * a.size[1])[0];
/** Ում վրա դնել նոր մասը՝ ընտրվածի, կամ ամենամեծի։ */
function host(parts: readonly Part[], item: Item, selected?: string) {
  const same = parts.filter((part) => part.space === item.space), chosen = same.find((part) => part.id === selected), up = same.find((part) => part.id === chosen?.on);
  const fits = (part?: Part) => Boolean(part && (item.fit === "round" ? ["drum", "round"].includes(part.type) : isSolid(part)));
  return [chosen, up].find(fits) ?? (item.fit === "round" ? largest(same.filter((part) => part.type === "drum")) : undefined) ?? largest(same.filter((part) => isSolid(part) && part.type !== "drum" && part.type !== "dome"));
}
const seatY = (parts: readonly Part[], part: Part): Part => { const { y, on } = rest(parts, part, part.at[0], part.at[2]); return { ...part, at: [part.at[0], y, part.at[2]], on }; };

/** Նոր մասը՝ միանգամից ճիշտ տեղում։ `view`՝ որ կողմից է նայում մարդը (աստիճան)։ */
export function add(parts: readonly Part[], space: Space, type: string, view: number, selected?: string, more: Partial<Part> = {}): { parts: Part[]; id: string } {
  const item = itemOf(space, type)!, id = newId(), at = host(parts, item, selected), size = [...(more.size ?? item.size)] as V3;
  let part: Part = { id, type, space, at: [0, 0, 0], rot: 0, size, look: item.look, look2: item.look2, count: item.count?.[1], ...more };
  let list = [...parts];
  if (item.seat === "wall" && at) return { parts: [...list, onWall(list, at, part, item, view)], id };
  if (at && item.fit) {
    const [w, h, d] = at.size, over = { roof: 0.8, round: 0.6, around: type === "base" ? 2 : 0.5, room: 0 }[item.fit], cross = (item.fit === "roof" || item.fit === "room") && w > d;
    part = { ...part, at: [at.at[0], at.at[1] + h, at.at[2]], rot: at.rot + (cross ? 90 : 0), on: at.id, size: [(cross ? d : w) + over, item.fit === "roof" ? round(Math.min(w, d) * 0.32, 0.1) : item.fit === "room" && type === "vault" ? Math.min(w, d) / 2 : size[1], (cross ? w : d) + over] };
    if (item.fit === "round") part.count = at.count;
    if (item.look2 && item.fit === "roof") part.look2 = at.look;
    if (type === "cornice") part.at[1] -= size[1] * 0.6;
    if (type === "base") { part = { ...part, at: [at.at[0], at.at[1], at.at[2]], on: undefined }; list = moveBy(list, at.id, 0, size[1], 0).map((other) => (other.id === at.id ? { ...other, on: id } : other)); }
    return { parts: [...list, part], id };
  }
  if (item.seat === "top") { const top = largest(parts.filter((other) => other.space === space && isSolid(other))), high = type === "cross" ? highest(parts.filter((other) => other.space === space)) : top; if (high) part.at = [high.at[0], 0, high.at[2]]; if (type === "drum" && top) part.look = top.look; return { parts: [...list, seatY(list, part)], id }; }
  if (item.seat === "hang") { if (at) part = { ...part, at: [at.at[0], at.at[1] + at.size[1] - size[1] * 0.9, at.at[2]], on: at.id }; return { parts: [...list, part], id }; }
  // Գետնին՝ ազատ տեղում, մարդու նայած կողմում
  const main = largest(parts.filter((other) => other.space === space && isSolid(other)));
  if (main && !more.at) { const a = (view * Math.PI) / 180, far = space === "in" ? 0 : Math.max(main.size[0], main.size[2]) / 2 + size[2] / 2 + 1; part.at = [round(main.at[0] + Math.sin(a) * far, 0.1), main.at[1] * (space === "in" ? 1 : 0), round(main.at[2] + Math.cos(a) * far, 0.1)]; }
  return { parts: [...list, item.guide ? part : seatY(list, part)], id };
}
const highest = (parts: readonly Part[]) => [...parts].filter((part) => itemOf(part.space, part.type)?.seat !== "wall").sort((a, b) => b.at[1] + b.size[1] - a.at[1] - a.size[1])[0];

const gap = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
/** Պատին՝ այն կողմի մեջտեղում, որ մարդը տեսնում է. զբաղված է՝ դռան վերևում կամ կողքին։ Փոքր նիստի համար մասը փոքրանում է։ */
function onWall(parts: readonly Part[], at: Part, part: Part, item: Item, view: number): Part {
  const edge = [...edgesOf(at)].sort((a, b) => gap(a.face, view) - gap(b.face, view) || b.long - a.long)[0], tall = at.size[1] * (at.type === "dome" ? 0.45 : 1);
  const shrink = isOpening(part.type) ? Math.min(1, (edge.long * 0.8) / part.size[0], (tall * 0.85) / part.size[1]) : 1, size = part.size.map((v, i) => (i < 2 ? v * shrink : v)) as V3;
  const lift = Math.min((item.lift ?? 0) * tall, Math.max(0, tall - size[1] - 0.1)), mid = [(edge.from[0] + edge.to[0]) / 2, (edge.from[1] + edge.to[1]) / 2] as const, way = [(edge.to[0] - edge.from[0]) / edge.long, (edge.to[1] - edge.from[1]) / edge.long] as const;
  const busy = parts.filter((other) => other.on === at.id && gap(other.rot, edge.face) < 1 && itemOf(other.space, other.type)?.seat === "wall").map((other) => { const [ox, oz] = toLocal(at, other.at[0], other.at[2]); return { u: (ox - mid[0]) * way[0] + (oz - mid[1]) * way[1], y: other.at[1] - at.at[1], w: other.size[0], h: other.size[1] }; });
  const open = (u: number, y: number) => y >= 0 && y + size[1] <= tall - 0.1 && Math.abs(u) + size[0] / 2 <= edge.long / 2 - 0.1 && busy.every((other) => Math.abs(other.u - u) >= (other.w + size[0]) / 2 + 0.25 || y >= other.y + other.h + 0.3 || y + size[1] + 0.3 <= other.y);
  const spots: [number, number][] = [[0, lift], ...busy.map((other): [number, number] => [0, Math.max(lift, other.y + other.h + 0.35)]), ...Array.from({ length: 80 }, (_, k): [number, number] => [(k % 2 ? -1 : 1) * (1 + (k >> 1)) * 0.2, lift])];
  const [u, y] = spots.find((spot) => open(...spot)) ?? spots[0], [x, z] = toWorld(at, mid[0] + way[0] * u, mid[1] + way[1] * u);
  return { ...part, size, at: [x, at.at[1] + y, z], rot: edge.face, on: at.id };
}

// Ինչ է անում այս ֆայլը. որոշում է մասերի տեղը և կապերը. կանչում են store.ts-ը, copies.ts-ը, stage-input.ts-ը։
