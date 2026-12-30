import type { BridgeRichContent } from "../../shared/telegram-bridge-contract";
import { richInlineText, stripZeroWidth } from "./text";

function comparableTitle(value: string) {
  return stripZeroWidth(value.normalize("NFC")).replace(/\s+/gu, " ").trim().toLocaleLowerCase("hy");
}


/** True when the first rich block only repeats the page title already shown in the header. */
export function richContentStartsWithTitle(value: BridgeRichContent, title: string) {
  const first = value.blocks[0];
  if (!first || (first.type !== "heading" && first.type !== "paragraph")) return false;
  const expected = comparableTitle(title);
  return expected.length > 0 && comparableTitle(richInlineText(first.content)) === expected;
}

/**
 * Length of the leading line of `text` when it repeats `title`, including the line breaks after it;
 * 0 when the text does not start with the title.
 */
export function leadingTitleLength(text: string, title: string) {
  const expected = comparableTitle(title);
  if (!expected) return 0;
  const lineEnd = text.indexOf("\n");
  const firstLine = lineEnd < 0 ? text : text.slice(0, lineEnd);
  if (comparableTitle(firstLine) !== expected) return 0;
  if (lineEnd < 0) return text.length;
  let end = lineEnd;
  while (end < text.length && /\s/u.test(text[end])) end += 1;
  return end;
}

const psalmLabel = /^[\s\u200B-\u200D\uFEFF]*\(?\s*սաղմոս\S*\s+\d{1,3}\s*\)?[\s.։]*$/iu;

/** A line such as "(Սաղմոս 3)" that only repeats the psalm number already shown by the player. */
export function isPsalmLabel(value: string) {
  return psalmLabel.test(value.normalize("NFC"));
}

/** Extends `from` past a following "(Սաղմոս N)" line and the blank lines after it. */
export function skipPsalmLabel(text: string, from: number) {
  let start = from;
  while (start < text.length && /\s/u.test(text[start])) start += 1;
  const lineEnd = text.indexOf("\n", start);
  const line = text.slice(start, lineEnd < 0 ? text.length : lineEnd);
  if (!isPsalmLabel(line)) return from;
  let end = lineEnd < 0 ? text.length : lineEnd;
  while (end < text.length && /\s/u.test(text[end])) end += 1;
  return end;
}

/**
 * A psalm's text without the title line and "(Սաղմոս N)" label: the first non-empty of the post's
 * text or caption, whatever formatting Telegram gave it.
 */
export function psalmBodyText(material: { title: string; contentText?: string | null; captionText?: string | null; formattedText: { text: string }; formattedCaption: { text: string } }) {
  const source = [material.formattedText.text, material.contentText, material.formattedCaption.text, material.captionText].find((value) => value?.trim()) ?? "";
  return source.slice(skipPsalmLabel(source, leadingTitleLength(source, material.title)));
}

/**
 * The clergy member a gospel-teaching post names on its last line, in italics, usually in
 * parentheses: «(Սահակ Բ արքեպիսկոպոս Մաշալյան)» → "Սահակ Բ արքեպիսկոպոս Մաշալյան". The line must
 * be italic throughout its name; null when the post has no such line (nothing is guessed).
 */
export function clergyByline(...sources: Array<{ text: string; entities: Array<{ type: string; offset: number; length: number }> } | null | undefined>) {
  for (const source of sources) {
    const text = source?.text.trimEnd() ?? "";
    if (!text) continue;
    const start = text.lastIndexOf("\n") + 1;
    const line = text.slice(start);
    const match = /^\s*\(?([^()\n]{3,160}?)\)?\s*$/u.exec(line);
    if (!match) return null;
    const nameStart = start + line.indexOf(match[1]);
    const nameEnd = nameStart + match[1].length;
    const italic = source!.entities.some((entity) => entity.type === "italic" && entity.offset <= nameStart && entity.offset + entity.length >= nameEnd);
    return italic ? match[1].replace(/\s+/gu, " ").trim() : null;
  }
  return null;
}

/** Հոգևոր աստիճան՝ լրիվ կամ կրճատ. առանց դրա վերջին տողը անուն չի համարվում։ */
const clergyRank = /(?:^|[\s.])(?:կաթողիկոս|պատրիարք|(?:արք)?եպիսկոպոս|(?:արք)?եպս|(?:ծայրագույն\s+)?վարդապետ|վրդ|աբեղա|(?:ավագ\s+)?քահանա|քհն|սարկավագ|սրկ)(?=[\s.]|$)/iu;

/**
 * Տեսանյութի էջի համար. քարոզչի անունը (վերջին շեղ տողը) և թե որտեղ է վերջանում մնացած տեքստը
 * (հարցեր, մեջբերում)։ Վերնագրի տակ բարձրանում է միայն անունը, մնացածը մնում է իր քարտում։
 * null, եթե վերջին տողը հոգևորականի անուն չէ։
 */
export function splitClergyByline(source: { text: string; entities: Array<{ type: string; offset: number; length: number }> }) {
  const name = clergyByline(source);
  if (!name || !clergyRank.test(name)) return null;
  let bodyEnd = source.text.trimEnd().lastIndexOf("\n") + 1;
  while (bodyEnd > 0 && /[\s\u200B-\u200D\uFEFF]/u.test(source.text[bodyEnd - 1])) bodyEnd -= 1;
  return { name, bodyEnd };
}

/**
 * The shortest question a gospel-teaching post lists by its time in the video ("05:57 Ինչո՞ւ
 * անապատում փորձվեց Հիսուս։" → "Ինչո՞ւ անապատում փորձվեց Հիսուս։"), without the time; null when
 * the post lists none.
 */
export function shortestTimedQuestion(text: string) {
  const parts = text.split(/(?:^|\n)\s*\d{1,2}:\d{2}(?::\d{2})?\s+/u).slice(1)
    .map((part) => part.split(/\n\s*\n/u)[0].replace(/\s+/gu, " ").trim())
    .filter((part) => part.length >= 8);
  const questions = parts.filter((part) => part.includes("՞") || part.includes("?"));
  const pool = questions.length ? questions : parts;
  return pool.reduce<string | null>((shortest, part) => shortest === null || part.length < shortest.length ? part : shortest, null);
}
