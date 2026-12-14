import { useMemo } from "react";

import { psalmLines, verseNumber } from "../../utils/psalm-verses";

/** Սաղմոսի տողերը և համարները (ո՞ր տողը ո՞ր համարին է պատկանում)։ Մարմինը՝ բառացի PsalmReadAlong-ից։ */
export function usePsalmVerses(text: string, numbered: boolean) {
  // Սաղմոսը՝ գրադարանի կանոնով (վերնագիր, համարներ, ենթավերնագրեր), իսկ մնացածը՝ տող առ տող։
  const parsed = useMemo(() => (numbered
    ? psalmLines(text).filter((line) => line.kind !== "label")
    : text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => ({ text: line, kind: "verse" as const }))), [numbered, text]);
  const lines = useMemo(() => parsed.map((line) => line.text), [parsed]);
  // Only numbered verses are marked and followed ("1 Երանելի է…"); the title, the psalm number and
  // the superscription are not. Numbering may start at 2; an unnumbered line after a verse belongs to it.
  const { verseOf, verseCount, verseNumbers } = useMemo(() => {
    const map: number[] = [];
    const numbers: number[] = [];
    let current = -1;
    for (const line of parsed) {
      // Առանց համարների տեքստում ամեն տողն ինքն է «համարը»։
      const number = line.kind === "verse" ? (numbered ? verseNumber(line.text) : current + 2) : null;
      if (number) { current += 1; numbers.push(Number(number)); }
      // Superscription and headings belong to no verse; a continuation to the verse before it.
      map.push(line.kind === "verse" || line.kind === "continuation" ? current : -1);
    }
    return { verseOf: map, verseCount: current + 1, verseNumbers: numbers };
  }, [numbered, parsed]);
  return { parsed, lines, verseOf, verseCount, verseNumbers };
}

// Ինչ է անում այս ֆայլը. սաղմոսի (կամ աղոթքի) տեքստը բաժանում է տողերի և համարների՝ ձայնին հետևելու համար։
// Կանչում է psalm-read-along.tsx-ը։
