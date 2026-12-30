// Որտեղ է մարդը Աստվածաշնչում և ինչ հասցե ունի դա
import { BIBLE_BOOKS, bookById, bookBySlug, type Testament } from "./books";
import { chapterLabels } from "./chapters";

export type Place =
  | { kind: "closed" }
  | { kind: "index"; testament: Testament }
  | { kind: "book"; id: string }
  /** chapter՝ գլխի հերթական համարը 0-ից, ոչ թե անունը։ */
  | { kind: "text"; id: string; chapter: number };

export const BIBLE_PATH = "/bible";

export function placePath(place: Place) {
  if (place.kind === "closed") return BIBLE_PATH;
  if (place.kind === "index") return `${BIBLE_PATH}/${place.testament}`;
  const slug = bookById(place.id)?.slug ?? "";
  return place.kind === "book" ? `${BIBLE_PATH}/${slug}` : `${BIBLE_PATH}/${slug}/${chapterLabels(place.id)[place.chapter]}`;
}

/** Հասցեից՝ տեղը. null՝ այդպիսի գիրք կամ գլուխ չկա (404)։ */
export function placeFromParams(section?: string, chapter?: string): Place | null {
  if (!section) return { kind: "closed" };
  if (section === "old" || section === "new") return chapter ? null : { kind: "index", testament: section };
  const book = bookBySlug(section);
  if (!book) return null;
  if (!chapter) return { kind: "book", id: book.id };
  const at = chapterLabels(book.id).indexOf(chapter);
  return at < 0 ? null : { kind: "text", id: book.id, chapter: at };
}

export const samePlace = (a: Place, b: Place) => placePath(a) === placePath(b);

/** Գլուխը, որ գալիս է սրանից հետո (1) կամ առաջ (−1), նույն գրքում։ */
export function neighborChapter(place: Place, step: number): Place | null {
  if (place.kind !== "text") return null;
  const chapter = place.chapter + step;
  return chapter >= 0 && chapter < chapterLabels(place.id).length ? { ...place, chapter } : null;
}

const DEPTH = { closed: 0, index: 1, book: 2, text: 3 };
const order = (place: Place) => (place.kind === "index" ? (place.testament === "new" ? 1 : 0) : "id" in place ? BIBLE_BOOKS.findIndex((book) => book.id === place.id) : 0);
/** Դեպի ո՞ր կողմ թերթել՝ մի տեղից մյուսը գնալիս։ */
export function direction(from: Place, to: Place) {
  if (from.kind !== to.kind) return DEPTH[to.kind] > DEPTH[from.kind] ? 1 : -1;
  if (from.kind === "text" && to.kind === "text" && from.id === to.id) return to.chapter > from.chapter ? 1 : -1;
  return order(to) > order(from) ? 1 : -1;
}

// Ինչ է անում այս ֆայլը. Աստվածաշնչի հասցեները (/bible, /bible/new, /bible/john, /bible/john/1) և հակառակը։
// Կանչում են routes/bible.tsx-ը և գրքի շարժիչը (engine/book.ts)։
