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
  /** Կայքի սյունակի ձախ եզրը (հետ կոճակը, վերնագիրը, տեքստը)։ */
  side: number;
  gap: number;
  /** Վերևի տողի (հետ, որոնում) ներքևի եզրը։ */
  top: number;
  /** Բաժնի ցանկի էջում՝ նկարի տեղը և ցանկի սյունակի սկիզբը։ */
  shelf: { left: number; top: number; width: number; height: number; column: number; title: number };
  rest: Pose;
  start: Pose;
  /** Նկարը բաժնի ցանկի էջում՝ ուղիղ, իր տեղում։ */
  stand: Pose;
  flat: Pose;
};

/** Նկարների և քարտի կլորացումը՝ կայքի քարտերինը (--radius-card)։ */
export const RADIUS = 22;

/** Կայքի էջերի սյունակը (PageShell «content», 940px). այստեղից սկսվում է հետ կոճակը բոլոր էջերում։ */
export const sideOf = (width: number) => (width < 560 ? 16 : width < 960 ? 30 : width / 2 - 428);

const ratio = PICTURE.height / PICTURE.width;

/** Բոլոր չափերը CSS px-ով են. 3D խորքը 0 կետում 1 միավորը = 1px, այդ պատճառով HTML-ն ու 3D-ն ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number, rem = 16, head = 17): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const side = sideOf(width);
  const top = head + rem * 2.75;
  const planeWidth = upright ? Math.min(width * 0.96, (height * (height < 620 ? 0.27 : 0.34)) / ratio, 760) : Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio);
  const plane = { width: planeWidth, height: planeWidth * ratio };
  const flat: Pose = { x: 0, y: upright ? height * 0.06 : 0, z: 0, rx: 0, ry: 0, rz: 0, bend: 0, scale: 1 };
  // Հեռախոսում՝ նույն թեքությունը, ինչ դեսկթոփում. վերնագիրը վերևում ձախից է, նկարը՝ դրա տակ, աջից
  const tilt = { z: -height * 0.07, rx: -0.556, ry: -0.84, rz: -0.393, bend: 0.045, scale: 1.073 };
  // Տեքստի և կոճակների ներքևը (2 տող վերնագիր, 3–5 տող տեքստ). նկարը դրանից վերև չի գալիս
  const textEnd = top + rem * (width < 360 ? 16.4 : 14.6);
  const middle = Math.max(height * 0.6, textEnd + plane.height * 0.53);
  const rest: Pose = upright ? { ...tilt, x: width * 0.045, y: height / 2 - middle } : { ...tilt, x: width * 0.21, y: 0 };
  const start: Pose = { ...rest, y: rest.y - height * 0.85, z: -height * 0.3, rx: -0.95, ry: -0.35, scale: 0.9 };
  const room = upright ? width - side * 2 : width / 2 + rest.x - plane.width * 0.32 - side;
  const wide = Math.min(room, (height * (upright ? 0.31 : 0.4)) / ratio);
  const shelfTop = top + (upright ? rem * 0.75 : rem * 1.5);
  const shelf = { left: side, top: shelfTop, width: wide, height: wide * ratio, column: upright ? side : side + room + rem * (width < 960 ? 1.5 : 3), title: shelfTop + wide * ratio + rem * 1.25 };
  const stand: Pose = { ...flat, x: shelf.left + shelf.width / 2 - width / 2, y: height / 2 - shelf.top - shelf.height / 2, scale: shelf.width / plane.width };
  return { width, height, upright, rem, plane, gap: plane.height * 1.182, side, top, shelf, rest, start, stand, flat };
}

/** Էկրանի չափերը՝ բեմից (v3-stage). վերևի տողի տեղը CSS-ն է հաշվում (Telegram-ի և հեռախոսի վերևի գոտիներով)։ */
export function measureLayout(stage: HTMLElement, height = stage.clientHeight) {
  return layoutFor(stage.clientWidth, height, parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, parseFloat(getComputedStyle(stage).scrollPaddingTop) || 17);
}

/** Վերնագրերի ամենաերկար բառը (տառ). տառաչափը սրանից է, որ բոլոր վերնագրերը նույն չափի լինեն։ Թեստը ստուգում է։ */
export const LONGEST_WORD = 17;

/** Վերնագրի տառաչափը և տողի լայնությունը. ձախ եզրից մինչև նկար։ HTML վերնագիրն էլ սրանից է վերցնում (director, resize)։ */
export function titleStyle({ width, height, upright, side, plane, rest }: Layout) {
  const room = upright ? width - side * 2 : width / 2 + rest.x - plane.width * 0.32 - side;
  const size = Math.min(upright ? 40 : 60, height * 0.085, room / LONGEST_WORD / 0.64);
  return { size, width: room, spacing: size * -0.015, lineHeight: size * 1.12 };
}

/** Վերնագրի վերևի ձախ անկյունը սլայդում, բաժնի ցանկում և բացված էջում (`tall`՝ վերնագրի բարձրությունը)։ */
export function titlePlace(layout: Layout, tall: number, size: number) {
  const { height, upright, plane, top, flat, rem, side, shelf } = layout;
  const middle = height / 2 - flat.y;
  return {
    left: side,
    deck: upright ? top + rem * 0.75 : height * 0.45 - tall,
    list: shelf.title,
    hero: upright ? middle + plane.height / 2 - size * 0.5 : middle - tall / 2,
  };
}

/** Սլայդը փոխելիս տեքստն այսքան px է գնում նկարի հետ (HTML-ը և 3D վերնագիրը՝ նույնը)։ */
export const textTravel = ({ upright, rem }: Layout) => rem * (upright ? 5 : 9);

/** Շրջվող փոքր քարտը. ցածր էկրանում տեղ չկա՝ null (cardPlace)։ */
export function cardSize({ height, upright, rem }: Layout) {
  const width = upright ? rem * 7.8 : Math.min(rem * 13.4, height * 0.3);
  return { width, height: width / 1.7, border: 1.5 };
}

export function cardPlace(layout: Layout) {
  const { width, height, upright, rem } = layout;
  if (height <= (upright ? 620 : 520)) return null;
  const card = cardSize(layout);
  const x = layout.side + card.width / 2;
  const y = height - rem * (upright ? 1.75 : 2.5) - card.height / 2;
  return { x: x - width / 2, y: height / 2 - y };
}

// Ինչ է անում այս ֆայլը. էկրանի չափից հաշվում է նկարի չափը և 3D դիրքերը (հանգիստ, մուտք, ուղիղ)։
