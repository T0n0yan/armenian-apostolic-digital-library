import { clamp, mix } from "./motion";
import { PICTURE } from "./placeholder";

export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; bend: number; scale: number };
export type Layout = {
  width: number;
  height: number;
  /** Հեռախոս (կանգնած). հիմնական թեք նկարը, տակը տեքստը՝ ապակու վրա։ */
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
  words: { left: number; top: number; width: number; height: number };
  /** Տեքստի տակի ապակին (glass.ts), `pad`՝ ներսի լուսանցքը։ */
  panel: { left: number; top: number; width: number; height: number; pad: number };
  /** Հեռախոսի կետերի մեջտեղը (y) և բաժինների անունների պատուհանը (dots.tsx), `row`՝ մեկ անվան բարձրությունը։ */
  dots: number;
  names: { left: number; top: number; width: number; height: number; row: number };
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

/** Հեռախոսի նկարների թեքությունը՝ դեսկթոփինի մոտ կեսը։ Միշտ նույնն է՝ և՛ կանգնած, և՛ շարժվելիս (տիրոջ որոշում)։ */
const TILT = { rx: -0.34, ry: -0.44, rz: -0.2, bend: 0.045 };
/** Թեքված նկարի բարձրությունն էկրանին՝ իր լայնության համեմատ։ */
const TALL = 0.68;
/** Հաջորդ նկարի վերևը ապակու հետևում է՝ միայն կոճակների տողի տակ, որ տեքստին չխանգարի (rem)։ */
const TUCK = 4.5;

/** Վերնագրի ամենամեծ չափը. հեռախոսում փոքր է, պլանշետում՝ մեծ (px)։ */
const titleCap = (width: number, upright: boolean) => (!upright ? 60 : width < 560 ? 26 : 40);

/** Բոլոր չափերը CSS px-ով են. 3D խորքը 0 կետում 1 միավորը = 1px, այդ պատճառով HTML-ն ու 3D-ն ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number, rem = 16, head = 17, foot = 86): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const side = sideOf(width);
  const top = head + rem * 2.75;
  const planeWidth = upright ? Math.min(width - side * 2, (height * 0.42) / ratio, 760) : Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio);
  const plane = { width: planeWidth, height: planeWidth * ratio };
  const flat: Pose = { x: 0, y: upright ? height * 0.06 : 0, z: 0, rx: 0, ry: 0, rz: 0, bend: 0, scale: 1 };
  const tilt = { z: -height * 0.07, rx: -0.556, ry: -0.84, rz: -0.393, bend: 0.045, scale: 1.073 };
  // Հեռախոս. ապակին բոլոր էկրաններում նստած է մենյուի կոճակի վրա (`foot`՝ v3.css. կոճակից վերև և ներքև նույն տարածությունն է), մնացած տեղը նկարներինն է
  const small = height < 672; // նույն սահմանը, ինչ v3.css-ում
  // Նեղ էկրանում կամ մեծ տառաչափի դեպքում տեքստը մեկ տող ավելի է
  const longer = width < rem * 21 ? (rem > 16 ? 1.75 : 0) : width < rem * 25 ? 1.25 : 0;
  const pad = small ? 14 : 18;
  const glassWidth = Math.min(width - 20, rem * 40);
  // Հեռախոսի վերնագիրը փոքր է (titleCap). երկու տողից ազատված տեղը նկարինն է
  const saved = Math.max(0, Math.min(40, (glassWidth - pad * 2) / LONGEST_WORD / 0.64) - titleCap(width, true)) * 2.24;
  // Փոքր տառաչափի դեպքում վերնագիրը չի փոքրանում (այն էկրանի լայնությունից է), դրա տեղը ավելացնում ենք
  const wordsHeight = rem * ((small ? 11.75 : 13.25) + longer) + Math.max(0, 16 - rem) * 5 - saved;
  const cardTop = top + rem * 0.6;
  const glassHeight = wordsHeight + pad * 2;
  const lowest = height - foot - glassHeight;
  const free = Math.max(120, lowest - 12 - cardTop);
  const cardWidth = upright ? Math.min(width - side * 2, (free * 0.9) / TALL, 760) : plane.width;
  const seen = cardWidth * TALL;
  // Նկարի և ապակու, նկարի և նախորդ նկարի արանքը նույնն է. երկար էկրանում ավելացած տեղում երևում է նախորդը
  const air = 12 + Math.min(24, (free - seen) * 0.2);
  const middle = lowest - air - seen / 2;
  const panel = { left: (width - glassWidth) / 2, top: lowest, width: glassWidth, height: glassHeight, pad };
  const words = { left: panel.left + pad, top: panel.top + pad, width: glassWidth - pad * 2, height: wordsHeight };
  // Կետերը նկարի մեջտեղից երկու կետ ներքև են, որտեղ թեք նկարի կողքը ազատ է, բայց ապակուն չեն հասնում
  const dots = Math.min(middle + rem * 3, lowest - rem * 5);
  // Անունների պատուհանը կետերի մոտ է՝ վերևի կոճակների և տեքստի ապակու արանքում
  const row = Math.min(Math.max(44, rem * 2.5), (lowest - 12 - top - 8 - 16) / 6);
  const namesWidth = Math.min(glassWidth, rem * 20.5);
  const namesHeight = row * 6 + 16;
  const names = { left: panel.left + glassWidth - namesWidth, top: clamp(dots - namesHeight / 2, top + 8, lowest - 12 - namesHeight), width: namesWidth, height: namesHeight, row };
  const card = { width: cardWidth, height: upright ? cardWidth * ratio : plane.height, up: seen + air, down: panel.top + glassHeight - rem * TUCK + seen / 2 - middle };
  const rest: Pose = upright ? { ...flat, ...TILT, x: cardWidth * -0.02, y: height / 2 - middle } : { ...tilt, x: width * 0.21, y: 0 };
  const start: Pose = upright ? rest : { ...rest, y: rest.y - height * 0.85, z: -height * 0.3, rx: -0.95, ry: -0.35, scale: 0.9 };
  const room = upright ? width - side * 2 : width / 2 + rest.x - plane.width * 0.32 - side;
  const wide = Math.min(room, (height * (upright ? 0.31 : 0.4)) / ratio);
  const shelfTop = top + (upright ? rem * 0.75 : rem * 1.5);
  const shelf = { left: side, top: shelfTop, width: wide, height: wide * ratio, column: upright ? side : side + room + rem * (width < 960 ? 1.5 : 3), title: shelfTop + wide * ratio + rem * 1.25 };
  const stand: Pose = { ...flat, x: shelf.left + shelf.width / 2 - width / 2, y: height / 2 - shelf.top - shelf.height / 2, scale: shelf.width / plane.width };
  return { width, height, upright, rem, plane, gap: upright ? width : plane.height * 1.182, card, side, top, words, panel, dots, names, shelf, rest, start, stand, flat };
}

/** Հեռախոսի նկարի դիրքը. `away`՝ քանի նկար է հեռու հիմնականից (1՝ ներքևում է, ապակու տակից դուրս եկած, -1՝ վերևում)։ Արագությունը հիմնականի տեղում նույնն է երկու կողմից։ */
export function phonePose({ rest, card }: Layout, away: number): Pose {
  const { up, down } = card;
  return { ...rest, y: rest.y - (away > 0 ? up * away + (down - up) * away * away : up * away) };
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
  return layoutFor(stage.clientWidth, height, parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, parseFloat(scrollPaddingTop) || 17, parseFloat(scrollPaddingBottom) || 86);
}

/** Վերնագրերի ամենաերկար բառը (տառ). տառաչափը սրանից է, որ բոլոր վերնագրերը նույն չափի լինեն։ Թեստը ստուգում է։ */
export const LONGEST_WORD = 17;

/** Վերնագրի տառաչափը և տողի լայնությունը. ձախ եզրից մինչև նկար։ HTML վերնագիրն էլ սրանից է վերցնում (director, resize)։ */
export function titleStyle({ width, height, upright, side, plane, rest, words }: Layout) {
  const room = upright ? words.width : width / 2 + rest.x - plane.width * 0.32 - side;
  const size = Math.min(titleCap(width, upright), height * 0.085, room / LONGEST_WORD / 0.64);
  return { size, width: room, spacing: size * -0.015, lineHeight: size * 1.12 };
}

/** Վերնագրի վերևի ձախ անկյունը սլայդում, բաժնի ցանկում և բացված էջում (`tall`՝ վերնագրի բարձրությունը)։ */
export function titlePlace(layout: Layout, tall: number, size: number) {
  const { height, upright, plane, flat, side, shelf } = layout;
  const middle = height / 2 - flat.y;
  return {
    left: side,
    deckLeft: upright ? layout.words.left : side,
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
