/**
 * Աղոթքի ձևավորումը (գլխավոր ադմինի խմբագիրը)։ Պահվում է `material_layouts`-ում՝ Telegram-ի
 * տեքստից առանձին, այնպես որ սինքը այն չի ջնջում։ Այստեղ միայն մաքուր ֆունկցիաներ են
 * (սերվեր, բրաուզեր, թեստեր)։
 */
export type LayoutColor = "gold" | "red";
export type LayoutCharSize = "sm" | "lg" | "xl";
/** Տառատեսակ. book՝ գրքային (Arian Grqi), serif՝ Noto Serif, sans՝ սովորական (ինտերֆեյսի)։ */
export type LayoutFont = "book" | "serif" | "sans";
/** Մեկ տառի ձևը. դատարկ օբյեկտը՝ սովորական (պարբերության տառատեսակով)։ */
export type CharStyle = { b?: true; i?: true; c?: LayoutColor; s?: LayoutCharSize; f?: LayoutFont };
/** Տառերի հատված [from, to) մեկ ձևով։ */
export type LayoutSpan = CharStyle & { from: number; to: number };
export type LayoutAlign = "start" | "center" | "end" | "justify";
export type LayoutSize = "sm" | "md" | "lg" | "xl";
/** text՝ աղոթքի տեքստ, note՝ նկարագրություն (մանր, շեղ, առանց թռչնատառի), title՝ պիտակ/ենթավերնագիր։ */
export type LayoutKind = "text" | "note" | "title";

export type LayoutParagraph = {
  text: string;
  kind: LayoutKind;
  align: LayoutAlign;
  size: LayoutSize;
  initial: boolean;
  bold: boolean;
  italic: boolean;
  font: LayoutFont;
  /**
   * Բուն աղոթքի մաս է (ոչ նկարագրություն/պիտակ)։ Ընթերցողին չի երևում. պետք է հետագայում
   * աղոթքը առանձին կիսվելու/նկարի վրա դնելու համար (`prayerParagraphs`)։
   */
  prayer: boolean;
  spans: LayoutSpan[];
};

export type PrayerLayout = { v: 2; paragraphs: LayoutParagraph[] };

export const LAYOUT_LIMITS = { paragraphs: 400, text: 8_000, spans: 600, json: 300_000 } as const;

export const aligns: LayoutAlign[] = ["start", "center", "end", "justify"];
export const sizes: LayoutSize[] = ["sm", "md", "lg", "xl"];
export const kinds: LayoutKind[] = ["text", "note", "title"];
export const fonts: LayoutFont[] = ["book", "serif", "sans"];

export const PARAGRAPH_SCALE: Record<LayoutSize, number> = { sm: 0.88, md: 1, lg: 1.16, xl: 1.36 };
export const CHAR_SCALE: Record<LayoutCharSize, number> = { sm: 0.82, lg: 1.22, xl: 1.5 };

export function newParagraph(text = "", patch: Partial<LayoutParagraph> = {}): LayoutParagraph {
  return { text, kind: "text", align: "start", size: "md", initial: false, bold: false, italic: false, font: "book", prayer: true, spans: [], ...patch };
}

// Ինչ է անում այս ֆայլը. աղոթքի ձևավորման տիպերը, սահմանները և նոր պարբերությունը։
// Կանչում են app/utils/prayer-layout/ մյուս ֆայլերը։
