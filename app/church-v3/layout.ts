import { clamp } from "./motion";
import { PICTURE } from "./placeholder";

export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; bend: number; scale: number };
export type Layout = {
  width: number;
  height: number;
  /** Հեռախոս (կանգնած). նկարները հերթով կողքի են, ոչ թե ներքև։ */
  upright: boolean;
  /** 1rem-ը px-ով (ընթերցողի տառաչափից է կախված)։ */
  rem: number;
  plane: { width: number; height: number };
  gap: number;
  bar: number;
  /** Հեռախոսում՝ նկարի վերևի եզրը։ */
  top: number;
  rest: Pose;
  start: Pose;
  flat: Pose;
};

const ratio = PICTURE.height / PICTURE.width;

/** Բոլոր չափերը CSS px-ով են. 3D խորքը 0 կետում 1 միավորը = 1px, այդ պատճառով HTML-ն ու 3D-ն ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number, rem = 16): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const planeWidth = upright ? Math.min(width * 0.86, (height * 0.4) / ratio, 640) : Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio);
  const plane = { width: planeWidth, height: planeWidth * ratio };
  const top = clamp(height * 0.16, 96, 180);
  const flat: Pose = { x: 0, y: upright ? height * 0.06 : 0, z: 0, rx: 0, ry: 0, rz: 0, bend: 0, scale: 1 };
  const rest: Pose = upright
    ? { x: 0, y: height / 2 - top - plane.height / 2, z: 0, rx: -0.16, ry: -0.42, rz: -0.03, bend: 0.045, scale: 1.02 }
    : { x: width * 0.17, y: 0, z: -height * 0.07, rx: -0.556, ry: -0.84, rz: -0.393, bend: 0.045, scale: 1.073 };
  const start: Pose = upright
    ? { ...rest, x: width * 0.5, z: -height * 0.35, ry: -1.1, scale: 0.9 }
    : { ...rest, y: -height * 0.85, z: -height * 0.3, rx: -0.95, ry: -0.35, scale: 0.9 };
  return { width, height, upright, rem, plane, gap: upright ? plane.width * 1.07 : plane.height * 1.182, bar: upright ? 0 : 10, top, rest, start, flat };
}

/** Վերնագրի տառաչափը. նույն հաշվարկն է, ինչ v3.css-ի .v3-title-ում (պահել միասին)։ */
export function titleStyle(title: string, { width, height, upright }: Layout) {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length), 6);
  const most = (upright ? Math.min(width * 0.125, height * 0.08, 72) : Math.min(width * 0.07, height * 0.13, 120)) * (title.length > 24 ? 0.72 : 1);
  const size = Math.min(most, (width * (upright ? 0.82 : 0.46)) / longest / 0.68);
  return { size, width: width * (upright ? 0.86 : 0.54), spacing: size * -0.015, lineHeight: size * 1.12 };
}

/** Վերնագրի վերևի ձախ անկյունը սլայդում և բացված էջում (`tall`՝ վերնագրի բարձրությունը)։ */
export function titlePlace(layout: Layout, tall: number, size: number) {
  const { width, height, upright, plane, top, flat, rem } = layout;
  const left = upright ? width * 0.07 : Math.max(width * 0.0625, rem * 1.25);
  const middle = height / 2 - flat.y;
  return {
    left,
    deck: upright ? top + plane.height + rem * 3.4 : height * 0.45 - tall,
    hero: upright ? middle + plane.height / 2 - size * 0.5 : middle - tall / 2,
  };
}

/** Շրջվող փոքր քարտը. պառկած հեռախոսում տեղ չկա՝ null։ */
export function cardSize({ height, upright, rem }: Layout) {
  const width = upright ? rem * 7.8 : Math.min(rem * 13.4, height * 0.3);
  return { width, height: width / 1.7, border: upright ? 3 : 4 };
}

export function cardPlace(layout: Layout) {
  const { width, height, upright, plane, top, rem } = layout;
  if (!upright && height <= 520) return null;
  const card = cardSize(layout);
  const x = upright ? width / 2 : Math.max(width * 0.0625, rem * 1.25) + card.width / 2;
  const y = upright ? top + plane.height - rem * 2.4 + card.height / 2 : height - rem * 2.5 - card.height / 2;
  return { x: x - width / 2, y: height / 2 - y };
}

// Ինչ է անում այս ֆայլը. էկրանի չափից հաշվում է նկարի չափը և 3D դիրքերը (հանգիստ, մուտք, ուղիղ)։
