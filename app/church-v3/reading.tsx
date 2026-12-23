import { startTransition, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useLocation } from "react-router";
import { paintTitle } from "./art";
import { measureLayout, titlePlace, titleStyle } from "./layout";
import { Down, Head, Picture, slideOf, Teaser, type Go } from "./parts";
import { fontsReady, pictureFonts } from "./placeholder";
import { nextRead } from "./path";
import type { Decks, Slide, View } from "./types";
import { useAnchor, useTopic } from "./topic";
import { TopicText } from "./topics";
import { useFindFlash } from "../utils/find-flash";
import { CREAM } from "./color";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Ընթերցման էջ. սովորական HTML և սովորական ոլորում, առանց 3D-ի։ `leaving`՝ որտեղ էր ոլորված, երբ դուրս եկան (մարում է այդ տեղում)։ */
export function Reading({ view, decks, go, search, leaving, late }: { view: View; decks: Decks; go: Go; search: () => void; leaving: number | null; late: boolean }) {
  const slide = slideOf(view, decks);
  const figure = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [onPaper, setOnPaper] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Անցումից հետո նախ միայն վերևի էկրանը, տեքստը՝ մի պահ անց, որ անցման վերջը չծանրանա
  const [full, setFull] = useState(!late);
  useEffect(() => {
    if (full) return;
    const timer = window.setTimeout(() => startTransition(() => setFull(true)), 120);
    return () => window.clearTimeout(timer);
  }, [full]);

  // Նկարը ոլորելիս մի քիչ պտտվում և փոքրանում է, վերևի տողը թաքնվում է կարդալիս
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let queued = 0;
    let before = window.scrollY;
    const update = () => {
      queued = 0;
      const y = window.scrollY;
      const height = figure.current?.parentElement?.offsetHeight ?? 1;
      const part = Math.min(1, Math.max(0, y / height));
      if (figure.current && !still) figure.current.style.transform = `rotate(${(-0.2 * part).toFixed(4)}rad) scale(${(1 - 0.25 * part).toFixed(4)})`;
      setOnPaper(y > height - 44);
      if (Math.abs(y - before) > 6) { setHidden(y > before && y > 40); before = y; }
    };
    const onScroll = () => { queued ||= requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(queued); };
  }, []);

  // Էջի վերջում շարունակել ոլորել = բացել հաջորդը (գիծը լցվում է, պատահական չի բացվի)
  useEffect(() => {
    let push = 0;
    let timer = 0;
    const show = () => page.current?.style.setProperty("--push", String(Math.min(1, push / 900)));
    const onWheel = (event: WheelEvent) => {
      const root = document.documentElement;
      const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
      push = atEnd && event.deltaY > 0 ? push + Math.min(90, event.deltaY) : 0;
      show();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { push = 0; show(); }, 420);
      if (push >= 900) { push = 0; go(nextRead(view, decks)); }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => { window.removeEventListener("wheel", onWheel); window.clearTimeout(timer); };
  }, [view, decks, go]);

  return <div className="v3-page" ref={page} data-leaving={leaving === null ? undefined : true} style={leaving === null ? undefined : { top: -leaving }}>
    <div className="v3-page-head" data-paper={onPaper || undefined} data-hidden={hidden || undefined}><Head view={view} decks={decks} go={go} search={search} /></div>
    <section className="v3-hero">
      <HeroTitle slide={slide} figure={figure} />
      <Down onClick={() => document.getElementById("v3-text")?.scrollIntoView({ behavior: "smooth" })} />
    </section>
    {full ? <Body view={view} decks={decks} go={go} /> : <div className="v3-body v3-body-wait" />}
  </div>;
}

