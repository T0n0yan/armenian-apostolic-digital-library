import { ArrowRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { onTheme } from "./color";
import { Dots } from "./dots";
import { FindButton, FindField } from "./find";
import { Head } from "./head";
import { childView, isPlain, viewPath } from "./path";
import { fontsReady, paintPicture, pictureFonts } from "./placeholder";
import { PaintedTitle } from "./title";
import type { Decks, Slide, View } from "./types";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type Go = (view: View) => void;

export const slideOf = (view: View, decks: Decks) => decks[view.deck][view.index];

/** Հղում, որը սովորական հղում է, բայց սեղմելիս բացվում է մեր անցումով։ */
export function GoLink({ to, decks, go, children, className, ...rest }: { to: View; decks: Decks; go: Go; children: ReactNode; className?: string; "aria-label"?: string; tabIndex?: number }) {
  const click = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    go(to);
  };
  return <Link {...rest} className={className} to={viewPath(to, decks)} onClick={click}>{children}</Link>;
}

/** Ժամանակավոր նկարը HTML-ում։ `lazy`՝ միայն երբ մոտենում ես դրան։ */
export function Picture({ slide, className = "", lazy, on }: { slide: Slide; className?: string; lazy?: boolean; on?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useIsomorphicLayoutEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let live = true;
    const paint = () => { if (live) paintPicture(node, slide, node.clientWidth * Math.min(2, window.devicePixelRatio || 1)); };
    const stop = onTheme(paint);
    if (!lazy) {
      paint();
      if (!fontsReady()) void pictureFonts().then(paint);
      return () => { live = false; stop(); };
    }
    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      void pictureFonts().then(paint);
    }, { rootMargin: "60% 0px" });
    watch.observe(node);
    return () => { live = false; stop(); watch.disconnect(); };
  }, [slide, lazy]);
  return <canvas ref={canvas} className={`v3-picture ${className}`} data-on={on || undefined} aria-hidden="true" />;
}

/** Թեմայի էջի սկիզբը. վերնագիր և մեկ տող բացատրություն, առանց նկարի։ */
export function ReadHead({ slide }: { slide: Slide }) {
  return <section className="v3-read-head"><PaintedTitle slide={slide} />{slide.text ? <p className="v3-text">{slide.text}</p> : null}</section>;
}

/** Բաժնի ցանկի սկիզբը. վերնագիր, մեկ տող բացատրություն, կողքին (հեռախոսում՝ վերևում) նկարը։ `over`՝ նկարի վրայի ուրիշ նկարներ։ */
export function Hero({ slide, over }: { slide: Slide; over?: ReactNode }) {
  return <section className="v3-hero">
    <div className="v3-hero-art"><Picture slide={slide} />{over}</div>
    <div><PaintedTitle slide={slide} />{slide.text ? <p className="v3-text">{slide.text}</p> : null}</div>
  </section>;
}

type FrontProps = {
  view: View; decks: Decks; go: Go; search: () => void; pick?: (index: number) => void;
  names?: { open: boolean; set: (open: boolean) => void }; fade?: "in" | "out" | "gone"; inner?: ReactNode;
};
const ignore = () => {};

/** 3D-ի վրայի HTML-ը. սլայդերի տեքստերը, կոճակները, որոնումը, կետերը, իսկ անցման պահին՝ նաև մյուս էջերի սկիզբը։ */
export function Front({ view, decks, go, search, pick, names, fade, inner }: FrontProps) {
  const head = <Head view={view} decks={decks} go={go} search={search} />;
  if (view.kind !== "deck") return <div className="v3-layer v3-front" data-kind={view.kind} data-fade={fade} inert>
    {view.kind === "read" ? (fade === "in" ? null : <ReadHead slide={slideOf(view, decks)} />) : <div data-scrolled={isPlain(view) || view.kind === "list" ? viewPath(view, decks) : undefined}>{inner}</div>}
    {head}
  </div>;
  const deck = decks[view.deck];
  return <div className="v3-layer v3-front" data-kind="deck" data-fade={fade} inert={!pick}>
    {head}
    <div className="v3-copy">
      {/* Բոլոր տեքստերը մեկ տեղում են. որն է երևում և որքան, ամեն կադր որոշում է director-ը (page-parts.ts) */}
      <div className="v3-slides" aria-live="polite">
        {deck.map((slide, at) => {
          const Title = at === view.index ? "h1" : "p"; // էջում մեկ h1՝ երևացող սլայդինը
          return <div key={slide.id} className="v3-slide" data-slide={at} data-now={at === view.index || undefined} aria-hidden={at === view.index ? undefined : true}>
            <Title className="v3-title">{slide.title}</Title>
            <p className="v3-text">{slide.text}</p>
          </div>;
        })}
      </div>
      <p className="v3-open">
        <GoLink className="v3-go" to={childView(view, decks)} decks={decks} go={go} aria-label={`Բացել՝ ${slideOf(view, decks).title}`}><span>Բացել բաժինը</span><ArrowRight aria-hidden="true" /></GoLink>
        <GoLink className="pill-link v3-when" to={{ kind: "when", deck: "", index: 0 }} decks={decks} go={go}>Ի՞նչ անել, երբ…</GoLink>
      </p>
      <FindField />
    </div>
    <FindButton onClick={search} />
    <Dots deck={deck} index={view.index} pick={pick} open={names?.open ?? false} onOpen={names?.set ?? ignore} />
  </div>;
}

// Ինչ է անում այս ֆայլը. v3-ի էկրանների ընդհանուր մասերը (հղում, նկար, ընթերցման էջի սկիզբ, սլայդերի տեքստ)։
