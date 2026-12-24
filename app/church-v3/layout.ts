import { clamp, mix } from "./motion";
import { RIGHT, SPREAD } from "./surface";

/** Նկարը. `full`՝ ամբողջ բարձրությունը, `height`՝ մեջտեղի մասը (երբ WebGL չկա)։ */
export const PICTURE = { width: 1200, height: 742, full: 800 };

type Box = { left: number; top: number; width: number; height: number };
export type Layout = {
  width: number;
  height: number;
  /** Հեռախոս (կանգնած). նկարը վերևում, ապակին՝ ներքևում։ Մյուսներում ապակին ձախում է, նկարը՝ աջում։ */
  upright: boolean;
  /** Համակարգչի մեծ էկրան. լայն սյունակ, թեմաները տեքստի տակ, բաժինների անունները՝ ներքևի տողում։ */
  roomy: boolean;
  /** 1rem-ը px-ով (ընթերցողի տառաչափից է կախված)։ */
  rem: number;
  /** Կայքի սյունակի ձախ եզրը (հետ կոճակը, ապակին)։ */
  side: number;
  /** Ցանկի և թեմաների էջերի ավելի լայն սյունակի ձախ եզրը (1120px)։ */
  wide: number;
  /** Վերևի տողի (հետ, որոնում) ներքևի եզրը։ */
  top: number;
  /** Մատի քաշած որքանն է մեկ նկար (px)։ */
  drag: number;
  /** Սլայդերի հիմնական քարտը. `x`, `y`՝ մեջտեղը, `gap`՝ արանքը հարևանի հետ (քարտի բարձրությամբ)։ */
  card: { x: number; y: number; width: number; height: number; gap: number };
  /** Տեքստի ապակին (glass.ts), `round`՝ անկյունները։ */
  panel: Box & { round: number };
  /** Ապակու ներսը՝ վերնագրից մինչև կոճակների ներքևը, `text` և `button`՝ տառաչափերը, `act`՝ կոճակի բարձրությունը, `inset`՝ տեքստը որքան է ներս կոճակներից։ */
  words: Box & { text: number; button: number; act: number; inset: number };
  /** Որոնման դաշտը՝ ապակու մեջ, կոճակների տակ։ */
  find: Box;
  /** Հեռախոսի կետերի մեջտեղը (y) և բաժինների անունների պատուհանը (dots.tsx), `row`՝ մեկ անվան բարձրությունը։ */
  dots: number;
  names: Box & { row: number };
  /** Վերնագրերը. `deck`՝ սլայդինը (միշտ մեկ տող), `page`՝ ցանկի և թեմաների էջերինը։ */
  titles: { deck: { size: number; width: number }; page: { size: number; width: number } };
  /** Ցանկի էջի նկարը՝ էջի վերևում, եզրից եզր, ներքևում մարող (`title`՝ վերնագրի վերևի եզրը, նկարի վրա)։ */
  hero: Box & { title: number; fade: Fade };
  /** Թեմայի էջի վերնագրի վերևի եզրը (նկար չկա, միանգամից վերնագիրն է)։ */
  read: number;
};

/** Կլորացումը (docs/DESIGN.md)՝ ապակին և նկարի քարտը 28, ներսի կոճակներն ու դաշտը 16 (v3.css), արանքը դրանց տարբերությունն է՝ 12։ */
export const ROUND = 28;
const PAD = 12;
/** Ցանկի էջի նկարի մարելը, նկարի չափով. `down`՝ որտեղից է սկսում մարել դեպի ներքև, `side`՝ երկու կողքերի և `top`՝ վերևի մարող մասը։ Նույնը 3D-ում (shaders.ts) և HTML-ում (placeholder.ts)։ */
export type Fade = { down: number; side: number; top: number };
/** Կտրելիս նկարի որ մասն է մնում, որ գլխավորը միշտ երևա. `card`՝ սլայդում (0՝ ձախը, 1՝ աջը), `page`՝ ցանկի էջում (0՝ վերևը, 1՝ ներքևը)։ */
const FOCUS: Record<string, { card: number; page: number }> = {
  sacraments: { card: 0.52, page: 0.6 }, rites: { card: 0.6, page: 0.6 }, liturgy: { card: 0.5, page: 0.12 },
  year: { card: 0.45, page: 0.5 }, conduct: { card: 0.36, page: 0.6 }, know: { card: 0.27, page: 0.6 },
};
export const focusOf = (slug: string) => FOCUS[slug] ?? { card: 0.5, page: 0.5 };

