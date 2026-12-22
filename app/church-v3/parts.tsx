import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { inkOn } from "./color";
import { childView, nextRead, parentView, viewPath } from "./path";
import { paintPicture, pictureFonts } from "./placeholder";
import type { Decks, Slide, View } from "./types";

export type Go = (view: View) => void;

export const slideOf = (view: View, decks: Decks) => decks[view.deck][view.index];
const css = (vars: Record<string, string | number>) => vars as CSSProperties;

/** Հղում, որը սովորական հղում է, բայց սեղմելիս բացվում է մեր անցումով։ */
export function GoLink({ to, decks, go, children, className, ...rest }: { to: View; decks: Decks; go: Go; children: ReactNode; className?: string; "aria-label"?: string; tabIndex?: number }) {
  const click = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    go(to);
  };
  return <Link {...rest} className={className} to={viewPath(to, decks)} onClick={click}>{children}</Link>;
}

/** Ժամանակավոր նկարը HTML-ում (ընթերցման էջ, կամ երբ 3D չկա)։ */
export function Picture({ slide, className }: { slide: Slide; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    void pictureFonts().then(() => { if (live && canvas.current) paintPicture(canvas.current, slide); });
    return () => { live = false; };
  }, [slide]);
  return <canvas ref={(node) => { if (node && canvas.current !== node) paintPicture(node, slide); canvas.current = node; }} className={className} style={{ background: slide.paint }} aria-hidden="true" />;
}

/** Տեքստի փոխարինում. հինը բարձրանում է, նորը գալիս է տակից (կամ հակառակը)։ */
function Swap({ index, children }: { index: number; children: (index: number) => ReactNode }) {
  const [state, setState] = useState<{ now: number; before: number | null }>({ now: index, before: null });
  if (state.now !== index) setState({ now: index, before: state.now });
  useEffect(() => {
    if (state.before === null) return;
    const timer = window.setTimeout(() => setState((value) => ({ ...value, before: null })), 900);
    return () => window.clearTimeout(timer);
  }, [state]);
  const [moved, setMoved] = useState(false);
  if (state.before !== null && !moved) setMoved(true);
  const down = state.before === null || state.now > state.before;
  return <div className="v3-swap" data-way={down ? "next" : "back"}>
    {[state.before, state.now].map((at) => at === null ? null : (
      <div key={at} className={at === state.now ? (moved ? "v3-in" : "v3-still") : "v3-out"} aria-hidden={at === state.now ? undefined : true}>{children(at)}</div>
    ))}
  </div>;
}

const longest = (title: string) => Math.max(...title.split(/\s+/).map((word) => word.length), 6);

function Title({ slide, solid, hero }: { slide: Slide; solid: boolean; hero?: boolean }) {
  const Tag = solid ? "h1" : "div";
  return <Tag className={`v3-title ${solid ? "v3-solid" : "v3-outline"}`} aria-hidden={solid ? undefined : true} data-hero={hero || undefined} data-many={slide.title.length > 24 || undefined} style={css({ "--long": longest(slide.title) })}>
    <span className="v3-mask"><span className="v3-move">{slide.title}</span></span>
  </Tag>;
}

export function Head({ view, decks, go }: { view: View; decks: Decks; go: Go }) {
  const up = parentView(view);
  const back = view.kind === "read" ? decks[""].find((slide) => slide.slug === view.deck)!.title : "Կարգեր և վարքեր";
  return <header className="v3-head">
    {view.deck ? <GoLink className="v3-link" to={up} decks={decks} go={go}><ArrowLeft aria-hidden="true" /><span>{back}</span></GoLink>
      : <Link className="v3-link" to="/"><ArrowLeft aria-hidden="true" /><span>Գրադարան</span></Link>}
    <Link className="v3-link v3-link-when" to="/church/when"><span>Ի՞նչ անել, երբ…</span></Link>
  </header>;
}

const colors = (view: View, slide: Slide) => {
  const bg = view.kind === "read" ? slide.accent : slide.bg;
  return { "--bg": bg, "--accent": slide.accent, "--ink-on": inkOn(bg), "--title": view.kind === "read" ? inkOn(bg) : slide.accent };
};

type LayerProps = { view: View; decks: Decks; go: Go; clip: "all" | "covered" | "rest"; axis: "x" | "y"; pick?: (index: number) => void };

