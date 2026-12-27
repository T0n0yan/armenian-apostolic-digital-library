// Քահանային ուղղված հարցերի համարները («⚑ Հարց 3») մեր ներքին նշումներն են. ընթերցողին չեն երևում, միայն խմբագրողին։
import type { BookRow } from "./patarag-book";

const clean = (text: string) => text
  .replace(/\s*\(⚑ սևագիր, Հարց [\d, ]+\)/gu, "")
  .replace(/\s*\(⚑ «Րենական» բառը՝ ճշտել\)/gu, "")
  .replace(/\s*⚑ Հարց [\d, ]*\d/gu, "")
  .trimEnd();

/** Տողերի բոլոր տեքստերից հանում է ներքին նշումները։ */
export function hideQuestions(rows: BookRow[]): BookRow[] {
  const walk = (value: unknown): unknown => typeof value === "string" ? (value.includes("⚑") ? clean(value) : value)
    : Array.isArray(value) ? value.map(walk)
      : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)])) : value;
  return rows.map((row) => JSON.stringify(row).includes("⚑") ? walk(row) as BookRow : row);
}

// Ինչ է անում այս ֆայլը. մաքրում է «⚑ Հարց N» նշումները. կանչում է routes/patarag.tsx-ի loader-ը։
