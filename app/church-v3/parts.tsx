import { ArrowRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { onTheme, readPalette } from "./color";
import { Dots } from "./dots";
import { FindButton } from "./find";
import type { Find } from "./use-find";
import { pictureVars, Veil } from "./veil";
import { Head } from "./head";
import { hasFace, measureLayout } from "./layout";
import { childView, isPlain, viewPath } from "./path";
import { hasPicture, onPicture } from "./pictures";
import { paintHero, paintPicture } from "./placeholder";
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

/** Բաժնի նկարը HTML-ում. `hero`՝ ցանկի էջի վերևինը (եզրից եզր, մարող)։ */
export function Picture({ slide, hero = false }: { slide: Slide; hero?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useIsomorphicLayoutEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let first = true;
    const paint = () => {
      const stage = document.querySelector<HTMLElement>(".v3-stage");
      if (hero && stage) paintHero(node, slide, measureLayout(stage).hero.fade);
      else paintPicture(node, slide, node.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      // Նկարը կա. մշուշը (veil.tsx) հանել. եթե հենց սկզբից կար, առանց անիմացիայի
      if (hasPicture(slide.slug, readPalette().night)) node.dataset.ready ??= first ? "now" : "soft";
      first = false;
    };
    const stops = [onTheme(paint), onPicture((slug) => { if (slug === slide.slug) paint(); })];
    paint();
    let before = `${node.clientWidth}×${node.clientHeight}`;
    const observer = new ResizeObserver(() => { const now = `${node.clientWidth}×${node.clientHeight}`; if (now !== before) { before = now; paint(); } });
    if (hero) observer.observe(node);
    return () => { observer.disconnect(); for (const stop of stops) stop(); };
  }, [slide, hero]);
  return <canvas ref={canvas} className={hero ? "v3-hero-picture" : "v3-picture"} aria-hidden="true" />;
}

/** Թեմայի էջի սկիզբը. վերնագիր և մեկ տող բացատրություն, հեռախոսում վերևում՝ բաժնի նկարը (read.css)։ */
export function ReadHead({ slide, section }: { slide: Slide; /** Բաժնի բանալին (sacraments, rites…)։ */ section: string }) {
  const face = hasFace(slide.to);
  return <section className="v3-read-head" data-face={face || undefined}>{face ? <div className="v3-read-art" style={pictureVars(section)} aria-hidden="true"><i /></div> : null}<PaintedTitle slide={slide} />{slide.text && !slide.said ? <p className="v3-text">{slide.text}</p> : null}</section>;
}

/** Բաժնի ցանկի սկիզբը. վերևում նկարը՝ եզրից եզր, վրան վերնագիրը և մեկ տող բացատրությունը։ */
export function Hero({ slide }: { slide: Slide }) {
  return <section className="v3-hero">
    <div className="v3-hero-art"><Picture slide={slide} hero /><Veil slug={slide.slug} hero /></div>
    <div><PaintedTitle slide={slide} />{slide.text ? <p className="v3-text">{slide.text}</p> : null}</div>
  </section>;
}

type FrontProps = {
  view: View; decks: Decks; go: Go; find: Find; pick?: (index: number) => void;
  names?: { open: boolean; set: (open: boolean) => void }; fade?: "in" | "out" | "gone"; inner?: ReactNode;
};
const ignore = () => {};

/** 3D-ի վրայի HTML-ը. սլայդերի տեքստերը, կոճակները, որոնումը, կետերը, իսկ անցման պահին՝ նաև մյուս էջերի սկիզբը։ */
export function Front({ view, decks, go, find, pick, names, fade, inner }: FrontProps) {
  const head = <Head view={view} decks={decks} find={find} />;
  if (view.kind !== "deck") return <div className="v3-layer v3-front" data-kind={view.kind} data-fade={fade} inert>
    {view.kind === "read" ? (fade === "in" ? null : <ReadHead slide={slideOf(view, decks)} section={view.deck} />) : <div data-scrolled={isPlain(view) || view.kind === "list" ? viewPath(view, decks) : undefined}>{inner}</div>}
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
    </div>
    <FindButton onClick={() => find.show("sheet")} />
    <Dots deck={deck} index={view.index} pick={pick} open={names?.open ?? false} onOpen={names?.set ?? ignore} />
  </div>;
}

// Ինչ է անում այս ֆայլը. v3-ի էկրանների ընդհանուր մասերը (հղում, նկար, ընթերցման էջի սկիզբ, սլայդերի տեքստ)։
