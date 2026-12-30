// Գրքի էջերի պահոց. էջը նկարվում է մեկ անգամ, պահվում, իսկ հեռացածը ջնջվում է
import { bookById, type Testament } from "../books";
import { chapterName } from "../chapters";
import type { LastRead } from "../last-read";
import type { Place } from "../place";
import { readyBook } from "../texts";
import { type DrawnPage, type Hit, type Ink, newSheet } from "./page-draw";
import { type Arches, chapterPageCount, drawChapters, drawIndex, indexGroups } from "./pages-list";
import { drawText, layoutChapter } from "./pages-text";
import type { Stage } from "./stage";
import { FILL } from "./turner";

export const BLANK = "blank";
/** Այսքան էջ է մնում տեսաքարտի հիշողությունում (մեկը մոտ 9 ՄԲ է, iPhone-ը շատի դեպքում անջատում է գրաֆիկան)։ */
const KEEP = 10;

const range = (count: number, name: (i: number) => string) => Array.from({ length: count }, (_, i) => name(i));

export function createPageStore(stage: Stage, arches: Arches, last: () => LastRead, inUse: () => Set<string>) {
  const pages = new Map<string, { texture: WebGLTexture | null; hits: Hit[] }>();
  const chapters = new Map<string, Ink[][]>();
  let queue: string[] = [];
  let timer = 0;

  const chapterPages = (id: string, chapter: number) => {
    const key = `${id}:${chapter}`;
    let layout = chapters.get(key);
    const book = bookById(id);
    const verses = readyBook(id)?.[chapter];
    if (!layout && book && verses) {
      layout = layoutChapter(book.name, chapterName(id, chapter), verses);
      chapters.set(key, layout);
      if (chapters.size > 8) chapters.delete(chapters.keys().next().value!);
    }
    return layout ?? [];
  };

  function draw(key: string): DrawnPage {
    const [kind, name, a, b] = key.split(":");
    const { id, chapter } = last();
    if (kind === "i") return drawIndex(name as Testament, Number(a), arches, id);
    if (kind === "b") return drawChapters(bookById(name)!, Number(a), arches, name === id ? chapter : null);
    if (kind === "t") return drawText(chapterPages(name, Number(a)), Number(b));
    return newSheet();
  }

  /** Մի քանի թերթ միասին թերթելիս մեջտեղում երևում է կարդացած գլխի էջ, ոչ թե դատարկ թուղթ։ */
  const fillKey = () => {
    const { id, chapter } = last();
    const count = chapterPages(id, chapter).length;
    return count ? `t:${id}:${chapter}:${Math.min(3, count - 1)}` : BLANK;
  };

  function get(asked: string) {
    const key = asked === FILL ? fillKey() : asked;
    let page = pages.get(key);
    if (page) pages.delete(key);
    else {
      const drawn = draw(key);
      page = { texture: stage.upload(drawn.canvas), hits: drawn.hits };
      drawn.canvas.width = 0; // iPhone-ը կտավների հիշողությունը դանդաղ է ազատում
    }
    pages.set(key, page);
    if (pages.size > KEEP) {
      const used = inUse();
      for (const [old, { texture }] of pages) {
        if (old === key || used.has(old) || (used.has(FILL) && old === fillKey())) continue;
        stage.free(texture);
        pages.delete(old);
        break;
      }
    }
    return page;
  }

  return {
    /** Տեղի բոլոր էջերը՝ հերթով. տեքստի համար գիրքը պետք է արդեն բերված լինի։ */
    keysOf(place: Place): string[] {
      if (place.kind === "index") return range(indexGroups(place.testament).length, (i) => `i:${place.testament}:${i}`);
      if (place.kind === "book") return range(chapterPageCount(place.id), (i) => `b:${place.id}:${i}`);
      if (place.kind === "text") return range(chapterPages(place.id, place.chapter).length, (i) => `t:${place.id}:${place.chapter}:${i}`);
      return [BLANK];
    },
    texture: (key: string | null) => (key ? get(key).texture : null),
    hits: (key: string) => get(key).hits,
    /** Հաջորդ էջերը նկարում է նախապես, հանգիստ պահին, որ թերթելը չկանգնի։ */
    warm(keys: Array<string | null | undefined>, busy: () => boolean) {
      queue = keys.filter((key): key is string => Boolean(key) && !pages.has(key!));
      clearTimeout(timer);
      const next = () => {
        if (busy()) timer = window.setTimeout(next, 200);
        else if (queue.length) {
          get(queue.shift()!);
          timer = window.setTimeout(next, 40);
        }
      };
      timer = window.setTimeout(next, 120);
    },
    /** Էջանիշը տեղափոխվեց. ցանկերը նորից են նկարվում, որ կարմիր նշումը ճիշտ տեղում լինի։ */
    forgetLists() {
      const used = inUse();
      for (const [key, { texture }] of pages) {
        if (used.has(key) || !/^[ib]:/u.test(key)) continue;
        stage.free(texture);
        pages.delete(key);
      }
    },
    stop: () => clearTimeout(timer),
  };
}

// Ինչ է անում այս ֆայլը. պահում է նկարված էջերը և պատրաստում հաջորդները։ Կանչում է book.ts-ը։
