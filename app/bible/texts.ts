// Գրաբար տեքստը հեռախոսում. ամեն գիրք մեկ ֆայլ է, բերվում է բացելիս
import type { Verse } from "./engine/pages-text";

/** Գրքի բոլոր գլուխները՝ chapters.ts-ի հերթականությամբ։ */
export type BookText = Verse[][];

const URLS = import.meta.glob<string>("../assets/bible/grabar-1895/*.json", { query: "?url&no-inline", import: "default", eager: true });
export const bookTextUrl = (id: string) => URLS[`../assets/bible/grabar-1895/${id}.json`];

const loaded = new Map<string, BookText>();
const loading = new Map<string, Promise<BookText>>();

/** Արդեն բերված գիրքը կամ undefined։ */
export const readyBook = (id: string) => loaded.get(id);

export function loadBook(id: string): Promise<BookText> {
  let wait = loading.get(id);
  if (!wait) {
    wait = fetch(bookTextUrl(id)).then(async (response) => {
      if (!response.ok) throw new Error(`Աստվածաշունչ ${id}: ${response.status}`);
      const text = await response.json() as BookText;
      loaded.set(id, text);
      return text;
    });
    // Ցանցը կտրվեց՝ հաջորդ սեղմումը նորից կփորձի
    wait.catch(() => loading.delete(id));
    loading.set(id, wait);
  }
  return wait;
}

// Ինչ է անում այս ֆայլը. բերում և պահում է գրքի տեքստը, քանի դեռ էջը բաց է։ Կանչում են engine/-ը և data/bible.server.ts-ը (միայն հասցեն)։
