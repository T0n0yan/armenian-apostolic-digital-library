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
  /** Համակարգչի մեծ էկրան. լայն սյունակ, բաժինների անունները՝ ներքևի տողում։ */
  roomy: boolean;
  /** 1rem-ը px-ով (ընթերցողի տառաչափից է կախված)։ */
  rem: number;
  /** Կայքի սյունակի ձախ եզրը, բոլոր էջերում նույնը (հետ կոճակը, ապակին, տեքստը)։ */
  side: number;
  /** Վերևի տողի (հետ, որոնում) ներքևի եզրը։ */
  top: number;
  /** Մատի քաշած որքանն է մեկ նկար (px)։ */
  drag: number;
  /** Սլայդերի հիմնական քարտը. `x`, `y`՝ մեջտեղը, `gap`՝ արանքը հարևանի հետ (քարտի բարձրությամբ)։ */
  card: { x: number; y: number; width: number; height: number; gap: number };
  /** Տեքստի ապակին (glass.ts), `round`՝ անկյունները, `notch`՝ հեռախոսում աջ ներքևի կտրվածքը մենյուի կոճակի շուրջը (կողմը և ներսի անկյունը)։ */
  panel: Box & { round: number; notch?: { size: number; round: number } };
  /** Ապակու ներսը՝ վերնագրից մինչև կոճակների ներքևը, `text` և `button`՝ տառաչափերը, `act`՝ կոճակի բարձրությունը։ */
  words: Box & { text: number; button: number; act: number };
  /** Որոնման դաշտը՝ ապակու մեջ, կոճակների տակ։ */
  find: Box;
  /** Հեռախոսի կետերի մեջտեղը (y) և բաժինների անունների պատուհանը (dots.tsx), `row`՝ մեկ անվան բարձրությունը։ */
  dots: number;
  names: Box & { row: number };
  /** Վերնագրերը. `deck`՝ սլայդինը (միշտ մեկ տող), `page`՝ ցանկի և թեմաների էջերինը։ */
  titles: { deck: { size: number; width: number }; page: { size: number; width: number } };
  /** Ցանկի էջի նկարը՝ էջի վերևում, եզրից եզր, ներքևում մարող (`title`՝ վերնագրի վերևի եզրը, նկարի վրա)։ */
  hero: Box & { title: number; fade: Fade };
  /** Թեմայի էջի վերնագրի վերևի եզրը. `plain`՝ առանց նկարի, `face`՝ հեռախոսում նկարի մարող մասի վրա, `art`՝ նկարի բարձրությունը (0՝ համակարգչում նկար չկա)։ */
  read: { plain: number; face: number; art: number };
};

/** Սլայդի մեկ կանոնը (docs/DESIGN.md). կոճակների և որոնման կլորացումը 16 է, ապակու չորս կողմի լուսանցքը նույնն է,
 * իսկ ապակու և նկարի քարտի կլորացումը = 16 + լուսանցքը, որ բոլոր անկյունները իրար զուգահեռ լինեն։ */
const INNER = 16;
/** Մենյուի կոճակը (site-nav.tsx) և ապակու կտրվածքի հեռավորությունը դրանից։ */
const MENU = { size: 62, gap: 8 };
/** Ցանկի էջի նկարի մարելը, նկարի չափով. `down`՝ որտեղից է սկսում մարել դեպի ներքև, `side`՝ երկու կողքերի և `top`՝ վերևի մարող մասը։ Նույնը 3D-ում (shaders.ts) և HTML-ում (placeholder.ts)։ */
export type Fade = { down: number; side: number; top: number };
/** Կտրելիս նկարի որ մասն է մնում, որ գլխավորը միշտ երևա. `card`՝ սլայդում (0՝ ձախը, 1՝ աջը), `page`՝ ցանկի էջում (0՝ վերևը, 1՝ ներքևը)։ */
const FOCUS: Record<string, { card: number; page: number }> = {
  sacraments: { card: 0.52, page: 0.6 }, rites: { card: 0.6, page: 0.6 }, liturgy: { card: 0.5, page: 0.12 },
  year: { card: 0.45, page: 0.5 }, conduct: { card: 0.36, page: 0.6 }, know: { card: 0.27, page: 0.6 },
};
export const focusOf = (slug: string) => FOCUS[slug] ?? { card: 0.5, page: 0.5 };

