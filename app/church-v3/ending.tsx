import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { ShareButton } from "../components/share-button";
import { GoLink, slideOf, type Go } from "./parts";
import { nextRead, prevRead } from "./path";
import type { Decks, View } from "./types";

/** Էջի վերջի միակ տողը՝ նախորդը, կիսվել, մեջտեղում աղբյուրը և հաջորդ թեման (տիրոջ որոշում, 2026-12-24, 2026-12-25)։ */
export function Ending({ view, decks, go, share, source }: { view: View; decks: Decks; go: Go; share: string | null; source: string }) {
  const [before, next] = [prevRead(view, decks), nextRead(view, decks)];
  const line = useRef<HTMLSpanElement>(null);
  // Էջի վերջում նորից ոլորել = բացել հաջորդը։ Հաշվում ենք միայն նոր շարժումը. կարդալու իներցիան երբեք էջ չի բացի
  useEffect(() => {
    let push = 0;
    let last = 0;
    let fresh = false;
    let timer = 0;
    const show = () => line.current?.style.setProperty("--push", String(Math.min(1, push / 900)));
    const onWheel = (event: WheelEvent) => {
      const root = document.documentElement;
      const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
      if (event.timeStamp - last > 250) fresh = atEnd;
      last = event.timeStamp;
      push = atEnd && fresh && event.deltaY > 0 ? push + Math.min(90, event.deltaY) : 0;
      show();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { push = 0; show(); }, 420);
      if (push >= 900) { push = 0; go(next); }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => { window.removeEventListener("wheel", onWheel); window.clearTimeout(timer); };
  }, [next, go]);
  return <nav className="v3-end" aria-label="Այլ թեմաներ">
    <div>
      <GoLink className="v3-end-go v3-end-before" to={before} decks={decks} go={go} aria-label={`Նախորդը՝ ${slideOf(before, decks).title}`}><ArrowLeft aria-hidden="true" size={18} /><small>Նախորդը</small><strong>{slideOf(before, decks).title}</strong></GoLink>
      {share ? <ShareButton className="v3-end-round" pageUrl={share} exact here /> : null}
    </div>
    {source ? <p className="v3-source">Աղբյուր. {source}</p> : null}
    <GoLink className="v3-end-go v3-end-next" to={next} decks={decks} go={go}><small>Հաջորդը</small><strong>{slideOf(next, decks).title}</strong><ArrowRight aria-hidden="true" size={18} />
      <span className="v3-push" ref={line} aria-hidden="true" /></GoLink>
  </nav>;
}

// Ինչ է անում այս ֆայլը. թեմայի էջի վերջի տողը (նախորդը, կիսվել, աղբյուրը, հաջորդը). կանչում է reading.tsx-ը։