/** Վերնագիրը՝ նկարի տակ լիքը, նկարի վրա եզրագիծ. ճիշտ նույն պատկերը, ինչ 3D-ում, որ փոխանցումը չերևա։ */
function HeroTitle({ slide, figure }: { slide: Slide; figure: RefObject<HTMLDivElement | null> }) {
  const under = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const hero = under.current?.parentElement;
    if (!hero) return;
    let place = "";
    // Նկարի տեղը կարող է փոխվել նաև առանց լայնության (ուղիղ հղումով բացելիս չափերը գալիս են մի պահ անց)
    const spot = () => `${document.documentElement.clientWidth}/${figure.current?.offsetLeft}/${figure.current?.offsetTop}/${figure.current?.offsetWidth}`;
    const paint = () => {
      if (!under.current || !over.current) return;
      place = spot();
      const layout = measureLayout(document.querySelector<HTMLElement>(".v3-stage")!, hero.offsetHeight);
      const { size } = titleStyle(layout);
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      for (const canvas of [under.current, over.current]) {
        const art = paintTitle(canvas, slide, layout, canvas === over.current ? "o" : "s", canvas === over.current ? CREAM : getComputedStyle(document.documentElement).getPropertyValue("--ink").trim(), ratio);
        const corner = titlePlace(layout, art.height - art.pad * 2, size);
        // Եզրագիծը նկարի ներսում է, որ թղթի վրա չերևա
        const inside = canvas === over.current && figure.current ? { x: figure.current.offsetLeft, y: figure.current.offsetTop } : { x: 0, y: 0 };
        Object.assign(canvas.style, { width: `${art.width}px`, height: `${art.height}px`, left: `${corner.left - art.pad - inside.x}px`, top: `${corner.hero - art.pad - inside.y}px` });
      }
      setReady(true);
    };
    if (fontsReady()) paint(); else void pictureFonts().then(paint);
    const observer = new ResizeObserver(() => { if (place && place !== spot()) paint(); });
    observer.observe(hero);
    if (figure.current) observer.observe(figure.current);
    const theme = new MutationObserver(paint);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => { observer.disconnect(); theme.disconnect(); };
  }, [slide, figure]);
  return <>
    <canvas className="v3-hero-art" ref={under} aria-hidden="true" />
    <div className="v3-hero-title"><h1 className="v3-title" data-ghost={ready || undefined}>{slide.title}</h1></div>
    <div className="v3-figure" ref={figure}><Picture slide={slide} /><canvas className="v3-hero-art" ref={over} aria-hidden="true" /></div>
  </>;
}

function Body({ view, decks, go }: { view: View; decks: Decks; go: Go }) {
  const slide = slideOf(view, decks);
  // Տոնացույցի տարին հասցեի մեջ է (?year=)
  const { pathname, search } = useLocation();
  const year = new URLSearchParams(search).get("year");
  const topic = useTopic(slide.to === "/church/calendar" && pathname === slide.to && year ? `${slide.to}?year=${year}` : slide.to);
  const ready = Boolean(topic && topic !== "error");
  useAnchor(ready);
  useFindFlash(ready ? slide.to : "", "#v3-text");
  return <>
    <article className="v3-body" id="v3-text" data-section-name={slide.title}>
      <p className="v3-eyebrow">{decks[""].find((item) => item.slug === view.deck)?.title}</p>
      <h2>{slide.text || slide.title}</h2>
      {topic === "error" ? <p className="v3-topic" role="alert">Տեքստը չբացվեց։ Ստուգեք կապը և փորձեք նորից։</p>
        : topic === null ? <p className="v3-topic">Այս էջի տեքստը դեռ պատրաստ չէ։</p>
          : topic ? <TopicText topic={topic} path={slide.to} /> : <div className="v3-topic" aria-busy="true"><Lines rows={9} /></div>}
    </article>
    <Teaser view={view} decks={decks} go={go} picture />
  </>;
}

const Lines = ({ rows }: { rows: number }) => <span className="v3-lines" aria-hidden="true">{Array.from({ length: rows }, (_, at) => <i key={at} style={{ width: `${at === rows - 1 ? 46 : 100 - ((at * 7) % 13)}%` }} />)}</span>;

// Ինչ է անում այս ֆայլը. ընթերցման էջի կմախքը (նկար, վերնագիր, տեքստ, «Հաջորդը»). տեքստերը՝ topics.tsx։
