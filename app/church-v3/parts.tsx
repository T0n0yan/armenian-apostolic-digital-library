import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { BackLink, HeaderSearchLink } from "../components/page-layout";
import { RADIUS } from "./layout";
import { childView, nextRead, parentView, sectionIndex, viewPath } from "./path";
import { fontsReady, paintNext, paintPicture, pictureFonts } from "./placeholder";
import type { Decks, Slide, View } from "./types";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Պատուհան, որի եզրը շարժում է director-ը (տես apply)։ */
export function Edge({ clip, children }: { clip: string; children: ReactNode }) {
  return clip === "all" ? <div className="v3-clip">{children}</div> : <div className="v3-edge" data-edge={clip}><div className="v3-clip">{children}</div></div>;
}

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

/** Ժամանակավոր նկարը HTML-ում (ընթերցման էջ, կամ երբ 3D չկա)։ `lazy`՝ միայն երբ մոտենում ես դրան։ */
export function Picture({ slide, className, lazy, next, on }: { slide: Slide; className?: string; lazy?: boolean; next?: boolean; on?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useIsomorphicLayoutEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let live = true;
    const paint = () => { if (live) (next ? paintNext : paintPicture)(node, slide, node.clientWidth * Math.min(2, window.devicePixelRatio || 1) * (next ? 1.12 : 1), next ? RADIUS * Math.min(2, window.devicePixelRatio || 1) : undefined); };
    if (!lazy) {
      paint();
      if (!fontsReady()) void pictureFonts().then(paint);
      return () => { live = false; };
    }
    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      void pictureFonts().then(paint);
    }, { rootMargin: "60% 0px" });
    watch.observe(node);
    return () => { live = false; watch.disconnect(); };
  }, [slide, lazy, next]);
  return <canvas ref={canvas} className={className} data-on={on || undefined} style={next ? undefined : { background: slide.paint }} aria-hidden="true" />;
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

export function Title({ slide, solid, hero }: { slide: Slide; solid: boolean; hero?: boolean }) {
  // Երկու շերտից իսկական վերնագիրը (h1) վերևինն է. 3D ռեժիմում այն թափանցիկ է, իսկ տառերը նկարում է շարժիչը
  const Tag = solid ? "div" : "h1";
  return <Tag className={`v3-title ${solid ? "v3-solid" : "v3-outline"}`} aria-hidden={solid || undefined} data-hero={hero || undefined}>
    <span className="v3-mask"><span className="v3-move">{slide.title}</span></span>
  </Tag>;
}

/** Վերևի տողը. նույն կոճակները, նույն չափն ու տեղը, ինչ կայքի մյուս էջերում (page-layout.tsx, HeaderBar)։ */
export function Head({ view, decks, go, search }: { view: View; decks: Decks; go: Go; search?: () => void }) {
  const back = view.kind === "read" ? decks[""][sectionIndex(view, decks)].title : "Կարգեր և վարքեր";
  const look = "inline-flex min-h-11 min-w-0 items-center gap-[7px] rounded-control px-[2px] text-sm font-bold text-gold-bright no-underline transition-colors hover:text-ink";
  const inner = (label: string) => <><ArrowLeft aria-hidden="true" size={17} strokeWidth={2} /><span className="truncate">{label}</span></>;
  return <header className="v3-head">
    {view.kind !== "deck" ? <GoLink className={look} to={parentView(view)} decks={decks} go={go}>{inner(back)}</GoLink> : <BackLink className={look} to="/">{inner("Գրադարան")}</BackLink>}
    <HeaderSearchLink onSearch={search} />
  </header>;
}

type LayerProps = { view: View; decks: Decks; go: Go; search?: () => void; clip: "all" | "covered" | "rest"; axis: "x" | "y"; pick?: (index: number) => void; fade?: "in" | "out"; inner?: ReactNode };

