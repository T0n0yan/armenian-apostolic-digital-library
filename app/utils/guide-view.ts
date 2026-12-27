// Ուղեցույցի տեքստի մատուցում. տեքստը չի փոխվում, միայն բաժանվում է մասերի (քայլեր, ցուցակ, մեջբերում)։
import type { GuideBlock } from "./guides";

/** Նախադասություններ՝ ըստ «։»-ի (հայերեն վերջակետ) և նոր տողի։ «.»-ով չենք բաժանում՝ «Եփես. 4.5», «Ս. Գրիգոր»։ */
export function sentences(text: string) {
  return text.split(/\n+/u).flatMap((line) => line.split(/(?<=։)\s+/u)).map((part) => part.trim()).filter(Boolean);
}

/** Ընթացքը՝ քայլերով. «→» լինելիս՝ ըստ նրա, այլապես՝ ըստ նախադասությունների։ */
export function stepList(text: string) {
  return text.includes("→") ? text.split("→").map((part) => part.trim()).filter(Boolean) : sentences(text);
}

/** Բլոկի գլխավորը մեկ տողով. `lead`, կամ `text`-ի առաջին նախադասությունը։ */
export function blockLead(block: Pick<GuideBlock, "text"> & { lead?: string }) {
  return block.lead?.trim() || sentences(block.text)[0] || "";
}

/** Մեջբերում նախադասության մեջ. «…» (Գիրք 3.5)։ Առանց հղման (գրքի)՝ մեջբերում չի համարվում։ */
export type QuotePart = { before: string; quote: string; ref: string; after: string };
export function findQuote(sentence: string): QuotePart | null {
  const match = /^(.*?)«([^«»]{12,})»\s*\(([^()]{2,40})\)(.*)$/u.exec(sentence);
  return match ? { before: match[1].trim(), quote: match[2], ref: match[3], after: match[4].trim() } : null;
}
