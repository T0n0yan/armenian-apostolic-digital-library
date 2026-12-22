import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router";
import { paintTitle } from "./art";
import { layoutFor, longest, titlePlace, titleStyle } from "./layout";
import { Down, Head, Picture, slideOf, Teaser, type Go } from "./parts";
import { fontsReady, pictureFonts } from "./placeholder";
import { nextRead } from "./path";
import type { Decks, Slide, View } from "./types";
import { CREAM } from "./color";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Ընթերցման էջ. սովորական HTML և սովորական ոլորում, առանց 3D-ի։ */
export function Reading({ view, decks, go, search, leaving, late }: { view: View; decks: Decks; go: Go; search: () => void; leaving: boolean; late: boolean }) {
  const slide = slideOf(view, decks);
  const figure = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [onPaper, setOnPaper] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Անցումից հետո նախ միայն վերևի էկրանը, տեքստը՝ մի պահ անց, որ անցման վերջը չծանրանա
  const [full, setFull] = useState(!late);
  useEffect(() => {
    if (full) return;
    const timer = window.setTimeout(() => setFull(true), 120);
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

  return <div className="v3-page" ref={page} data-leaving={leaving || undefined}>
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
    let width = 0;
    const paint = () => {
      if (!under.current || !over.current) return;
      width = document.documentElement.clientWidth;
      const layout = layoutFor(width, hero.offsetHeight, parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
      const { size } = titleStyle(slide.title, layout);
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      for (const canvas of [under.current, over.current]) {
        const art = paintTitle(canvas, slide, layout, canvas === over.current, canvas === over.current ? CREAM : getComputedStyle(document.documentElement).getPropertyValue("--ink").trim(), ratio);
        const place = titlePlace(layout, art.height - art.pad * 2, size);
        // Եզրագիծը նկարի ներսում է, որ թղթի վրա չերևա
        const inside = canvas === over.current && figure.current ? { x: figure.current.offsetLeft, y: figure.current.offsetTop } : { x: 0, y: 0 };
        Object.assign(canvas.style, { width: `${art.width}px`, height: `${art.height}px`, left: `${place.left - art.pad - inside.x}px`, top: `${place.hero - art.pad - inside.y}px` });
      }
      setReady(true);
    };
    if (fontsReady()) paint(); else void pictureFonts().then(paint);
    const observer = new ResizeObserver(() => { if (width && width !== document.documentElement.clientWidth) paint(); });
    observer.observe(hero);
    const theme = new MutationObserver(paint);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => { observer.disconnect(); theme.disconnect(); };
  }, [slide, figure]);
  return <>
    <canvas className="v3-hero-art" ref={under} aria-hidden="true" />
    <div className="v3-hero-title"><h1 className="v3-title" data-ghost={ready || undefined} data-many={slide.title.length > 24 || undefined} style={{ "--long": Math.max(6, longest(slide.title)) } as React.CSSProperties}>{slide.title}</h1></div>
    <div className="v3-figure" ref={figure}><Picture slide={slide} /><canvas className="v3-hero-art" ref={over} aria-hidden="true" /></div>
  </>;
}

function Body({ view, decks, go }: { view: View; decks: Decks; go: Go }) {
  const slide = slideOf(view, decks);
  return <>
    <article className="v3-body" id="v3-text">
      <p className="v3-eyebrow">{decks[""].find((item) => item.slug === view.deck)?.title}</p>
      <h2>{slide.text || slide.title}</h2>
      <div className="v3-columns">
        <div className="v3-sample"><p>Սա կմախքն է. այստեղ կլինի այս թեմայի ամբողջական տեքստը։</p><Lines rows={6} /></div>
        <p className="v3-aside"><Link className="v3-link" to={slide.to}>Բացել այսօրվա էջը</Link></p>
      </div>
      <div className="v3-wide"><Picture slide={slide} lazy /></div>
      <div className="v3-columns"><h3>Ենթավերնագիր</h3><div className="v3-sample"><Lines rows={7} /></div></div>
      <div className="v3-pair"><Picture slide={slide} /><Picture slide={slide} lazy /></div>
      <div className="v3-columns"><h3>Ենթավերնագիր</h3><div className="v3-sample"><Lines rows={5} /></div></div>
    </article>
    <Teaser view={view} decks={decks} go={go} picture />
  </>;
}

const Lines = ({ rows }: { rows: number }) => <span className="v3-lines" aria-hidden="true">{Array.from({ length: rows }, (_, at) => <i key={at} style={{ width: `${at === rows - 1 ? 46 : 100 - ((at * 7) % 13)}%` }} />)}</span>;

// Ինչ է անում այս ֆայլը. v3-ի ընթերցման էջը (առայժմ՝ կմախք, տեքստի և նկարների տեղերով)։
