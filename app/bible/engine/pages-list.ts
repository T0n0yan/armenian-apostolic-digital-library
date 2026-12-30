// Ցանկի էջերը. կտակարանի գրքերը և գրքի գլուխները՝ 989 թ. խորանների մեջ
import { booksOf, type BibleBook, type Testament, TESTAMENTS } from "../books";
import { chapterLabels, chapterName, INCOMPLETE, INCOMPLETE_NOTE } from "../chapters";
import { BROWN, fitTitle, type DrawnPage, INK, measure, MIDDLE, newSheet, pageNumber, plain, RED, redLine, type Sheet, title, write } from "./page-draw";

export type Arches = Record<"khA" | "khB" | "khC", CanvasImageSource>;

/** Քանի գիրք կա ցանկի ամեն էջին։ */
const PER_PAGE: Record<Testament, number[]> = { new: [7, 10, 10], old: [7, 11, 10, 10, 10] };
const CHAPTERS_PER_PAGE = 50;

export function indexGroups(testament: Testament): BibleBook[][] {
  const books = booksOf(testament);
  let from = 0;
  return PER_PAGE[testament].map((count) => books.slice(from, (from += count)));
}

export const chapterPageCount = (id: string) => Math.max(1, Math.ceil(chapterLabels(id).length / CHAPTERS_PER_PAGE));

function bookRow({ ctx, hits }: Sheet, book: BibleBook, left: number, right: number, y: number, height: number, marked: boolean) {
  const base = y + height * 0.5 + 18;
  const count = String(chapterLabels(book.id).length);
  const size = fitTitle(book.name, 55, right - left - 96);
  write(ctx, { text: book.name, x: left, y: base, font: title(size), color: marked ? RED : INK });
  write(ctx, { text: count, x: right, y: base, font: title(42), color: marked ? RED : BROWN, align: "right" });
  ctx.fillStyle = "#a98650";
  const start = left + measure(book.name, title(size)) + 22;
  for (let x = right - 24 - measure(count, title(42)); x > start; x -= 19) {
    ctx.beginPath();
    ctx.arc(x, base - 5, 2.6, 0, 7);
    ctx.fill();
  }
  hits.push({ x: left - 20, y, w: right - left + 40, h: height, book: book.id, label: `${book.name}, ${count} գլուխ` });
}

/** Կտակարանի գրքերի ցանկը. առաջին էջը խորանի մեջ է։ */
export function drawIndex(testament: Testament, page: number, arches: Arches, marked: string | null): DrawnPage {
  const sheet = newSheet();
  const { ctx } = sheet;
  const groups = indexGroups(testament);
  const books = groups[page];
  const name = TESTAMENTS[testament];
  if (page === 0) {
    const top = testament === "old" ? 444 : 470;
    ctx.drawImage(arches[testament === "old" ? "khB" : "khA"], 0, 0);
    write(ctx, { text: name, x: MIDDLE, y: top + 98, font: title(fitTitle(name, 76, 740)), color: RED, align: "center" });
    const height = (1388 - top - 134) / books.length;
    books.forEach((book, i) => bookRow(sheet, book, 222, 986, top + 134 + height * i, height, book.id === marked));
  } else {
    write(ctx, { text: name, x: MIDDLE, y: 118, font: title(46), color: RED, align: "center" });
    redLine(ctx, 150, 300);
    const height = Math.min(126, 1200 / books.length);
    books.forEach((book, i) => bookRow(sheet, book, 126, 1082, 184 + height * i, height, book.id === marked));
  }
  pageNumber(ctx, `${page + 1} / ${groups.length}`);
  return sheet;
}

/** Գրքի գլուխները. մեծ գրքերը (Սաղմոսներ, Եսայի)՝ մի քանի էջով։ */
export function drawChapters(book: BibleBook, page: number, arches: Arches, marked: number | null): DrawnPage {
  const sheet = newSheet();
  const { ctx, hits } = sheet;
  const all = chapterLabels(book.id);
  const labels = all.slice(page * CHAPTERS_PER_PAGE, (page + 1) * CHAPTERS_PER_PAGE);
  const pillars = labels.length <= 30;
  ctx.drawImage(arches[pillars ? "khA" : "khC"], 0, 0);
  write(ctx, { text: book.name, x: MIDDLE, y: 568, font: title(fitTitle(book.name, 80, pillars ? 740 : 950)), color: RED, align: "center" });
  const left = pillars ? 206 : 108;
  const columns = pillars ? 5 : 7;
  const width = ((pillars ? 1002 : 1110) - left) / columns;
  const rows = Math.max(columns, Math.ceil(labels.length / columns));
  const height = Math.min(width * 0.98, 792 / rows);
  const size = Math.min(58, height * 0.46);
  labels.forEach((_, i) => {
    const chapter = page * CHAPTERS_PER_PAGE + i;
    const text = chapterName(book.id, chapter);
    const x = left + width * (i % columns);
    const y = 604 + height * Math.floor(i / columns);
    const on = chapter === marked;
    ctx.strokeStyle = on ? RED : "#b98a4e";
    ctx.lineWidth = on ? 5 : 2.2;
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, Math.min(width, height) * 0.4, 0, 7);
    ctx.stroke();
    const fits = fitTitle(text, size, width * 0.66);
    write(ctx, { text, x: x + width / 2, y: y + height / 2 + fits * 0.35, font: title(fits), color: on ? RED : INK, align: "center" });
    hits.push({ x, y, w: width, h: height, chapter, label: `Գլուխ ${text}` });
  });
  if (INCOMPLETE.has(book.id)) write(ctx, { text: INCOMPLETE_NOTE, x: MIDDLE, y: 1340, font: plain(38), color: BROWN, align: "center" });
  if (all.length > CHAPTERS_PER_PAGE) pageNumber(ctx, `${page + 1} / ${chapterPageCount(book.id)}`);
  return sheet;
}

// Ինչ է անում այս ֆայլը. նկարում է գրքերի ցանկի և գլուխների էջերը։ Կանչում է page-store.ts-ը։
