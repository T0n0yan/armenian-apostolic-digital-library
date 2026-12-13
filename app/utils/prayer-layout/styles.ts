import { type CharStyle, type LayoutCharSize, type LayoutColor, type LayoutFont, type LayoutParagraph, type LayoutSpan, fonts } from "./model";

// ---------- Տառ առ տառ ձևեր ----------

const sameStyle = (left: CharStyle, right: CharStyle) => left.b === right.b && left.i === right.i && left.c === right.c && left.s === right.s && left.f === right.f;
const isPlain = (style: CharStyle) => !style.b && !style.i && !style.c && !style.s && !style.f;

function cleanStyle(style: CharStyle): CharStyle {
  const result: CharStyle = {};
  if (style.b) result.b = true;
  if (style.i) result.i = true;
  if (style.c) result.c = style.c;
  if (style.s) result.s = style.s;
  if (style.f) result.f = style.f;
  return result;
}

/** Հատվածները՝ ամեն տառի ձևի ցանկ։ */
export function expandStyles(length: number, spans: LayoutSpan[]): CharStyle[] {
  const styles: CharStyle[] = Array.from({ length }, () => ({}));
  for (const span of spans) {
    for (let index = Math.max(0, span.from); index < Math.min(length, span.to); index += 1) {
      styles[index] = cleanStyle({ ...styles[index], ...cleanStyle(span) });
    }
  }
  return styles;
}

/** Ամեն տառի ձևը՝ հետ կարճ հատվածների (հարևան նույն ձևերը միանում են)։ */
export function compressStyles(styles: CharStyle[]): LayoutSpan[] {
  const spans: LayoutSpan[] = [];
  let start = 0;
  for (let index = 1; index <= styles.length; index += 1) {
    if (index < styles.length && sameStyle(styles[index], styles[start])) continue;
    if (!isPlain(styles[start])) spans.push({ ...cleanStyle(styles[start]), from: start, to: index });
    start = index;
  }
  return spans;
}

export type StyleCommand =
  | { type: "bold" } | { type: "italic" }
  | { type: "color"; color: LayoutColor }
  | { type: "size"; size: LayoutCharSize }
  | { type: "font"; font: LayoutFont }
  | { type: "clear" };

/**
 * Ընտրված տառերին ձև տալը։ Թավ/շեղ/գույն/չափը փոխարկիչ են. եթե ամբողջ ընտրվածն արդեն
 * այդպիսին է՝ հանվում է, այլապես՝ դրվում բոլորին։
 */
export function applyStyle(paragraph: LayoutParagraph, from: number, to: number, command: StyleCommand): LayoutParagraph {
  const start = Math.max(0, Math.min(from, to));
  const end = Math.min(paragraph.text.length, Math.max(from, to));
  if (end <= start) return paragraph;
  const styles = expandStyles(paragraph.text.length, paragraph.spans);
  const range = styles.slice(start, end);
  const all = (test: (style: CharStyle) => boolean) => range.every(test);
  let change: (style: CharStyle) => CharStyle;
  if (command.type === "clear") change = () => ({});
  else if (command.type === "bold") { const off = all((style) => Boolean(style.b)); change = (style) => ({ ...style, b: off ? undefined : true }); }
  else if (command.type === "italic") { const off = all((style) => Boolean(style.i)); change = (style) => ({ ...style, i: off ? undefined : true }); }
  else if (command.type === "color") { const off = all((style) => style.c === command.color); change = (style) => ({ ...style, c: off ? undefined : command.color }); }
  else if (command.type === "font") { const off = all((style) => style.f === command.font); change = (style) => ({ ...style, f: off ? undefined : command.font }); }
  else { const off = all((style) => style.s === command.size); change = (style) => ({ ...style, s: off ? undefined : command.size }); }
  for (let index = start; index < end; index += 1) styles[index] = cleanStyle(change(styles[index]));
  return { ...paragraph, spans: compressStyles(styles) };
}

/** Ընտրված տառերի ընդհանուր ձևը (կոճակները «միացված» ցույց տալու համար)։ */
export function rangeStyle(paragraph: LayoutParagraph, from: number, to: number) {
  const range = expandStyles(paragraph.text.length, paragraph.spans).slice(Math.max(0, from), Math.max(from, to));
  const every = (test: (style: CharStyle) => boolean) => range.length > 0 && range.every(test);
  return {
    bold: every((style) => Boolean(style.b)),
    italic: every((style) => Boolean(style.i)),
    color: (["gold", "red"] as const).find((color) => every((style) => style.c === color)) ?? null,
    size: (["sm", "lg", "xl"] as const).find((size) => every((style) => style.s === size)) ?? null,
    font: fonts.find((font) => every((style) => style.f === font)) ?? null,
  };
}

