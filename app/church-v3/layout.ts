import { clamp, mix } from "./motion";
import { PICTURE } from "./placeholder";

export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; bend: number; scale: number };
export type Layout = {
  width: number;
  height: number;
  /** Հեռախոս (կանգնած). մեկ մեծ կանգնած նկար, տակը տեքստը։ */
  upright: boolean;
  /** 1rem-ը px-ով (ընթերցողի տառաչափից է կախված)։ */
  rem: number;
  plane: { width: number; height: number };
  /** Կայքի սյունակի ձախ եզրը (հետ կոճակը, վերնագիրը, տեքստը)։ */
  side: number;
  /** Մատի քաշած որքանն է մեկ նկար (px)։ */
  gap: number;
  /** Հեռախոսի սլայդերի նկարը (դեսկթոփում՝ նույնը, ինչ `plane`), և որքան է այն գնում վերև ու որքանից է գալիս ներքևից (px)։ */
  card: { width: number; height: number; up: number; down: number };
  /** Վերևի տողի (հետ, որոնում) ներքևի եզրը։ */
  top: number;
  /** Հեռախոսի սլայդի տեքստը՝ վերնագրից մինչև կոճակների ներքևը։ */
  words: { top: number; height: number };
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

/** Հեռախոսում նկարը կանգնած ուղիղ է, իսկ ճանապարհի մեջտեղում թեքվում ու կորանում է՝ ինչպես դեսկթոփում (`back`՝ որքան է հեռանում)։ */
const SWING = { rx: -0.42, ry: -0.56, rz: -0.24, bend: 0.055, back: 0.12 };
/** Հաջորդ նկարի ծայրը, որ երևում է էկրանի ներքևում (px)։ */
export const PEEK = 24;

/** Բոլոր չափերը CSS px-ով են. 3D խորքը 0 կետում 1 միավորը = 1px, այդ պատճառով HTML-ն ու 3D-ն ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number, rem = 16, head = 17, foot = 84): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const side = sideOf(width);
  const top = head + rem * 2.75;
  const planeWidth = upright ? Math.min(width - side * 2, (height * 0.42) / ratio, 760) : Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio);
  const plane = { width: planeWidth, height: planeWidth * ratio };
  const flat: Pose = { x: 0, y: upright ? height * 0.06 : 0, z: 0, rx: 0, ry: 0, rz: 0, bend: 0, scale: 1 };
  const tilt = { z: -height * 0.07, rx: -0.556, ry: -0.84, rz: -0.393, bend: 0.045, scale: 1.073 };
  // Հեռախոս. ներքևից վերև՝ հաջորդ նկարի ծայրը, կոճակները, տեքստը, մնացածը նկարինն է։ Նեղ էկրանում կոճակները մենյուի կոճակից վերև են, լայնում՝ կողքին
  const small = height < 672; // նույն սահմանը, ինչ v3.css-ում
  const floor = height - (foot - 84);
  // Մեծ տառաչափի դեպքում տեքստը մեկ տող ավելի է
  const wordsHeight = rem * ((small ? 12.5 : 14) + (rem > 16 && width < rem * 21 ? 1.5 : 0));
  const words = { top: floor - (width < rem * 24.3 ? 80 : 42) - wordsHeight, height: wordsHeight };
  const cardTop = top + rem * 0.6;
  const free = Math.max(120, words.top - rem * (small ? 0.7 : 1.1) - cardTop);
  const cardWidth = upright ? Math.min(width - side * 2, free / 0.7, 760) : plane.width;
  const cardHeight = upright ? Math.min(free, cardWidth * 1.45) : plane.height;
  const middle = cardTop + free / 2;
  const card = { width: cardWidth, height: cardHeight, up: middle + cardHeight / 2 + 40, down: floor - PEEK - middle + cardHeight / 2 };
  const rest: Pose = upright ? { ...flat, y: height / 2 - middle } : { ...tilt, x: width * 0.21, y: 0 };
  const start: Pose = upright ? rest : { ...rest, y: rest.y - height * 0.85, z: -height * 0.3, rx: -0.95, ry: -0.35, scale: 0.9 };
  const room = upright ? width - side * 2 : width / 2 + rest.x - plane.width * 0.32 - side;
  const wide = Math.min(room, (height * (upright ? 0.31 : 0.4)) / ratio);
  const shelfTop = top + (upright ? rem * 0.75 : rem * 1.5);
  const shelf = { left: side, top: shelfTop, width: wide, height: wide * ratio, column: upright ? side : side + room + rem * (width < 960 ? 1.5 : 3), title: shelfTop + wide * ratio + rem * 1.25 };
  const stand: Pose = { ...flat, x: shelf.left + shelf.width / 2 - width / 2, y: height / 2 - shelf.top - shelf.height / 2, scale: shelf.width / plane.width };
  return { width, height, upright, rem, plane, gap: upright ? width : plane.height * 1.182, card, side, top, words, shelf, rest, start, stand, flat };
}

/** Հեռախոսի նկարի դիրքը. `away`՝ քանի նկար է հեռու հիմնականից (0՝ ուղիղ կանգնած, 1՝ ներքևում սպասում է, -1՝ վերևում արդեն չի երևում)։ */
export function phonePose({ rest, card, height }: Layout, away: number): Pose {
  const far = Math.abs(away);
  // Աստիճանը՝ որ կանգնելուց առաջ վերջին փոքր թեքությունը չերկարի
  const swing = Math.sin(Math.PI * clamp(far)) ** 1.5;
  const y = away > 0 ? -card.down * far * (0.7 + 0.3 * far) : card.up * far * (0.3 + 0.7 * far);
  return { ...rest, y: rest.y + y, z: -height * SWING.back * swing, rx: SWING.rx * swing, ry: SWING.ry * swing, rz: SWING.rz * swing, bend: SWING.bend * swing };
}

/** Սլայդերի նկարի 1 միավորը (PICTURE-ի չափով) քանի px է։ */
export const pictureUnit = ({ upright, plane, card }: Layout) => (upright ? card.height / Math.min(PICTURE.tall, (PICTURE.width * card.height) / card.width) : plane.width / PICTURE.width);

/** Նկարի շրջանակը և որ մասն է երևում. 0՝ հեռախոսի կանգնած նկարը, 1՝ ցանկի ու թեմայի պառկածը։ Միայն շրջանակն է փոխվում, նկարը չի ձգվում։ */
export function frameOf(layout: Layout, flat: number): { size: { width: number; height: number }; crop: [number, number] } {
  const { upright, plane, card } = layout;
  if (!upright) return { size: plane, crop: [1, 1] };
  const unit = mix(pictureUnit(layout), plane.width / PICTURE.width, flat);
  const size = { width: mix(card.width, plane.width, flat), height: mix(card.height, plane.height, flat) };
  return { size, crop: [size.width / unit / PICTURE.width, size.height / unit / PICTURE.tall] };
}

/** Էկրանի չափերը՝ բեմից (v3-stage). վերևի տողի տեղը CSS-ն է հաշվում (Telegram-ի և հեռախոսի վերևի գոտիներով)։ */
export function measureLayout(stage: HTMLElement, height = stage.clientHeight) {
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(stage);
  return layoutFor(stage.clientWidth, height, parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, parseFloat(scrollPaddingTop) || 17, parseFloat(scrollPaddingBottom) || 84);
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
  const { height, upright, plane, flat, side, shelf } = layout;
  const middle = height / 2 - flat.y;
  return {
    left: side,
    deck: upright ? layout.words.top : height * 0.45 - tall,
    list: shelf.title,
    hero: upright ? middle + plane.height / 2 - size * 0.5 : middle - tall / 2,
  };
}

/** Շրջվող փոքր քարտը. հեռախոսում և ցածր էկրանում չկա՝ null (cardPlace)։ */
export function cardSize({ height, rem }: Layout) {
  const width = Math.min(rem * 13.4, height * 0.3);
  return { width, height: width / 1.7, border: 1.5 };
}

export function cardPlace(layout: Layout) {
  const { width, height, upright, rem } = layout;
  const card = cardSize(layout);
  if (upright || height <= 520) return null;
  return { x: layout.side + card.width / 2 - width / 2, y: height / 2 - (height - rem * 2.5 - card.height / 2) };
}

/** Մեկ սլայդի չափը սքռոլի միավորներով (wheel.ts). որքան լայն է էկրանը, այնքան նկարներն իրարից հեռու են։ */
export const wheelStep = ({ width, height }: Layout) => clamp((0.5 * width) / height, 0.6, 1.2);

// Ինչ է անում այս ֆայլը. էկրանի չափից հաշվում է նկարի չափը և 3D դիրքերը (հանգիստ, մուտք, ուղիղ)։
