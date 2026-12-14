import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from "react";

/** Ձայնագրության ընթացքում վառվում է կարդացվող համարը, և էջը նրբորեն ոլորվում է դեպի այն։ Մարմինը՝ բառացի PsalmReadAlong-ից։ */
export function useFollowAudio({ indexAt, marking, verseOf, setActive, lineRefs }: {
  indexAt: (audio: HTMLAudioElement) => number; marking: boolean; verseOf: number[];
  setActive: Dispatch<SetStateAction<number>>; lineRefs: MutableRefObject<Array<HTMLParagraphElement | null>>;
}) {
  useEffect(() => {
    const update = (event: Event) => {
      const audio = event.target;
      if (!(audio instanceof HTMLAudioElement) || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      if (audio.classList.contains("audio-dock-audio")) return;
      if (audio.paused && event.type !== "seeked") { if (!marking && (event.type === "pause" || event.type === "ended")) setActive(-1); return; }
      const index = indexAt(audio);
      setActive((current) => {
        if (current !== index && !audio.paused) {
          const element = lineRefs.current[verseOf.indexOf(index)];
          const rect = element?.getBoundingClientRect();
          // Keep the verse in view without yanking the page while the reader looks elsewhere.
          if (element && rect && (rect.top < 80 || rect.bottom > window.innerHeight - 160)) element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return index;
      });
    };
    const types = ["timeupdate", "play", "pause", "ended", "seeked"];
    for (const type of types) document.addEventListener(type, update, true);
    return () => { for (const type of types) document.removeEventListener(type, update, true); };
  }, [indexAt, marking, verseOf, setActive, lineRefs]);
}

// Ինչ է անում այս ֆայլը. լսում է էջի ձայնագրության իրադարձությունները (timeupdate, play, pause…) և ընտրում ընթացիկ համարը։
// Կանչում է psalm-read-along.tsx-ը։