/** Կայքի էջերի սյունակը (PageShell «content», 940px). այստեղից սկսվում է հետ կոճակը բոլոր էջերում։ */
export const sideOf = (width: number) => (width < 560 ? 16 : width < 960 ? 30 : width / 2 - 428);
/** Ցանկի և թեմաների էջերի սյունակը՝ 1120px, որ ձախում մոդելն ու ցանկը, աջում տեքստը տեղավորվեն (տիրոջ ընտրած «Ա» տարբերակ, 2026-12-23)։ */
export const wideOf = (width: number) => (width < 1180 ? sideOf(Math.min(width, 959)) : width / 2 - 560);

/** Համակարգչի սլայդերի սյունակը (px)։ */
const BROAD = 1240;
const ratio = PICTURE.height / PICTURE.width;

/** Վերնագրերի ամենաերկար բառը (տառ). էջերի վերնագրի չափը սրանից է, որ բոլորը նույն չափի լինեն։ Թեստը ստուգում է։ */
export const LONGEST_WORD = 17;
/** Բաժինների ամենաերկար անունը (տառ). սլայդի վերնագիրը միշտ մեկ տող է։ */
export const LONGEST_TITLE = 26;
/** Սլայդի տեքստի տողի լայնությունը (em). սրանով բոլոր տեքստերը ամեն էկրանում երկու տող են, մինչև `LONGEST_INTRO` տառ։ */
const LINE = 21.2;
export const LONGEST_INTRO = 64;

/** Էջերի վերնագրի ամենամեծ չափը (px)։ */
const titleCap = (width: number, upright: boolean, roomy: boolean) => (roomy ? 52 : !upright ? 40 : width < 560 ? 24 : 34);

type Screen = { width: number; height: number; rem: number; top: number; foot: number; upright: boolean; roomy: boolean; side: number };

/** Ապակին և դրա ներսը։ Բոլոր սլայդերում նույնն է. մեկ տող վերնագիր, երկու տող տեքստ, կոճակներ, որոնում։ */
function glassFor({ width, height, rem, top, foot, upright, roomy, side }: Screen) {
  const low = height <= 520; // նույն սահմանը, ինչ v3.css-ում. որոնումը վերևի տողում է
  const k = upright ? 1 : rem / 16;
  const panelWidth = upright ? Math.min(width - PAD * 2, 936) : Math.min(500 * k, (width - side * 2) * 0.46);
  const inset = upright || low ? 4 : 16 * k;
  const above = upright || low ? 16 : 28 * k;
  const inner = panelWidth - PAD * 2;
  const wide = inner - inset * 2;
  const deck = { size: Math.min(upright ? (width < 560 ? 20.5 : 26) : 27 * k, wide / LONGEST_TITLE / 0.64), width: wide };
  const text = Math.min(rem * (upright ? 1 : 1.0625), wide / LINE);
  const act = low ? 42 : 48 * k;
  const wordsHeight = deck.size * 1.2 + (upright ? 5 : low ? 4 : 10 * k) + text * (upright || low ? 2.84 : 3.1) + (upright || low ? 14 : 22 * k) + (roomy ? 98 * k : 0) + act;
  const field = low ? 0 : act; // որոնումը նույն չափն է, ինչ կոճակները
  const gap = low ? 0 : 8;
  const panelHeight = above + wordsHeight + gap + field + PAD;
  // Հեռախոսում մենյուի կոճակը ապակուց դուրս է՝ տակը, նույն աջ եզրին (`foot`՝ v3.css. կոճակը և նույն տարածությունը դրանից վերև ու ներքև)
  const left = upright ? (width - panelWidth) / 2 : side;
  const panelTop = upright ? height - foot + (foot - 62) / 2 - PAD - panelHeight : clamp((height - panelHeight) / 2, top + 8, Math.max(top + 8, height - (roomy ? 125 : 12) - panelHeight));
  const panel = { left, top: panelTop, width: panelWidth, height: panelHeight, round: ROUND };
  const words = { left: left + PAD, top: panelTop + above, width: inner, height: wordsHeight, text, button: Math.min(rem * 0.9375, inner / 21), act, inset };
  const find = { left: words.left, top: words.top + wordsHeight + gap, width: inner, height: field };
  return { panel, words, find, deck };
}

