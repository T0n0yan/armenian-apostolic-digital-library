/** Երբ սարքում հայերեն տառ չկա, բոլոր տառերի տեղը նույն դատարկ քառակուսին է, այսինքն՝ լայնությունները հավասար են։ */
export const lacksLetters = (widths: number[]) => widths.length > 1 && widths.every((width) => Math.abs(width - widths[0]) < 0.01);

/**
 * Սարքի սովորական տառատեսակում հայերեն չկա (լինում է Linux-ում)՝ ավելացնել կայքի Noto Serif Armenian-ը։
 * Մյուս սարքերում ոչինչ չի փոխվում. եթե այն միշտ ցանկում լիներ, iPhone-ի և Mac-ի տառերն էլ կփոխվեին։
 */
export function ensureArmenianFont() {
  const root = document.documentElement;
  const sans = getComputedStyle(root).getPropertyValue("--font-sans").trim();
  const pen = document.createElement("canvas").getContext("2d");
  if (!sans || !pen) return;
  pen.font = `40px ${sans}`;
  if (lacksLetters([..."իլՄՓջ"].map((letter) => pen.measureText(letter).width))) root.style.setProperty("--font-sans", `${sans}, "Noto Serif Armenian"`);
}

// Ինչ է անում այս ֆայլը. հայերեն տառերի պահեստային տարբերակը՝ այն սարքերի համար, որոնք հայերեն տառատեսակ չունեն. կանչում է root.tsx-ը։
