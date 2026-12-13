// Աղոթքի ձևավորման մուտքի կետը. մասերը՝ app/utils/prayer-layout/ թղթապանակում։
export { type LayoutColor, type LayoutCharSize, type LayoutFont, type CharStyle, type LayoutSpan, type LayoutAlign, type LayoutSize, type LayoutKind, type LayoutParagraph, type PrayerLayout, LAYOUT_LIMITS, PARAGRAPH_SCALE, CHAR_SCALE, newParagraph } from "./prayer-layout/model";
export { expandStyles, compressStyles, type StyleCommand, applyStyle, rangeStyle, editText, splitOnBlankLines, mergeParagraphs, initialIndex, type LayoutSegment, paragraphSegments } from "./prayer-layout/styles";
export { sanitizeLayout, parseStoredLayout } from "./prayer-layout/sanitize";
export { sourceParagraphs, seedLayout, prayerParagraphs, sourceHash } from "./prayer-layout/source";

// Ինչ է անում այս ֆայլը. աղոթքի ձևավորման (material_layouts) մաքուր ֆունկցիաների մուտքի կետ՝ սերվերի, բրաուզերի և թեստերի համար։
// Կանչում են prayer-layout-editor.tsx, prayer-layout-view.tsx, material.tsx, material-page.server.ts, material-layouts.server.ts և material-layout-api.ts ֆայլերը։
