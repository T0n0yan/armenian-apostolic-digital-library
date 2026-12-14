import { useLayoutEffect, useRef, type MutableRefObject } from "react";

/** Ընթացիկ համարի կողքի ոսկե գիծը. մեկ տարր, որ սահում է տողից տող։ Մարմինը՝ բառացի PsalmReadAlong-ից։ */
export function useVerseBar({ lineRefs, verseOf, active, following }: {
  lineRefs: MutableRefObject<Array<HTMLParagraphElement | null>>; verseOf: number[]; active: number; following: boolean;
}) {
  // Ընթացիկ համարի ոսկե գիծը մեկ տարր է, որ սահուն սահում է տողից տող (ինչպես ներդիրներում),
  // ոչ թե անջատվում մի տողում ու միանում մյուսում։
  const barRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const place = () => {
      const rows = lineRefs.current.filter((element, index) => element && verseOf[index] === active) as HTMLElement[];
      if (!following || !rows.length) { bar.style.opacity = "0"; return; }
      const top = rows[0].offsetTop;
      const last = rows[rows.length - 1];
      const hidden = bar.style.opacity !== "1";
      // Առաջին անգամ հայտնվելիս գիծը տեղում է երևում, չի սահում վերևից։
      if (hidden) bar.style.transition = "none";
      bar.style.transform = `translate3d(0, ${top}px, 0)`;
      bar.style.height = `${last.offsetTop + last.offsetHeight - top}px`;
      if (hidden) { void bar.offsetHeight; bar.style.transition = ""; }
      bar.style.opacity = "1";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [active, following, verseOf, lineRefs]);
  return barRef;
}

// Ինչ է անում այս ֆայլը. ձայնին հետևելիս ընթացիկ համարի ոսկե գծի դիրքը և բարձրությունը։
// Կանչում է psalm-read-along.tsx-ը։
