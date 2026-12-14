import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";

/** Համարի պատուհանը. կիսված հղումով («#3») բացվելը, «▶ Լսել»-ը և դրսում հպելով փակվելը։ Մարմինը՝ բառացի PsalmReadAlong-ից, նույն հերթականությամբ։ */
export function usePsalmPopup({ verseNumbers, verseOf, lineRefs, listenFrom }: {
  verseNumbers: number[]; verseOf: number[]; lineRefs: MutableRefObject<Array<HTMLParagraphElement | null>>; listenFrom: (index: number) => void;
}) {
  // The verse lit for a moment (a shared link «/psalms/22#3»), an index into the numbered verses.
  const [selected, setSelected] = useState<number | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closePopup = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSelected(null), 380);
  }, []);
  const openPopup = useCallback((index: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setSelected(index);
  }, []);
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  // A shared verse ("/psalms/22#3"): light it for a moment.
  useEffect(() => {
    const number = Number(window.location.hash.slice(1));
    const index = Number.isInteger(number) && number > 0 ? verseNumbers.indexOf(number) : -1;
    if (index < 0) return;
    openPopup(index);
    lineRefs.current[verseOf.indexOf(index)]?.scrollIntoView({ block: "center" });
    const timer = setTimeout(closePopup, 3_000);
    return () => clearTimeout(timer);
  }, [closePopup, openPopup, verseNumbers, verseOf, lineRefs]);

  // Նշման պատուհանի «▶ Լսել» (components/highlight-layer.tsx)՝ այս համարից։
  useEffect(() => {
    const onListen = (event: Event) => {
      const index = verseNumbers.indexOf(Number((event as CustomEvent<{ verse: number }>).detail?.verse));
      if (index >= 0) listenFrom(index);
    };
    window.addEventListener("psalm-listen", onListen);
    return () => window.removeEventListener("psalm-listen", onListen);
  });

  // A tap outside the verses and the popup, or Escape, closes the popup.
  useEffect(() => {
    if (selected === null) return;
    const onDown = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-verse-popup], .psalm-lines [data-verse]")) return;
      closePopup();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closePopup(); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [closePopup, selected]);
  return { selected };
}

// Ինչ է անում այս ֆայլը. սաղմոսի համարի պատուհանի վիճակը (ո՞ր համարն է ընտրված) և նրա բացվել-փակվելը։
// Կանչում է psalm-read-along.tsx-ը։