/**
 * Տեքստի ուղղում. ընդհանուր սկիզբը և վերջը պահում են իրենց ձևերը, նոր տառերը ստանում են
 * իրենցից առաջ եկող տառի ձևը։
 */
export function editText(paragraph: LayoutParagraph, next: string): LayoutParagraph {
  const previous = paragraph.text;
  if (previous === next) return paragraph;
  let prefix = 0;
  while (prefix < previous.length && prefix < next.length && previous[prefix] === next[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < previous.length - prefix && suffix < next.length - prefix && previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix += 1;
  const styles = expandStyles(previous.length, paragraph.spans);
  const inherit = prefix > 0 ? styles[prefix - 1] : {};
  const inserted = Array.from({ length: next.length - prefix - suffix }, () => ({ ...inherit }));
  const result = [...styles.slice(0, prefix), ...inserted, ...styles.slice(previous.length - suffix)];
  return { ...paragraph, text: next, spans: compressStyles(result) };
}

/** Պարբերության մասը [from, to)՝ իր ձևերով։ */
function sliceParagraph(paragraph: LayoutParagraph, from: number, to: number): LayoutParagraph {
  const styles = expandStyles(paragraph.text.length, paragraph.spans).slice(from, to);
  return { ...paragraph, text: paragraph.text.slice(from, to), spans: compressStyles(styles) };
}

/** Դատարկ տողով բաժանված տեքստը դառնում է առանձին պարբերություններ (նույն ձևավորմամբ)։ */
export function splitOnBlankLines(paragraph: LayoutParagraph): LayoutParagraph[] {
  const pattern = /[ \t]*\n[ \t]*\n\s*/gu;
  const parts: LayoutParagraph[] = [];
  let last = 0;
  for (const match of paragraph.text.matchAll(pattern)) {
    const index = match.index ?? 0;
    parts.push(sliceParagraph(paragraph, last, index));
    last = index + match[0].length;
  }
  if (parts.length === 0) return [paragraph];
  parts.push(sliceParagraph(paragraph, last, paragraph.text.length));
  // Թռչնատառը մնում է միայն առաջինին, մնացածը ադմինն ինքը կմիացնի։
  return parts.filter((part) => part.text.trim()).map((part, index) => index === 0 ? part : { ...part, initial: false });
}

/** Երկու պարբերությունը մեկ (նոր տողով)։ Ձևավորումը՝ առաջինի։ */
export function mergeParagraphs(first: LayoutParagraph, second: LayoutParagraph): LayoutParagraph {
  const offset = first.text.length + 1;
  return {
    ...first,
    text: `${first.text}\n${second.text}`,
    spans: [...first.spans, ...second.spans.map((span) => ({ ...span, from: span.from + offset, to: span.to + offset }))],
  };
}

// ---------- Ցուցադրում ----------

/** Պարբերության առաջին տառը (թռչնատառի համար), -1՝ եթե չկա կամ անջատված է։ */
export function initialIndex(paragraph: LayoutParagraph) {
  if (!paragraph.initial || paragraph.kind !== "text") return -1;
  for (let index = 0; index < paragraph.text.length; index += 1) {
    if (/\p{L}/u.test(paragraph.text[index])) return index;
  }
  return -1;
}

export type LayoutSegment = { from: number; to: number; text: string; style: CharStyle; initial: boolean };

/** Պարբերությունը՝ նույն ձևով կտորների, թռչնատառը՝ առանձին կտոր։ */
export function paragraphSegments(paragraph: LayoutParagraph): LayoutSegment[] {
  const styles = expandStyles(paragraph.text.length, paragraph.spans);
  const initial = initialIndex(paragraph);
  const segments: LayoutSegment[] = [];
  let start = 0;
  for (let index = 1; index <= paragraph.text.length; index += 1) {
    const cut = index === paragraph.text.length || index === initial || index === initial + 1 || !sameStyle(styles[index], styles[start]);
    if (!cut) continue;
    segments.push({ from: start, to: index, text: paragraph.text.slice(start, index), style: styles[start], initial: start === initial });
    start = index;
  }
  return segments;
}

// Ինչ է անում այս ֆայլը. աղոթքի պարբերության տառերի ձևերը (թավ, շեղ, գույն, չափ, տառատեսակ), տեքստի ուղղում, բաժանում, միացում և ցուցադրման հատվածներ։
// Կանչում է app/utils/prayer-layout.ts-ը (խմբագիր և աղոթքի էջ)։
