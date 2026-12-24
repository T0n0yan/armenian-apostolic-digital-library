import { clamp, mix } from "./motion";

/** `tall`՝ նույն նկարը հեռախոսի համար. վերևից ու ներքևից ավելի երկար, մեջտեղի մասը հենց պառկած նկարն է։ */
export const PICTURE = { width: 1200, height: 742, tall: 1240 };

export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; bend: number; scale: number };
export type Layout = {
  width: number;
  height: number;
  /** Հեռախոս (կանգնած). հիմնական թեք նկարը, տակը տեքստը՝ ապակու վրա։ */
  upright: boolean;
  /** Համակարգչի մեծ էկրան. լայն սյունակ, մեծ վերնագիր, թեմաները տեքստի տակ, բաժինների անունները՝ ներքևի տողում։ */
  roomy: boolean;
  /** 1rem-ը px-ով (ընթերցողի տառաչափից է կախված)։ */
  rem: number;
  plane: { width: number; height: number };
  /** Կայքի սյունակի ձախ եզրը (հետ կոճակը, վերնագիրը, տեքստը)։ */
  side: number;
  /** Ցանկի և թեմաների էջերի ավելի լայն սյունակի ձախ եզրը (1120px)։ */
  wide: number;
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
  /** Դեսկթոփի սլայդի տեքստի սկիզբը (y). վերնագիրը սրա վրա է նստած։ */
  anchor: number;
  /** Հեռախոսի որոնման դաշտը՝ տեքստի ապակու տակ, մենյուի կոճակի կողքին։ */
  find: { left: number; top: number; width: number; height: number };
  /** Ցանկի և ընթերցման էջերի նկարը (նույնն է, էջից էջ անցնելիս տեղում է). դեսկթոփում՝ սյունակի աջում, հեռախոսում՝ վերնագրի վերևում (`title`՝ վերնագրի վերևի եզրը)։ */
  hero: { left: number; top: number; width: number; height: number; title: number };
  /** Թեմայի էջի վերնագրի վերևի եզրը (նկար չկա, միանգամից վերնագիրն է)։ */
  read: number;
  rest: Pose;
  start: Pose;
  /** Նկարը ցանկի և ընթերցման էջերում՝ ուղիղ, իր տեղում (`hero`)։ */
  stand: Pose;
};

/** Նկարների կլորացումը՝ կայքի քարտերինը (--radius-card)։ */
export const RADIUS = 22;

/** Կայքի էջերի սյունակը (PageShell «content», 940px). այստեղից սկսվում է հետ կոճակը բոլոր էջերում։ */
export const sideOf = (width: number) => (width < 560 ? 16 : width < 960 ? 30 : width / 2 - 428);
/** Ցանկի և թեմաների էջերի սյունակը՝ 1120px, որ ձախում մոդելն ու ցանկը, աջում տեքստը տեղավորվեն (տիրոջ ընտրած «Ա» տարբերակ, 2026-12-23)։ */
export const wideOf = (width: number) => (width < 1180 ? sideOf(Math.min(width, 959)) : width / 2 - 560);

/** Դեսկթոփի նկարի ամենամեծ լայնությունը. լայն էկրանում էլ տեքստն ու նկարը մնում են կայքի սյունակում, մեջտեղում (px)։ */
const WIDEST = 640;
/** Համակարգչի սլայդերի սյունակը (px)։ */
const BROAD = 1240;

const ratio = PICTURE.height / PICTURE.width;

/** Նկարների թեքությունը. թեթև, որ նկարը նայի դեպի մարդը և պարզ երևա (տիրոջ որոշում, 2026-12-24)։ Միշտ նույնն է՝ և՛ կանգնած, և՛ շարժվելիս։ */
const TILT = { rx: -0.14, ry: -0.2, rz: -0.07, bend: 0.03 };
const WIDE_TILT = { rx: -0.16, ry: -0.34, rz: -0.1, bend: 0.035 };
/** Թեքված նկարի բարձրությունն էկրանին՝ իր լայնության համեմատ։ */
const TALL = 0.68;
/** Հաջորդ նկարի վերևը ապակու հետևում է՝ միայն կոճակների տողի տակ, որ տեքստին չխանգարի (rem)։ */
const TUCK = 4.5;

/** Վերնագրի ամենամեծ չափը. հեռախոսում փոքր է, պլանշետում՝ մեծ (px)։ */
const titleCap = (width: number, upright: boolean, roomy = false) => (roomy ? 52 : !upright ? 40 : width < 560 ? 24 : 34);