/** Բոլոր չափերը CSS px-ով են, այդ պատճառով HTML-ն ու WebGL-ը ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number, rem = 16, head = 17, foot = 86): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const roomy = !upright && width >= 1100 && height >= 620; // նույն սահմանը, ինչ v3.css-ում
  const side = roomy ? Math.max(40, (width - BROAD) / 2) : sideOf(width);
  const wide = wideOf(width);
  const top = head + rem * 2.75;
  const { panel, words, find, deck } = glassFor({ width, height, rem, top, foot, upright, roomy, side });
  const right = panel.left + panel.width;

  // Քարտը. հեռախոսում ապակուց վեր երևում է հաջորդի սկիզբը, վերևում՝ նախորդի վերջը. համակարգչում ապակուն չի դիպչում,
  // աջ եզրը սյունակինն է։ Բարձրությունը 440-ից մեծ չէ, որ մեծ էկրանում էլ թերթելը դանդաղ ու հանգիստ մնա (տիրոջ որոշում, 2026-12-24)
  const free = upright ? Math.max(120, panel.top - 40 - top - 13) : Math.min(height * (height < 520 ? 0.56 : 0.52), 440);
  const edge = width - Math.max(40, side);
  const cardWidth = upright ? Math.min((width - 14) / SPREAD, 560) : Math.min((edge - right - rem * 1.5) / SPREAD, free * 1.45);
  const cardHeight = upright ? Math.min(free, cardWidth * 0.82) : Math.min(free, cardWidth / 1.3);
  const card = upright
    ? { x: width / 2, y: panel.top - 40 - cardHeight / 2, width: cardWidth, height: cardHeight, gap: 0.075 }
    : { x: edge - cardWidth * RIGHT, y: height / 2 - (roomy ? rem : 0), width: cardWidth, height: cardHeight, gap: 0.085 };

  const dots = Math.min(card.y, panel.top - rem * 5);
  // Անունների պատուհանը կետերի մոտ է՝ վերևի կոճակների և տեքստի ապակու արանքում
  const row = upright ? Math.min(Math.max(44, rem * 2.5), (panel.top - 12 - top - 8 - 16) / 6) : Math.min(44, (height - 32) / 6);
  const list = row * 6 + 16;
  const listWidth = Math.min(width - 20, rem * 20.5);
  // Դեսկթոփում կետերը էկրանի աջ եզրին են, բարձրության մեջտեղում. պատուհանը բացվում է հենց դրանց տեղում
  const names = upright
    ? { left: Math.min(right, width - 10) - listWidth, top: clamp(dots - list / 2, top + 8, panel.top - 12 - list), width: listWidth, height: list, row }
    : { left: width - rem * 21.5, top: (height - list) / 2, width: rem * 21, height: list, row };

  // Ցանկի էջի նկարը. հեռախոսում նկարի համամասնությամբ է՝ ոչինչ չի կտրվում, վերնագիրը մարող եզրի տակ է (տիրոջ խնդրանք, 2026-12-24),
  // Telegram-ի և հեռախոսի վերևի գոտուց ներքև։ Համակարգչում մեջտեղում է, 1600-ից լայն չէ (որ չլղոզվի), եզրերը մարում են։
  // Պառկած հեռախոսում աջում է, որ տեքստը կարդացվի (նույն հաշվարկը՝ v3.css)
  const low = !upright && height <= 520;
  const heroHeight = upright ? (width * PICTURE.full) / PICTURE.width : Math.min(height * 0.56, 660);
  const heroWidth = upright ? width : low ? width * 0.6 : Math.min(width, 1600);
  const heroTop = upright && width < 560 ? Math.max(0, head - 17) : 0;
  const hero = {
    left: low ? width - heroWidth : (width - heroWidth) / 2, top: heroTop, width: heroWidth, height: heroHeight,
    title: Math.max(top + rem, upright ? heroTop + heroHeight - rem * 0.5 : heroHeight - rem * 8.6),
    fade: { down: upright ? 0.5 : 0.3, side: upright ? 0 : 0.3, top: heroTop > 0 ? 0.2 : 0 },
  };
  const read = top + rem * (upright ? 0.75 : 1.75);

  // Էջերի վերնագիրը
  const old = Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio, 640);
  const room = upright ? Math.min(width - 20, rem * 40) - (height < 672 ? 28 : 36) : width - side * 2 - old * (roomy ? 1.02 : 1.04) - rem * (roomy ? 2 : 0.5);
  const page = { size: Math.min(titleCap(width, upright, roomy), height * 0.085, room / LONGEST_WORD / 0.64), width: upright ? room : width - wide * 2 };
  return { width, height, upright, roomy, rem, side, wide, top, drag: upright ? width : cardHeight * 1.1, card, panel, words, find, dots, names, titles: { deck, page }, hero, read };
}

/** Նկարի ո՞ր մասն է երևում այս չափի քարտում. լցնում է քարտը, չի ձգվում։ */
export function cropOf({ width, height }: { width: number; height: number }): [number, number] {
  const box = (width / height) * (PICTURE.full / PICTURE.width);
  return box > 1 ? [1, 1 / box] : [box, 1];
}

