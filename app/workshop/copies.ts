// Մեկ սեղմումով կրկնելը՝ պատճեն, հայելի, շարք, բոլոր կողմերում։
import { itemOf } from "./catalog";
import { isSolid, newId, rest } from "./place";
import { edgesOf, toLocal, toWorld } from "./shapes";
import type { Part } from "./types";

const find = (parts: readonly Part[], id?: string) => parts.find((part) => part.id === id);
/** Կենտրոնը, որի շուրջ է հայելին՝ տակի պատը կամ ամենամեծ մասը։ */
const center = (parts: readonly Part[], part: Part) => find(parts, part.on) ?? [...parts].filter((other) => other.space === part.space && other.id !== part.id && isSolid(other)).sort((a, b) => b.size[0] * b.size[2] - a.size[0] * a.size[2])[0];

export function copy(parts: readonly Part[], id: string) {
  const part = find(parts, id)!, a = (part.rot * Math.PI) / 180, step = part.size[0] + 0.4, next = { ...part, id: newId() };
  next.at = [part.at[0] + Math.cos(a) * step, part.at[1], part.at[2] - Math.sin(a) * step];
  const item = itemOf(part.space, part.type);
  if (item?.seat === "ground" || item?.seat === "top") Object.assign(next, (({ y, on }) => ({ at: [next.at[0], y, next.at[2]], on }))(rest(parts, next, next.at[0], next.at[2])));
  return { parts: [...parts, next], id: next.id };
}

/** Նույնը դիմացի կողմում։ */
export function mirror(parts: readonly Part[], id: string) {
  const part = find(parts, id)!, mid = center(parts, part);
  if (!mid) return null;
  const [x, z] = toLocal(mid, part.at[0], part.at[2]), r = part.rot - mid.rot, wall = itemOf(part.space, part.type)?.seat === "wall";
  const sideways = wall ? Math.abs(Math.sin((r * Math.PI) / 180)) > 0.5 : Math.abs(x) >= Math.abs(z);
  if (Math.abs(sideways ? x : z) < 0.05) return null;
  const [wx, wz] = toWorld(mid, sideways ? -x : x, sideways ? z : -z), rot = mid.rot + (sideways ? -r : 180 - r);
  const next: Part = { ...part, id: newId(), at: [wx, part.at[1], wz], rot, points: part.points?.map(([px, pz]) => [-px, pz]) };
  if (parts.some((other) => other.type === part.type && Math.hypot(other.at[0] - wx, other.at[2] - wz) < 0.1 && Math.abs(other.at[1] - part.at[1]) < 0.1)) return null;
  return { parts: [...parts, next], id: next.id };
}

const edgeAt = (host: Part, part: Part) => {
  const [x, z] = toLocal(host, part.at[0], part.at[2]);
  return edgesOf(host).map((edge, i) => { const u = ((x - edge.from[0]) * (edge.to[0] - edge.from[0]) + (z - edge.from[1]) * (edge.to[1] - edge.from[1])) / edge.long, off = Math.abs((x - edge.from[0]) * (edge.to[1] - edge.from[1]) - (z - edge.from[1]) * (edge.to[0] - edge.from[0])) / edge.long; return { edge, i, u, off: off + (u < -0.1 || u > edge.long + 0.1 ? 99 : 0) }; }).sort((a, b) => a.off - b.off)[0];
};
/** Հավասար հեռավորությամբ շարք նույն պատին։ */
export function row(parts: readonly Part[], id: string, count: number) {
  const part = find(parts, id)!, host = find(parts, part.on);
  if (!host || !isSolid(host)) return null;
  const { edge } = edgeAt(host, part);
  if (part.size[0] * count > edge.long * 0.95) return null;
  const made = Array.from({ length: count }, (_, i): Part => { const share = (i + 0.5) / count, [x, z] = toWorld(host, edge.from[0] + (edge.to[0] - edge.from[0]) * share, edge.from[1] + (edge.to[1] - edge.from[1]) * share); return { ...part, id: i ? newId() : part.id, at: [x, part.at[1], z] }; });
  return { parts: [...parts.filter((other) => other.id !== id), ...made], id };
}
/** Նույնը թմբուկի (կամ պատի) բոլոր կողմերում՝ ամեն կողմի նույն տեղում։ */
export function everySide(parts: readonly Part[], id: string) {
  const part = find(parts, id)!, host = find(parts, part.on);
  if (!host || !isSolid(host)) return null;
  const { i: own, u, edge } = edgeAt(host, part), share = u / edge.long;
  const made = edgesOf(host).flatMap((side, i): Part[] => {
    if (i === own || side.long < part.size[0] * 1.05) return [];
    const [x, z] = toWorld(host, side.from[0] + (side.to[0] - side.from[0]) * share, side.from[1] + (side.to[1] - side.from[1]) * share);
    if (parts.some((other) => other.on === host.id && other.type === part.type && Math.hypot(other.at[0] - x, other.at[2] - z) < 0.2)) return [];
    return [{ ...part, id: newId(), at: [x, part.at[1], z], rot: side.face }];
  });
  return made.length ? { parts: [...parts, ...made], id } : null;
}

// Ինչ է անում այս ֆայլը. կրկնում է մասերը. կանչում է store.ts-ը, փորձում է tests/workshop.test.ts-ը։