/** Բոլոր չափերը CSS px-ով են. 3D խորքը 0 կետում 1 միավորը = 1px, այդ պատճառով HTML-ն ու 3D-ն ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number, rem = 16, head = 17, foot = 86): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const roomy = !upright && width >= 1100 && height >= 620; // նույն սահմանը, ինչ v3.css-ում
  const side = roomy ? Math.max(40, (width - BROAD) / 2) : sideOf(width);
  const wide = wideOf(width);
  const top = head + rem * 2.75;
  const planeWidth = upright ? Math.min(width - side * 2, (height * 0.42) / ratio, 760) : Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio, WIDEST);
  const plane = { width: planeWidth, height: planeWidth * ratio };
  const still = { z: 0, rx: 0, ry: 0, rz: 0, bend: 0 };
  const tilt = { ...WIDE_TILT, z: -height * 0.03, scale: 1 };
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
  const namesHeight = row * 6 + 16;
  const namesWidth = Math.min(glassWidth, rem * 20.5);
  // Դեսկթոփում կետերը էկրանի աջ եզրին են, բարձրության մեջտեղում. պատուհանը բացվում է հենց դրանց տեղում
  const wideRow = Math.min(44, (height - 32) / 6);
  const names = !upright ? { left: width - rem * 21.5, top: height / 2 - wideRow * 3 - 8, width: rem * 21, height: wideRow * 6 + 16, row: wideRow } : { left: panel.left + glassWidth - namesWidth, top: clamp(dots - namesHeight / 2, top + 8, lowest - 12 - namesHeight), width: namesWidth, height: namesHeight, row };
  const card = { width: cardWidth, height: upright ? cardWidth * ratio : plane.height, up: seen + air, down: panel.top + glassHeight - rem * TUCK + seen / 2 - middle };
  const rest: Pose = upright ? { ...still, ...TILT, scale: 1, x: cardWidth * -0.02, y: height / 2 - middle } : { ...tilt, x: width / 2 - side - planeWidth * (roomy ? 0.5 : 0.52), y: roomy ? rem : 0 };
  const start: Pose = upright ? rest : { ...rest, y: rest.y - height * 0.85, z: -height * 0.3, rx: -0.6, ry: -0.2, scale: 0.9 };
  const heroWidth = Math.min(...(upright ? [width - side * 2, (height * 0.31) / ratio] : [rem * 18, (width - wide * 2) * 0.36, (height * 0.4) / ratio]));
  const heroTop = top + rem * (upright ? 0.75 : 1.5);
  const hero = { left: upright ? (width - heroWidth) / 2 : width - wide - heroWidth, top: heroTop, width: heroWidth, height: heroWidth * ratio, title: heroTop + (upright ? heroWidth * ratio + rem * 1.25 : rem * 0.25) };
  const read = heroTop + rem * (upright ? 0 : 0.25);
  const stand: Pose = { ...still, x: hero.left + heroWidth / 2 - width / 2, y: height / 2 - hero.top - hero.height / 2, scale: heroWidth / plane.width };
  const low = height <= 520; // նույն սահմանը, ինչ v3.css-ում
  const line = Math.min(titleCap(width, false, roomy), height * 0.085) * 1.12;
  const anchor = Math.max(top + rem * (low ? 0.25 : 1.75) + line * 2, low ? 0 : height * (roomy ? 0.31 : 0.295));
  const bottom = (foot - 62) / 2;
  const menu = width - (width < 960 ? 12 : 24) - 62;
  const find = { left: panel.left, top: height - bottom - 57, width: Math.min(panel.left + glassWidth, menu - 10) - panel.left, height: 52 };
  return { width, height, upright, roomy, rem, plane, gap: upright ? width : plane.height * 1.182, card, side, wide, top, words, panel, dots, names, anchor, find, hero, read, rest, start, stand };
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

/** Վերնագրի տառաչափը և տողի լայնությունը. ձախ եզրից մինչև նկար, իսկ թեմայի էջում (`page`, նկար չկա)՝ ամբողջ սյունակը։ HTML վերնագիրն էլ սրանից է վերցնում (director, resize)։ */
export function titleStyle({ width, height, upright, roomy, side, wide, plane, rem, hero, rest, words }: Layout, page = false) {
  // Նույն վերնագիրը պիտի տեղավորվի և՛ սլայդում, և՛ ընթերցման էջում (նկարից ձախ)
  const room = upright ? words.width : Math.min(width / 2 + rest.x - plane.width * 0.52 - side - rem * (roomy ? 2 : 0.5), hero.left - rem * 2 - wide);
  const size = Math.min(titleCap(width, upright, roomy), height * 0.085, room / LONGEST_WORD / 0.64);
  return { size, width: page ? width - wide * 2 : room, spacing: size * -0.015, lineHeight: size * 1.12 };
}

/** Վերնագրի վերևի ձախ անկյունը սլայդում և մյուս էջերում (`tall`՝ վերնագրի բարձրությունը)։ */
export function titlePlace({ upright, side, wide, hero, read, words, anchor }: Layout, tall: number) {
  return { left: wide, read, deckLeft: upright ? words.left : side, deck: upright ? words.top : anchor - tall, page: hero.title };
}

/** Մեկ սլայդի չափը սքռոլի միավորներով (wheel.ts). որքան լայն է էկրանը, այնքան նկարներն իրարից հեռու են։ */
export const wheelStep = ({ width, height }: Layout) => clamp((0.5 * width) / height, 0.6, 1.2);

// Ինչ է անում այս ֆայլը. էկրանի չափից հաշվում է նկարի չափը և 3D դիրքերը (հանգիստ, մուտք, ուղիղ)։