/** Քարտի չափը սլայդում (0) և ցանկի էջում (1)։ */
export const sizeOf = ({ card, hero }: Layout, open: number) => ({ width: mix(card.width, hero.width, open), height: mix(card.height, hero.height, open) });

/** Էկրանի չափերը՝ բեմից (v3-stage). վերևի տողի տեղը CSS-ն է հաշվում (Telegram-ի և հեռախոսի վերևի գոտիներով)։ */
export function measureLayout(stage: HTMLElement, height = stage.clientHeight) {
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(stage);
  return layoutFor(stage.clientWidth, height, parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, parseFloat(scrollPaddingTop) || 17, parseFloat(scrollPaddingBottom) || 86);
}

/** Վերնագրի տառաչափը և տողերը. `deck`՝ սլայդում, `topic`՝ թեմայի էջում (նկար չկա, ամբողջ սյունակը)։ HTML վերնագիրն էլ սրանից է (page-parts.ts)։ */
export function titleStyle({ titles, width, wide }: Layout, at: "deck" | "list" | "topic" = "list") {
  const { size, width: room } = at === "deck" ? titles.deck : titles.page;
  return { size, width: at === "topic" ? width - wide * 2 : room, spacing: size * -0.015, lineHeight: size * (at === "deck" ? 1.2 : 1.12) };
}

/** Մեկ սլայդի չափը սքռոլի միավորներով (wheel.ts). որքան լայն է էկրանը, այնքան նկարներն իրարից հեռու են։ */
export const wheelStep = ({ width, height }: Layout) => clamp((0.5 * width) / height, 0.6, 1.2);

// Ինչ է անում այս ֆայլը. էկրանի չափից հաշվում է սլայդի և էջերի բոլոր տեղերը (ապակի, քարտ, կետեր, վերնագրեր). կանչում են director.ts-ը, title.tsx-ը և page-parts.ts-ը։
