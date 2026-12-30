// Գլխի տեքստը բաժանում է էջերի և նկարում ամեն էջը
import { bird, BROWN, type DrawnPage, fitTitle, hand, type Ink, measure, MIDDLE, newSheet, pageNumber, PALE, plain, RED, redLine, title, write } from "./page-draw";

/** label դատարկ է, երբ տեքստը համար չունի (սաղմոսի վերնագիրը)։ */
export type Verse = [label: string, text: string];

const LEFT = 118;
const RIGHT = 1090;
const BOTTOM = 1398;
const LINE = 84;
const SPACE = 15;
const TEXT = hand(54);
const HEADING = hand(48);
const NUMBER = title(30);
/** Զարդատառը գրավում է 3 տող. ամենալայն տառը չի անցնում 230-ից։ */
const BIRD = { size: 330, width: 230, lines: 3 };

/** Առաջին համարի զարդատառը (կամ դատարկ)։ */
export const chapterInitial = (verses: Verse[] = []) => verses.find(([label]) => label)?.[1].match(/^[Ա-Ֆ]/u)?.[0] ?? "";

/** Զարդատառի ամեն տառն առանձին ֆայլ է. բերում ենք նկարելուց առաջ, թե չէ սովորական տառ կգծվի։ */
export async function loadInitial(verses?: Verse[]) {
  const letter = chapterInitial(verses);
  if (letter && !document.fonts.check(bird(40), letter)) await document.fonts.load(bird(40), letter).catch(() => undefined);
}

/** Գլխի էջերը՝ դեռ չնկարված (միայն ինչ գրել և որտեղ). երկար գլուխն այսպես հիշողություն չի զբաղեցնում։ */
export function layoutChapter(book: string, chapter: string, verses: Verse[]): Ink[][] {
  const pages: Ink[][] = [];
  let page: Ink[] = [];
  let x = LEFT;
  let y = 0;
  let indent = 0;
  let beside = 0;
  const open = () => {
    page = [];
    pages.push(page);
    x = LEFT;
    indent = beside = 0;
    if (pages.length > 1) {
      page.push({ text: `${book} ${chapter}`, x: MIDDLE, y: 84, font: plain(34), color: PALE, align: "center" });
      y = 174;
      return;
    }
    page.push({ text: book, x: MIDDLE, y: 138, font: title(fitTitle(book, 78, 960)), color: RED, align: "center" });
    page.push({ text: `Գլուխ ${chapter}`, x: MIDDLE, y: 204, font: plain(42), color: BROWN, align: "center" });
    y = 342;
  };
  const newLine = () => {
    y += LINE;
    if (y > BOTTOM) open();
    else if (beside > 0) beside--;
    x = LEFT + (beside > 0 ? indent : 0);
  };
  const put = (text: string, font: string, gap: number, extra: Partial<Ink> = {}, room = 0) => {
    const width = measure(text, font);
    if (x + width + room > RIGHT && x > LEFT + (beside > 0 ? indent : 0)) newLine();
    page.push({ text, x, y: y + (extra.y ?? 0), font, color: extra.color });
    x += width + gap;
  };

  open();
  let started = false;
  verses.forEach(([label, verse]) => {
    const words = verse.split(/\s+/u).filter(Boolean);
    if (!words.length) return;
    if (!label) {
      if (x > LEFT) newLine();
      for (const word of words) put(word, HEADING, SPACE, { color: BROWN });
      newLine();
      return;
    }
    const first = /^[Ա-Ֆ]/u.test(words[0]) ? words[0][0] : null;
    if (!started && first) {
      const size = Math.min(BIRD.size, (BIRD.size * BIRD.width) / measure(first, bird(BIRD.size)));
      page.push({ text: first, x: LEFT - 12, y: y + 2 * LINE + 50, font: bird(size), color: "#000" });
      indent = measure(first, bird(size)) + 14;
      beside = BIRD.lines;
      x = LEFT + indent;
      words[0] = words[0].slice(1);
      if (!words[0]) words.shift();
    } else {
      // Համարը տողի վերջում մենակ չի մնում. անցնում է հաջորդ տող առաջին բառի հետ
      put(label, NUMBER, 9, { y: -16, color: RED }, 9 + measure(words[0] ?? "", TEXT));
    }
    started = true;
    for (const word of words) put(word, TEXT, SPACE);
    x += 8;
  });
  return pages;
}

export function drawText(pages: Ink[][], number: number): DrawnPage {
  const sheet = newSheet();
  for (const ink of pages[number] ?? []) write(sheet.ctx, ink);
  if (number === 0) redLine(sheet.ctx, 242, 360);
  pageNumber(sheet.ctx, `${number + 1} / ${pages.length}`);
  return sheet;
}

// Ինչ է անում այս ֆայլը. գլխի համարները բաժանում է գրքի էջերի։ Կանչում է page-store.ts-ը։
