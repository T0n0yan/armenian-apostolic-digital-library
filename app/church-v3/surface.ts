import type { ArtId } from "./art";
import type { Layout } from "./layout";
import { clamp, mix } from "./motion";

export type Point = readonly [x: number, y: number];
/** Քարտի չորս անկյունը՝ ձախ վերև, աջ վերև, աջ ներքև, ձախ ներքև։ */
export type Corners = readonly [Point, Point, Point, Point];

/** Մեկ նկարը էկրանին. `corners`՝ px-ով, `size`՝ քարտի չափը մինչև թեքելը, `crop`՝ պատկերի որ մասն է երևում, `focus`՝ կտրելիս որ մասն է մնում (0՝ ձախը, վերևը, 1՝ աջը, ներքևը)։ */
export type Plane = {
  id: ArtId; corners: Corners; size: { width: number; height: number }; crop: [number, number]; focus: readonly [x: number, y: number];
  /** Քարտը իր վերևի և ներքևի եզրերով թեթև կամար է (px), `fit`՝ որքան է փոքր հիմնականից։ */
  bow: number; fit: number;
  color: number; alpha: number; lit: number; radius: number; shade: number;
  /** Որքան են մարած եզրերը (0…1, ցանկի էջի նկարը. որտեղ են մարում՝ layout.ts, hero.fade)։ */
  fade: number;
  /** Եզրի գույնը. էջը բացելիս եզրը մարում է (`fade`)։ */
  rim: readonly [number, number, number];
};

/** Թեք քարտի անկյունները՝ քարտի լայնությամբ ու բարձրությամբ, կենտրոնից (տիրոջ ընտրած մեղմ թեքությունը, 2026-12-24)։ */
const LEAN: Corners = [[-0.4555, -0.4635], [0.5545, -0.5365], [0.4475, 0.5105], [-0.547, 0.4905]];
/** Որքան ավելի լայն տեղ է բռնում թեք քարտը, քան իր լայնությունն է։ */
export const SPREAD = 1.102;
/** Քարտի մեջտեղից մինչև ամենաաջ անկյունը (քարտի լայնությամբ)։ */
export const RIGHT = LEAN[1][0];
/** Հարևան քարտը որքան է փոքր։ */
const SMALLER = 0.16;
/** Կամարի բարձրությունը՝ քարտի բարձրության համեմատ։ */
const BOW = 0.012;

type Mat3 = readonly [number, number, number, number, number, number, number, number, number];

/** Ուղիղ քարտը (−0.5…0.5) դնում է չորս անկյունների մեջ՝ հեռանկարով (3×3, սյուներով)։ */
function warp([p0, p1, p2, p3]: Corners): Mat3 {
  const [ax, bx, cx] = [p1[0] - p2[0], p3[0] - p2[0], p0[0] - p1[0] + p2[0] - p3[0]];
  const [ay, by, cy] = [p1[1] - p2[1], p3[1] - p2[1], p0[1] - p1[1] + p2[1] - p3[1]];
  const whole = ax * by - bx * ay;
  const g = (cx * by - bx * cy) / whole;
  const h = (ax * cy - cx * ay) / whole;
  const across = [p1[0] - p0[0] + g * p1[0], p1[1] - p0[1] + g * p1[1], g] as const;
  const down = [p3[0] - p0[0] + h * p3[0], p3[1] - p0[1] + h * p3[1], h] as const;
  return [...across, ...down, p0[0] + (across[0] + down[0]) / 2, p0[1] + (across[1] + down[1]) / 2, 1 + (g + h) / 2];
}

function through(m: Mat3, u: number, v: number): Point {
  const w = m[2] * u + m[5] * v + m[8];
  return [(m[0] * u + m[3] * v + m[6]) / w, (m[1] * u + m[4] * v + m[7]) / w];
}

const SHEET = warp(LEAN);

/**
 * Սլայդի քարտը. `away`՝ քանի նկար է հեռու հիմնականից (1՝ ներքևում, -1՝ վերևում)։
 * Բոլոր քարտերը մեկ ընդհանուր մակերեսի վրա են, դրա համար կողք կողքի եզրերը զուգահեռ են, արանքը՝ նույնը։
 */
export function cardOn({ card }: Layout, away: number): { corners: Corners; bow: number; fit: number } {
  const far = Math.abs(away);
  const fit = 1 - SMALLER * clamp(far);
  const along = far < 1 ? far - (SMALLER * far * far) / 2 : 1 - SMALLER / 2 + (1 - SMALLER) * (far - 1);
  const place = Math.sign(away) * (along + card.gap * far);
  const at = (u: number, v: number): Point => {
    const [x, y] = through(SHEET, u * fit, v * fit + place);
    return [card.x + x * card.width, card.y + y * card.height];
  };
  return { corners: [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)], bow: BOW * card.height, fit };
}

/** Ուղիղ կանգնած նկարի անկյունները։ */
export const boxCorners = ({ left, top, width, height }: { left: number; top: number; width: number; height: number }): Corners =>
  [[left, top], [left + width, top], [left + width, top + height], [left, top + height]];

export const moveCorners = (corners: Corners, x: number, y: number) => corners.map((point) => [point[0] + x, point[1] + y] as const) as unknown as Corners;
export const blendCorners = (a: Corners, b: Corners, t: number) => a.map((point, at) => [mix(point[0], b[at][0], t), mix(point[1], b[at][1], t)] as const) as unknown as Corners;

/** Նույնը վիդեոքարտի համար. քարտի կետը (y-ը դեպի վեր) → էկրանի −1…1։ */
export function planeMatrix({ width, height }: Layout, corners: Corners): Float32Array {
  const m = warp(corners);
  const column = (x: number, y: number, w: number, way: number) => [way * ((2 * x) / width - w), way * (w - (2 * y) / height), way * w];
  return new Float32Array([...column(m[0], m[1], m[2], 1), ...column(m[3], m[4], m[5], -1), ...column(m[6], m[7], m[8], 1)]);
}

// Ինչ է անում այս ֆայլը. սլայդերի թեք քարտերի ձևն ու տեղը էկրանին. կանչում են scene.ts-ը, moves.ts-ը և renderer.ts-ը։
