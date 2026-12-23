import { ArrowRight } from "lucide-react";
import { startTransition, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useFindFlash } from "../utils/find-flash";
import { FloatingHead, Head } from "./head";
import { GoLink, Hero, Picture, slideOf, type Go } from "./parts";
import { nextRead } from "./path";
import { useAnchor, useTopic } from "./topic";
import { TopicText } from "./topics";
import type { Decks, View } from "./types";
import "./read.css";

type Props = { view: View; decks: Decks; go: Go; search: () => void; /** Մարում է ոլորված տեղում (անցման պահին)։ */ leaving: number | null; /** Եկել ենք անցումով, ոչ թե ուղիղ հղումով։ */ late: boolean };

/** Մեկ թեմայի էջը՝ սովորական HTML, առանց 3D-ի։ */
export function Reading({ view, decks, go, search, leaving, late }: Props) {
  const slide = slideOf(view, decks);
  // Անցումից հետո նախ միայն վերևի մասը, տեքստը՝ մի պահ անց, որ անցման վերջը չծանրանա
  const [full, setFull] = useState(!late);
  useEffect(() => {
    if (full) return;
    const timer = window.setTimeout(() => startTransition(() => setFull(true)), 60);
    return () => window.clearTimeout(timer);
  }, [full]);
  const head = { view, decks, go, search };
  return <div className="v3-page" data-leaving={leaving === null ? undefined : true} style={leaving === null ? undefined : { top: -leaving }}>
    <Head {...head} />
    {leaving === null ? <FloatingHead {...head} title={slide.title} /> : null}
    <Hero slide={slide} />
    {full ? <Body view={view} decks={decks} go={go} late={late} /> : <div className="v3-body" />}
  </div>;
}

function Body({ view, decks, go, late }: { view: View; decks: Decks; go: Go; late: boolean }) {
  const slide = slideOf(view, decks);
  // Տոնացույցի տարին հասցեի մեջ է (?year=)
  const { pathname, search } = useLocation();
  const year = new URLSearchParams(search).get("year");
  const topic = useTopic(slide.to === "/church/calendar" && pathname === slide.to && year ? `${slide.to}?year=${year}` : slide.to);
  const ready = Boolean(topic && topic !== "error");
  useAnchor(ready);
  useFindFlash(ready ? slide.to : "", "#v3-text");
  return <>
    <article className="v3-body" id="v3-text" data-section-name={slide.title} data-late={late || undefined}>
      {topic === "error" ? <p role="alert">Տեքստը չբացվեց։ Ստուգեք կապը և փորձեք նորից։</p>
        : topic === null ? <p>Այս էջի տեքստը դեռ պատրաստ չէ։</p>
          : topic ? <TopicText topic={topic} path={slide.to} /> : <div aria-busy="true"><Lines rows={9} /></div>}
    </article>
    <Next view={view} decks={decks} go={go} />
  </>;
}

const Lines = ({ rows }: { rows: number }) => <span className="v3-lines" aria-hidden="true">{Array.from({ length: rows }, (_, at) => <i key={at} style={{ width: `${at === rows - 1 ? 46 : 100 - ((at * 7) % 13)}%` }} />)}</span>;

/** Էջի վերջի «Հաջորդը»։ Սեղմելիս նրա փոքր նկարը մեծանում է հաջորդ էջի նկարի տեղում (transition.ts, small)։ */
function Next({ view, decks, go }: { view: View; decks: Decks; go: Go }) {
  const next = nextRead(view, decks);
  const slide = slideOf(next, decks);
  const line = useRef<HTMLSpanElement>(null);
  // Էջի վերջում նորից ոլորել = բացել հաջորդը։ Հաշվում ենք միայն նոր շարժումը. կարդալու իներցիան երբեք էջ չի բացի
  useEffect(() => {
    let push = 0;
    let before = 0;
    let fresh = false;
    let timer = 0;
    const show = () => line.current?.style.setProperty("--push", String(Math.min(1, push / 900)));
    const onWheel = (event: WheelEvent) => {
      const root = document.documentElement;
      const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
      if (event.timeStamp - before > 250) fresh = atEnd;
      before = event.timeStamp;
      push = atEnd && fresh && event.deltaY > 0 ? push + Math.min(90, event.deltaY) : 0;
      show();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { push = 0; show(); }, 420);
      if (push >= 900) { push = 0; go(next); }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => { window.removeEventListener("wheel", onWheel); window.clearTimeout(timer); };
  }, [next, go]);
  return <div className="v3-next">
    <GoLink className="paper-card" to={next} decks={decks} go={go}>
      <Picture slide={slide} lazy />
      <span><small>Հաջորդը</small><strong>{slide.title}</strong></span>
      <ArrowRight aria-hidden="true" size={19} />
      <span className="v3-push" ref={line} aria-hidden="true" />
    </GoLink>
  </div>;
}

// Ինչ է անում այս ֆայլը. ընթերցման էջի կմախքը (վերնագիր, տեքստ, «Հաջորդը»). տեքստերը՝ topics.tsx։
