const SITE_SANS = '"Noto Sans Armenian Site"';

/** Երբ սարքում հայերեն տառ չկա, բոլոր տառերի տեղը նույն դատարկ քառակուսին է, այսինքն՝ լայնությունները հավասար են։ */
export const lacksLetters = (widths: number[]) => widths.length > 1 && widths.every((width) => Math.abs(width - widths[0]) < 0.01);

/**
 * Սարքի սովորական տառատեսակում հայերեն չկա (լինում է Linux-ում)՝ դնել կայքի Noto Sans Armenian-ը։
 * Այն ցանկում առաջինն է. վերջում դրված տառատեսակը Chrome-ը տեքստի մի մասում չէր կիրառում (որոնման դաշտ, ֆիլտրեր)։
 * Լատինատառն ու թվերը մնում են սարքինը (unicode-range, armenian-sans.css)։ Մյուս սարքերում ոչինչ չի փոխվում.
 * եթե այն միշտ ցանկում լիներ, iPhone-ի և Mac-ի տառերն էլ կփոխվեին։
 */
export function ensureArmenianFont() {
  const root = document.documentElement;
  const sans = getComputedStyle(root).getPropertyValue("--font-sans").trim();
  const pen = document.createElement("canvas").getContext("2d");
  if (!sans || !pen) return;
  pen.font = `40px ${sans}`;
  if (lacksLetters([..."իլՄՓջ"].map((letter) => pen.measureText(letter).width))) root.style.setProperty("--font-sans", `${SITE_SANS}, ${sans}`);
}

// Ինչ է անում այս ֆայլը. հայերեն տառերի պահեստային տարբերակը՝ այն սարքերի համար, որոնք հայերեն տառատեսակ չունեն. կանչում է root.tsx-ը։
