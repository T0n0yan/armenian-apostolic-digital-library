import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Back, Down, Front, Head, Picture, slideOf, Teaser, type Go } from "./parts";
import { nextRead } from "./path";
import type { Decks, View } from "./types";
import { inkOn } from "./color";

/** Ընթերցման էջ. սովորական HTML և սովորական ոլորում, առանց 3D-ի։ */
export function Reading({ view, decks, go, leaving }: { view: View; decks: Decks; go: Go; leaving: boolean }) {
  const slide = slideOf(view, decks);
  const figure = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [onPaper, setOnPaper] = useState(false);
  const [hidden, setHidden] = useState(false);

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

  const layer = { view, decks, go, clip: "all", axis: "x" } as const;
  return <div className="v3-page" ref={page} data-leaving={leaving || undefined}>
    <div className="v3-page-head" data-paper={onPaper || undefined} data-hidden={hidden || undefined} style={{ "--ink-on": inkOn(slide.accent) } as React.CSSProperties}><Head view={view} decks={decks} go={go} /></div>
    <section className="v3-hero">
      <Back {...layer} />
      <div className="v3-figure" ref={figure}><Picture slide={slide} /></div>
      <Front {...layer} />
      <div className="v3-hero-down" style={{ "--ink-on": inkOn(slide.accent), "--bg": slide.accent } as React.CSSProperties}><Down onClick={() => body.current?.scrollIntoView({ behavior: "smooth" })} /></div>
    </section>

    <article className="v3-body" ref={body}>
      <p className="v3-eyebrow">{decks[""].find((item) => item.slug === view.deck)?.title}</p>
      <h2>{slide.text || slide.title}</h2>
      <div className="v3-columns">
        <div className="v3-sample"><p>Սա կմախքն է. այստեղ կլինի այս թեմայի ամբողջական տեքստը։</p><Lines rows={6} /></div>
        <p className="v3-aside"><Link className="v3-link" to={slide.to}>Բացել այսօրվա էջը</Link></p>
      </div>
      <div className="v3-wide"><Picture slide={slide} /></div>
      <div className="v3-columns"><h3>Ենթավերնագիր</h3><div className="v3-sample"><Lines rows={7} /></div></div>
      <div className="v3-pair"><Picture slide={slide} /><Picture slide={slide} /></div>
      <div className="v3-columns"><h3>Ենթավերնագիր</h3><div className="v3-sample"><Lines rows={5} /></div></div>
    </article>
    <Teaser view={view} decks={decks} go={go} picture />
  </div>;
}

const Lines = ({ rows }: { rows: number }) => <span className="v3-lines" aria-hidden="true">{Array.from({ length: rows }, (_, at) => <i key={at} style={{ width: `${at === rows - 1 ? 46 : 100 - ((at * 7) % 13)}%` }} />)}</span>;

// Ինչ է անում այս ֆայլը. v3-ի ընթերցման էջը (առայժմ՝ կմախք, տեքստի և նկարների տեղերով)։
