// Էջանիշը. որտեղ է մարդը կանգնել Աստվածաշնչում (միայն այս սարքում)
import { bookById } from "./books";
import { chapterLabels, chapterName } from "./chapters";

export type LastRead = { id: string; chapter: number; page: number };
const KEY = "bible-last-read";
/** Առաջին անգամ բացողի համար՝ Հովհաննեսի Ավետարանի սկիզբը (այդպես էր նաև նմուշում)։ */
const START: LastRead = { id: "JHN", chapter: 0, page: 0 };

export function readLast(): LastRead {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as LastRead | null;
    if (saved && bookById(saved.id) && saved.chapter >= 0 && saved.chapter < chapterLabels(saved.id).length) return { ...saved, page: saved.page || 0 };
  } catch { /* storage-ը փակ է */ }
  return START;
}

export function saveLast(last: LastRead) {
  try { localStorage.setItem(KEY, JSON.stringify(last)); } catch { /* storage-ը փակ է */ }
}

export const lastLabel = (last: LastRead) => `${bookById(last.id)?.short ?? ""} ${chapterName(last.id, last.chapter)}`;

// Ինչ է անում այս ֆայլը. պահում է վերջին կարդացած տեղը localStorage-ում։ Կանչում է engine/book.ts-ը։