/** Կայքի բոլոր էջերի մեկ սյունակը (PageShell, 1180px, docs/DESIGN.md). սլայդերը, ցանկերը և թեմաները նույն եզրից են սկսվում (տիրոջ որոշում, 2026-12-24)։ Նույնը՝ v3.css, --side։ */
export const sideOf = (width: number) => (width < 560 ? 14 : width < 960 ? 24 : width < 1180 ? 32 : width / 2 - 558);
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
  const edge = width < 960 ? 12 : Math.max(24, (width - 1180) / 2 + 24); // մենյուի կոճակի աջ եզրը (site-nav.tsx)
  const panelWidth = upright ? width - edge * 2 : Math.min(500 * k, (width - side * 2) * 0.46);
  const pad = upright ? 16 : low ? 14 : 20 * k;
  const inner = panelWidth - pad * 2;
  const deck = { size: Math.min(upright ? (width < 560 ? 20.5 : 26) : 27 * k, inner / LONGEST_TITLE / 0.64), width: inner };
  const text = Math.min(rem * (upright ? 1 : 1.0625), inner / LINE);
  const act = low ? 42 : upright ? 50 : 48 * k;
  const wordsHeight = deck.size * 1.2 + (upright ? 5 : low ? 4 : 10 * k) + text * (upright || low ? 2.84 : 3.1) + (upright || low ? 14 : 22 * k) + act;
  const field = low ? 0 : act; // որոնումը նույն չափն է, ինչ կոճակները
  const above = pad - deck.size * 0.12; // տառերի վերևի օդը հանած, որ աչքին էլ նույն լուսանցքը լինի
  // Հեռախոսում ապակին իջնում է մինչև ներքև և շրջանցում է մենյուի կոճակը. որոնումը կոճակից ձախ է (տիրոջ գծած ձևը, 2026-12-24)
  const row = MENU.size + MENU.gap;
  const gap = low ? 0 : upright ? row - act : 10 * k;
  const panelHeight = above + wordsHeight + gap + field + pad;
  const left = upright ? edge : side;
  const panelTop = upright ? height - (foot - MENU.size) / 2 - panelHeight : clamp((height - panelHeight) / 2, top + 8, Math.max(top + 8, height - (roomy ? 125 : 12) - panelHeight));
  const panel = { left, top: panelTop, width: panelWidth, height: panelHeight, round: INNER + pad, notch: upright ? { size: row, round: MENU.size / 2 + MENU.gap } : undefined };
  const words = { left: left + pad, top: panelTop + above, width: inner, height: wordsHeight, text, button: Math.min(rem * 0.9375, inner / 21), act };
  const find = { left: words.left, top: words.top + wordsHeight + gap, width: upright ? inner - row : inner, height: field };
  return { panel, words, find, deck };
}

/** Բոլոր չափերը CSS px-ով են, այդ պատճառով HTML-ն ու WebGL-ը ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number, rem = 16, head = 17, foot = 86): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const roomy = !upright && width >= 1100 && height >= 620; // նույն սահմանը, ինչ v3.css-ում
  const side = sideOf(width);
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
  // Telegram-ի և հեռախոսի վերևի գոտուց ներքև։ Համակարգչում մեջտեղում է և երևում է գրեթե ամբողջությամբ (տիրոջ խնդրանք, 2026-12-24), եզրերը մարում են։
  // Պառկած հեռախոսում աջում է, որ տեքստը կարդացվի (նույն հաշվարկը՝ v3.css)
  const low = !upright && height <= 520;
  const heroHeight = upright ? (width * PICTURE.full) / PICTURE.width : low ? height * 0.56 : Math.min(height * 0.76, 860);
  const heroWidth = upright ? width : low ? width * 0.6 : Math.min(width, heroHeight * 1.65);
  const heroTop = upright && width < 560 ? Math.max(0, head - 17) : 0;
  const hero = {
    left: low ? width - heroWidth : (width - heroWidth) / 2, top: heroTop, width: heroWidth, height: heroHeight,
    title: Math.max(top + rem, upright ? heroTop + heroHeight - rem * 0.5 : heroHeight - rem * (low ? 8.6 : 6.5)),
    fade: { down: upright ? 0.66 : low ? 0.3 : 0.55, side: upright ? 0 : 0.24, top: heroTop > 0 ? 0.2 : 0 },
  };
  const plain = top + rem * (upright ? 0.75 : 1.75);
  const art = upright ? Math.min(width * 0.56, 320) : 0; // նույնը՝ read.css
  const read = { plain, art, face: art ? Math.max(plain, heroTop + art - rem * 2.25) : plain };

  // Էջերի վերնագիրը
  const old = Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio, 640);
  const room = upright ? Math.min(width - 20, rem * 40) - (height < 672 ? 28 : 36) : Math.min(width - 80, roomy ? 1240 : 856) - old * (roomy ? 1.02 : 1.04) - rem * (roomy ? 2 : 0.5);
  const page = { size: Math.min(titleCap(width, upright, roomy), height * 0.085, room / LONGEST_WORD / 0.64), width: upright ? room : width - side * 2 };
  return { width, height, upright, roomy, rem, side, top, drag: upright ? width : cardHeight * 1.1, card, panel, words, find, dots, names, titles: { deck, page }, hero, read };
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
export function titleStyle({ titles, width, side }: Layout, at: "deck" | "list" | "topic" = "list") {
  const { size, width: room } = at === "deck" ? titles.deck : titles.page;
  return { size, width: at === "topic" ? width - side * 2 : room, spacing: size * -0.015, lineHeight: size * (at === "deck" ? 1.2 : 1.12) };
}

/** Այս էջերում վերնագրից հետո միանգամից 3D-ն կամ օրացույցն է, նկար չի դրվում։ */
const BARE = ["/church/structure", "/church/symbols", "/church/calendar"];
export const hasFace = (to: string) => !BARE.includes(to);

/** Մեկ սլայդի չափը սքռոլի միավորներով (wheel.ts). որքան լայն է էկրանը, այնքան նկարներն իրարից հեռու են։ */
export const wheelStep = ({ width, height }: Layout) => clamp((0.5 * width) / height, 0.6, 1.2);

// Ինչ է անում այս ֆայլը. էկրանի չափից հաշվում է սլայդի և էջերի բոլոր տեղերը (ապակի, քարտ, կետեր, վերնագրեր). կանչում են director.ts-ը, title.tsx-ը և page-parts.ts-ը։
