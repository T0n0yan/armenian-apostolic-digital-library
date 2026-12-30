// Տեսարանի տեսախցիկը. որտեղ է գիրքը էկրանին (մետր → px)
import sceneData from "../../assets/bible/scene.json";
import { loadImage, type createParts } from "./gl-parts";

const LIGHTS = ["day", "moon", "c1", "c2", "c3"] as const;
type Light = (typeof LIGHTS)[number];
export type Kind = "p" | "d";
type Window4 = [number, number, number, number];
export type LitSet = { scale: Record<Light, number>; textures: WebGLTexture[] };
type SceneSide = {
  V: { ww: number; wh: number; wx: number; wy: number; cx: number; ny: number; H: number };
  CR: number[];
  C: number[][];
  S: Record<string, Record<Light, number>>;
};
export type View = {
  kind: Kind; camera: SceneSide["V"]; candles: number[][]; open: LitSet; crop: LitSet; closed: LitSet | null; table: Window4; near: Window4;
};

const IMAGES = import.meta.glob<string>("../../assets/bible/*.webp", { query: "?url&no-inline", import: "default", eager: true });
/** Գրքի նկարի հասցեն՝ անունով (khA, cloth, p_open_day…)։ */
export const bibleImage = (name: string) => IMAGES[`../../assets/bible/${name}.webp`];

/** Բեռնում է հեռախոսի (p) կամ լայն էկրանի (d) նկարները. ամեն լույս առանձին նկար է։ */
export async function loadView(kind: Kind, parts: ReturnType<typeof createParts>): Promise<View> {
  const scene = (sceneData as unknown as Record<Kind, SceneSide>)[kind];
  const load = async (name: string): Promise<LitSet | null> => scene.S[name]
    ? { scale: scene.S[name], textures: (await Promise.all(LIGHTS.map((light) => loadImage(bibleImage(`${kind}_${name}_${light}`))))).map(parts.texture) }
    : null;
  const [open, crop, closed] = await Promise.all(["open", "crop", "closed"].map(load));
  if (!open || !crop) throw new Error("Գրքի նկարները չկան");
  const { V, CR } = scene;
  return {
    kind, camera: V, candles: scene.C, open, crop, closed,
    table: [V.wx - V.ww / 2, V.wy - V.wh / 2, V.ww, V.wh],
    near: [CR[0], CR[1], CR[2] - CR[0], CR[3] - CR[1]],
  };
}

export type Placing = { scale: number; left: number; bottom: number; width: number; height: number };

/** Որքան մեծ և որտեղ։ pan 0՝ փակ գիրքը մեջտեղում, 1՝ բաց գիրքը։ */
export function placeView(view: View, width: number, height: number, pan: number): Placing {
  const { camera: v, table } = view;
  const phone = view.kind === "p";
  const bar = phone ? 64 : 60;
  const fits = phone ? Math.min(width / 0.348, (height - bar) / 0.585) : Math.min(width / 0.86, (height - bar) / 0.452);
  const scale = Math.max(fits, width / v.ww, height / v.wh);
  const middle = phone ? 0.1505 : 0.2 - 0.134 * pan;
  let bottom = -0.207 - bar / scale;
  if (phone) bottom -= Math.max(0, (height - bar) / scale - 0.6) * 0.35;
  return {
    scale, width, height,
    left: Math.min(Math.max(middle - width / 2 / scale, table[0]), table[0] + v.ww - width / scale),
    bottom: Math.min(Math.max(bottom, table[1]), table[1] + v.wh - height / scale),
  };
}

export type Point = [number, number];

export function toScreen(view: View, at: Placing, x: number, y: number, z = 0): Point {
  const v = view.camera;
  const grow = v.H / (v.H - z);
  return [(v.cx + (x - v.cx) * grow - at.left) * at.scale, at.height - (v.ny + (y - v.ny) * grow - at.bottom) * at.scale];
}

/** Բաց էջի կետը էկրանին. side −1՝ ձախ, 1՝ աջ, u՝ կռնակից դեպի դուրս, v՝ ներքևից վերև (0..1)։ */
export function pageToScreen(view: View, at: Placing, side: number, u: number, v: number): Point {
  const z = 0.028 * (1.25 * (1 - Math.exp(-u * 9)) - 0.42 * u * u) + 0.002 + 0.0036 * u ** 3 * Math.sin(v * 5 + side);
  return toScreen(view, at, side * 0.3 * u, (v - 0.5) * 0.372, z);
}

// Ինչ է անում այս ֆայլը. բեռնում է տեսարանի նկարները և հաշվում, թե գիրքը որտեղ է էկրանին։ Կանչում է stage.ts-ը։
