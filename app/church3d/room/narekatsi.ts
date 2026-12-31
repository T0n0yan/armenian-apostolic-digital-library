// Նարեկացու (Արմավիր) ներսի տվյալները՝ որտեղ կարելի է քայլել, ինչին մոտենալ, որտեղ են մասերի կետերը։ Ինքը տեսքը GLB-ն է։
// Չափերը նույնն են, ինչ scripts/church3d/narekatsi-room/plan.mjs-ում (տիրոջ վիդեոներից, մոտավոր)։
import type { Block } from "./detour";
import type { ChurchModel, Item, Pt, Room, V3 } from "../model";

const PICTURES = "/church3d/surb-grigor";
const box = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Քայլելու տեղ. սյուների և նստարանների տեղերը դուրս են մնում։ */
const free = (id: string, x0: number, x1: number, z0: number, z1: number): Room => ({ id, outline: box(x0, x1, z0, z1), height: 8, ceiling: "open" });
const picture = (file: string, x: number, z: number, y: number, w: number, h: number, rot: number): Item => ({ type: "icon", at: [x, z], y, w, h, rot, shape: "rect", image: `${PICTURES}/${file}.webp` });

const MODEL: ChurchModel = {
  version: 1, id: "narekatsi", name: "Սուրբ Գրիգոր Նարեկացի (Արմավիր)", tuff: "ochre",
  rooms: [
    { ...free("nave", -0.72, 0.72, -2, 6.2), part: "nav", partAt: [0, 1.6, 2.4] },
    { id: "khoran", outline: [[-2.1, -6.2], [2.1, -6.2], [2.1, -5.4], [-2.1, -5.4]], height: 5.1, ceiling: "open", apses: [{ edge: 0 }] },
    free("bema", -2.75, 2.75, -5.6, -4.6), free("chancel", -4.6, 4.6, -4.4, -2.4), free("chancel-n", -6.1, -4.6, -5.3, -2.4), free("chancel-s", 4.6, 6.1, -5.3, -2.4),
    free("aisle-n", -6, -3.95, -2, 7.5), free("aisle-s", 3.95, 6, -2, 7.7), free("back", -6, 6, 6.2, 7.4), free("entrance", -2.6, 2.6, 7.4, 10.3),
    free("stairs", -6.3, -3, 6.6, 10.2),
  ],
  vaults: [], arcades: [], masses: [], balconies: [],
  bema: { outline: [[-2.85, -4.5], [2.85, -4.5], [2.85, -5.6], [-2.85, -5.6]], height: 1.15, stairs: "sides", curtainTop: 5.25 },
  items: [
    { type: "altar", at: [0, -7.1], y: 1.15, w: 2.8, h: 2.6 },
    { type: "candlestick", at: [-1.2, -4.82], y: 0.82 }, { type: "candlestick", at: [1.2, -4.82], y: 0.82 },
    picture("mkrtutyun", -6.55, 2.9, 1.2, 1.45, 2.1, 90), picture("khachelutyun", 6.55, 2.9, 1.2, 1.5, 1.95, -90),
    picture("grigor", 6.55, -0.5, 3, 1.4, 1.76, -90), picture("tadeos", -4.5, -5.55, 1.9, 1.1, 1.5, 0), picture("bartoghimeos", 4.5, -5.55, 1.9, 1.1, 1.5, 0),
    { type: "candle-table", at: [-6.15, 6.3], rot: 90 }, { type: "candle-table", at: [-6.1, 4.95], rot: 90 }, { type: "candle-table", at: [-3.3, 7.05] }, { type: "candle-table", at: [6.15, 1.05], rot: -90 },
  ],
};

/** Սյուները և վերնատան տակի պատերը, նրանց արանքների կանգառները։ */
const SIDES = [-1, 1], blocks = SIDES.flatMap((s) => [[4.18, 5.02], [0.78, 1.62], [-2.62, -1.78], [7.58, 10.7]].map(([z0, z1]): Block => (s < 0 ? [-3.8, -2.8, z0, z1] : [2.8, 3.8, z0, z1])));
const stops: Pt[] = [6.3, 2.9, -0.5, -4].flatMap((z): Pt[] => [[0, z], ...SIDES.flatMap((s): Pt[] => [[s * 3.3, z], [s * 4.9, z]])]);

export type OwnRoom = { blocks: readonly Block[]; stops: readonly Pt[]; model: ChurchModel; pictures: string; /** Սկզբնական տեսքը ներսից (և «Նավ»-ը)։ */ enter: [V3, V3]; /** Ամբողջը վերևից։ */ above: [V3, V3]; /** Մասերի կետերը, որոնց տեղը հաշվածից ճշգրիտ է։ */ points: Readonly<Record<string, V3>> };
/** Պատրաստի ներս ունեցող եկեղեցիները (`rooms/<id>.glb`)։ */
export const OWN_ROOMS: Readonly<Record<string, OwnRoom>> = {
  narekatsi: { model: MODEL, blocks, stops, pictures: PICTURES, enter: [[0, 1.75, 6.9], [0, 3, -6]], above: [[9.5, 25, 15.5], [0, 0, 1]], points: { curtain: [2.62, 3.7, -5.35] } },
};

// Ինչ է անում այս ֆայլը. պահում է Նարեկացու ներսի տվյալները. կանչում է inside-stage.tsx-ը։