/** Նկարների տակի շերտ. ֆոն, եզրի գիծ, լիքը վերնագիր։ */
export function Back({ view, decks, clip, axis }: LayerProps) {
  const slide = slideOf(view, decks);
  return <div className="v3-layer" data-clip={clip} data-axis={axis} data-kind={view.kind} style={css(colors(view, slide))}>
    <div className="v3-bg" />
    {view.kind === "deck" ? <div className="v3-bar" /> : null}
    <div className="v3-clip">
      {view.kind === "deck"
        ? <div className="v3-copy"><Swap index={view.index}>{(at) => <Title slide={decks[view.deck][at]} solid />}</Swap></div>
        : <div className="v3-hero-title"><Title slide={slide} solid hero /></div>}
    </div>
  </div>;
}

/** Նկարների վրայի շերտ. վերնագրի եզրագիծ, տեքստ, հղում, կետեր։ */
export function Front({ view, decks, go, clip, axis, pick }: LayerProps) {
  const slide = slideOf(view, decks);
  const deck = decks[view.deck];
  return <div className="v3-layer v3-front" data-clip={clip} data-axis={axis} data-kind={view.kind} style={css(colors(view, slide))} inert={!pick && clip !== "all"}>
    <div className="v3-clip">
      <Head view={view} decks={decks} go={go} />
      {view.kind === "deck" ? <>
        <div className="v3-copy" aria-live="polite"><Swap index={view.index}>{(at) => <>
          <Title slide={deck[at]} solid={false} />
          <p className="v3-text"><span className="v3-mask"><span className="v3-move">{deck[at].text}</span></span></p>
          <p className="v3-open"><span className="v3-mask"><span className="v3-move">
            <GoLink className="v3-link" to={childView({ ...view, index: at }, decks)} decks={decks} go={go} aria-label={`Բացել՝ ${deck[at].title}`}><span>{view.deck ? "Կարդալ" : "Բացել բաժինը"}</span><ArrowRight aria-hidden="true" /></GoLink>
          </span></span></p>
        </>}</Swap></div>
        <Card deck={deck} index={view.index} />
        <nav className="v3-dots" aria-label="Սլայդեր">
          {deck.map((item, at) => <button key={item.id} type="button" onClick={() => pick?.(at)} aria-label={item.title} aria-current={at === view.index ? "true" : undefined}><i /></button>)}
        </nav>
      </> : <><div className="v3-hero-title"><Title slide={slide} solid={false} hero /></div><Down /></>}
    </div>
  </div>;
}

/** Փոքր քարտ, որը ամեն սլայդի հետ շրջվում է։ */
function Card({ deck, index }: { deck: Slide[]; index: number }) {
  const [flip, setFlip] = useState({ index, turns: 0, faces: [index, index] });
  if (flip.index !== index) {
    const turns = flip.turns + Math.sign(index - flip.index);
    const faces = [...flip.faces];
    faces[Math.abs(turns) % 2] = index;
    setFlip({ index, turns, faces });
  }
  return <div className="v3-card" aria-hidden="true"><div className="v3-card-turn" style={{ transform: `rotateX(${flip.turns * 180}deg)` }}>
    {flip.faces.map((at, side) => <div key={side} className="v3-card-face" data-shown={side === Math.abs(flip.turns) % 2 || undefined} style={{ background: deck[at].paint }}><b>{deck[at].letter}</b><span>{deck[at].note}</span></div>)}
  </div></div>;
}

export function Down({ onClick }: { onClick?: () => void }) {
  return <button className="v3-down" type="button" onClick={onClick} aria-label="Իջնել տեքստին"><ArrowDown aria-hidden="true" /></button>;
}

/** Էջի վերջի «Հաջորդը». նկարը թեքված և մոխրագույն է, մինչև բացելը։ */
export function Teaser({ view, decks, go, picture }: { view: View; decks: Decks; go: Go; picture: boolean }) {
  const next = nextRead(view, decks);
  const slide = slideOf(next, decks);
  return <GoLink className="v3-teaser" to={next} decks={decks} go={go}>
    <span className="v3-teaser-in" style={css({ "--bg": slide.bg, "--ink-on": inkOn(slide.bg), "--accent": slide.accent })}>
      <span className="v3-teaser-label">Հաջորդը</span>
      {picture ? <Picture slide={slide} className="v3-figure v3-figure-next" /> : null}
      <span className="v3-teaser-title">{slide.title}</span>
      <span className="v3-push" aria-hidden="true" />
    </span>
  </GoLink>;
}

// Ինչ է անում այս ֆայլը. v3-ի էկրանների մասերը (վերնագիր, տեքստ, կետեր, շրջվող քարտ, «Հաջորդը»)։