/** Նկարների տակի շերտ. լիքը վերնագիր։ Ֆոն չունի. երևում է կայքի մագաղաթը։ */
export function Back({ view, decks, clip, axis }: LayerProps) {
  if (view.kind === "list" || view.kind === "when") return null;
  const slide = slideOf(view, decks);
  return <div className="v3-layer" data-clip={clip} data-axis={axis} data-kind={view.kind}>
    <div className="v3-clip">
      {view.kind === "deck"
        ? <div className="v3-copy"><Swap index={view.index}>{(at) => <Title slide={decks[view.deck][at]} solid />}</Swap></div>
        : <div className="v3-hero-title"><Title slide={slide} solid hero /></div>}
    </div>
  </div>;
}

/** Նկարների վրայի շերտ. վերնագրի եզրագիծ, տեքստ, հղում, կետեր։ */
export function Front({ view, decks, go, search, clip, axis, pick, plain, fade, inner }: LayerProps & { plain?: boolean }) {
  if (view.kind === "list" || view.kind === "when") {
    return <div className="v3-layer v3-front" data-kind={view.kind} data-fade={fade} inert>
      <Edge clip={clip}>
        <div data-scrolled={viewPath(view, decks)}>{inner}</div>
        <Head view={view} decks={decks} go={go} search={search} />
      </Edge>
    </div>;
  }
  const slide = slideOf(view, decks);
  const deck = decks[view.deck];
  return <div className="v3-layer v3-front" data-axis={axis} data-kind={view.kind} data-fade={fade} inert={!pick}>
    <Edge clip={clip}>
      <Head view={view} decks={decks} go={go} search={search} />
      {view.kind === "deck" ? <>
        <div className="v3-copy" aria-live="polite"><Swap index={view.index}>{(at) => <>
          <Title slide={deck[at]} solid={false} />
          <p className="v3-text"><span className="v3-mask"><span className="v3-move">{deck[at].text}</span></span></p>
        </>}</Swap>
          <p className="v3-open">
            <GoLink className="v3-go" to={childView(view, decks)} decks={decks} go={go} aria-label={`Բացել՝ ${slide.title}`}><span>Բացել բաժինը</span><ArrowRight aria-hidden="true" /></GoLink>
            <GoLink className="pill-link v3-when" to={{ kind: "when", deck: "", index: 0 }} decks={decks} go={go}>Ի՞նչ անել, երբ…</GoLink>
          </p>
        </div>
        {plain ? <Card deck={deck} index={view.index} /> : null}
        <nav className="v3-dots" aria-label="Սլայդեր">
          {deck.map((item, at) => <button key={item.id} type="button" onClick={() => pick?.(at)} aria-label={item.title} aria-current={at === view.index ? "true" : undefined}><i /></button>)}
        </nav>
      </> : <><div className="v3-hero-title"><Title slide={slide} solid={false} hero /></div><Down /></>}
    </Edge>
  </div>;
}

/** Փոքր քարտ (միայն առանց 3D-ի. 3D-ում այն նկարում է շարժիչը), որը ամեն սլայդի հետ շրջվում է։ */
function Card({ deck, index }: { deck: Slide[]; index: number }) {
  const [flip, setFlip] = useState({ index, turns: 0, faces: [index, index] });
  if (flip.index !== index) {
    const turns = flip.turns + Math.sign(index - flip.index);
    const faces = [...flip.faces];
    faces[Math.abs(turns) % 2] = index;
    setFlip({ index, turns, faces });
  }
  return <div className="v3-card" aria-hidden="true"><div className="v3-card-turn" style={{ transform: `rotateX(${flip.turns * 180}deg)` }}>
    {flip.faces.map((at, side) => <div key={side} className="v3-card-face" data-shown={side === Math.abs(flip.turns) % 2 || undefined}><b>{deck[at].letter}</b><span>{deck[at].note}</span></div>)}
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
    <span className="v3-teaser-in">
      <span className="v3-teaser-label">Հաջորդը</span>
      {picture ? <Picture slide={slide} className="v3-figure v3-figure-next" lazy next /> : null}
      <span className="v3-teaser-title">{slide.title}</span>
      <span className="v3-push" aria-hidden="true" />
    </span>
  </GoLink>;
}

// Ինչ է անում այս ֆայլը. v3-ի էկրանների մասերը (վերնագիր, տեքստ, կետեր, շրջվող քարտ, «Հաջորդը»)։
