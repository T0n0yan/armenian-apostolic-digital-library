import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { SourceText } from "../components/etiquette-ui";
import { ShareButton } from "../components/share-button";
import { GoLink, slideOf, type Go } from "./parts";
import { nextRead, prevRead } from "./path";
import type { Decks, View } from "./types";

/** Էջի վերջի միակ քարտը՝ «Նախորդը», «Հաջորդը», աղբյուրը, «Կիսվել», «Գրեք մեզ»։ */
export function Ending({ view, decks, go, sources, flagged, share }: { view: View; decks: Decks; go: Go; sources: string[]; /** Էջում «⚑ Ճշտել» նշան կա։ */ flagged: boolean; share: string | null }) {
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
  return <nav className="v3-end paper-card" aria-label="Այլ թեմաներ">
    <div className="v3-end-links">
      <GoLink to={before} decks={decks} go={go}><ArrowLeft aria-hidden="true" size={18} /><span><small>Նախորդը</small><strong>{slideOf(before, decks).title}</strong></span></GoLink>
      <GoLink to={next} decks={decks} go={go}><span><small>Հաջորդը</small><strong>{slideOf(next, decks).title}</strong></span><ArrowRight aria-hidden="true" size={18} /></GoLink>
      <span className="v3-push" ref={line} aria-hidden="true" />
    </div>
    <div className="v3-end-note">
      <p>{sources.length ? <>Աղբյուր. {sources.map((source, index) => <span key={source}>{index ? "; " : ""}<SourceText text={source} /></span>)}։ </> : null}Տեքստը՝ Հայ Առաքելական Եկեղեցու գրքերի հիման վրա։ {flagged ? "Դեռ չստուգված տեղերը նշված են «⚑ Ճշտել» նշանով։ " : ""}Ձեր դեպքի համար դիմեք ձեր ծխի քահանային։</p>
      <span>{share ? <ShareButton className="v3-end-act" pageUrl={share} label exact /> : null}<Link className="v3-end-act" to="/kap">Գրեք մեզ</Link></span>
    </div>
  </nav>;
}

// Ինչ է անում այս ֆայլը. թեմայի էջի վերջի քարտը (նախորդը, հաջորդը, աղբյուր, կիսվել)։
