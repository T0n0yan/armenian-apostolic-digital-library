import { LAYOUT_LIMITS, type LayoutAlign, type LayoutFont, type LayoutKind, type LayoutParagraph, type LayoutSize, type LayoutSpan, type PrayerLayout, aligns, fonts, kinds, sizes } from "./model";
import { compressStyles, expandStyles } from "./styles";

// ---------- Պահելուց առաջ ստուգում ----------

/**
 * Բրաուզերից կամ բազայից եկած ձևավորման ստուգում. սխալի դեպքում՝ null։
 * v1-ում (առաջին տարբերակ) «նկարագրությունը» միշտ շեղ էր և «աղոթք» նշում չկար. դրանք
 * փոխարկվում են այնպես, որ էջի տեսքը չփոխվի։
 */
export function sanitizeLayout(value: unknown): PrayerLayout | null {
  if (!value || typeof value !== "object") return null;
  const legacy = (value as { v?: unknown }).v !== 2;
  const paragraphs = (value as { paragraphs?: unknown }).paragraphs;
  if (!Array.isArray(paragraphs) || paragraphs.length === 0 || paragraphs.length > LAYOUT_LIMITS.paragraphs) return null;
  const result: LayoutParagraph[] = [];
  for (const raw of paragraphs) {
    if (!raw || typeof raw !== "object") return null;
    const item = raw as Record<string, unknown>;
    if (typeof item.text !== "string" || item.text.length > LAYOUT_LIMITS.text) return null;
    const text = item.text.replace(/\r\n?/gu, "\n");
    if (!Array.isArray(item.spans) || item.spans.length > LAYOUT_LIMITS.spans) return null;
    const spans: LayoutSpan[] = [];
    for (const rawSpan of item.spans) {
      if (!rawSpan || typeof rawSpan !== "object") return null;
      const span = rawSpan as Record<string, unknown>;
      if (!Number.isInteger(span.from) || !Number.isInteger(span.to)) return null;
      const from = Math.max(0, span.from as number);
      const to = Math.min(text.length, span.to as number);
      if (to <= from) continue;
      spans.push({
        from, to,
        ...(span.b === true ? { b: true as const } : {}),
        ...(span.i === true ? { i: true as const } : {}),
        ...(span.c === "gold" || span.c === "red" ? { c: span.c } : {}),
        ...(span.s === "sm" || span.s === "lg" || span.s === "xl" ? { s: span.s } : {}),
        ...(fonts.includes(span.f as LayoutFont) ? { f: span.f as LayoutFont } : {}),
      });
    }
    const kind = kinds.includes(item.kind as LayoutKind) ? item.kind as LayoutKind : "text";
    result.push({
      text,
      kind,
      align: aligns.includes(item.align as LayoutAlign) ? item.align as LayoutAlign : "start",
      size: sizes.includes(item.size as LayoutSize) ? item.size as LayoutSize : "md",
      initial: item.initial === true,
      bold: item.bold === true,
      italic: item.italic === true || (legacy && kind === "note"),
      font: fonts.includes(item.font as LayoutFont) ? item.font as LayoutFont : "book",
      prayer: typeof item.prayer === "boolean" ? item.prayer : kind === "text",
      // Համընկնող հատվածները՝ մեկ հստակ ցանկի։
      spans: compressStyles(expandStyles(text.length, spans)),
    });
  }
  return { v: 2, paragraphs: result };
}

export function parseStoredLayout(json: string | null | undefined): PrayerLayout | null {
  if (!json) return null;
  try { return sanitizeLayout(JSON.parse(json)); } catch { return null; }
}

// Ինչ է անում այս ֆայլը. բրաուզերից կամ բազայից եկած ձևավորման ստուգում և մաքրում պահելուց առաջ (v1 → v2 փոխարկում)։
// Կանչում է app/utils/prayer-layout.ts-ը։
