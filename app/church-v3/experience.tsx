import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Director } from "./director";
import { useDeckInput } from "./input";
import { Back, Edge, Front, Picture, slideOf, Teaser } from "./parts";
import { arrivalIndex, childView, depth, nextRead, sameScreen, viewPath } from "./path";
import { pictureFonts } from "./placeholder";
import { useChurchSearchSheet } from "../components/church-search";
import { SiteNav } from "../components/site-nav";
import { Reading } from "./reading";
import type { Decks, View } from "./types";
import "./v3.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
type Screen = { view: View; from: View | null; turn: number };

export function Experience({ decks, route }: { decks: Decks; route: View }) {
  const [screen, setScreen] = useState<Screen>({ view: route, from: null, turn: 0 });
  const [saved, setSaved] = useState<Record<string, number>>({});
  /** wait՝ մինչև շարժիչը պատրաստ լինի, plain՝ սարքը WebGL չունի։ */
  const [mode, setMode] = useState<"wait" | "gl" | "plain">("wait");
  const [leaving, setLeaving] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const director = useRef<Director | null>(null);
  const instant = useRef(false);
  const navigate = useNavigate();
  const search = useChurchSearchSheet();

  // Հասցեն փոխվեց (սեղմում, «հետ», «առաջ»)՝ սկսել անցումը նույն կադրում
  if (!sameScreen(route, screen.view)) {
    const view = { ...route, index: arrivalIndex(screen.view, route, saved, decks) };
    setScreen({ view, from: screen.view, turn: screen.turn + 1 });
    setSaved({ ...saved, [view.deck]: view.index });
    setLeaving(false);
  }

  const { view, from } = screen;
  const reading = view.kind === "read" && !from;

  const latest = useRef(view);
  useIsomorphicLayoutEffect(() => { latest.current = view; });

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new ResizeObserver(() => director.current?.resize());
    const onMotion = () => { if (director.current) director.current.still = motion.matches; };
    // Հեռախոսի «հետ» շարժումը (swipe) ինքն արդեն անիմացիա ունի. երկրորդը չավելացնել
    const onPop = (event: PopStateEvent) => { instant.current = Boolean((event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition); };
    let live = true;
    // Վերնագրերը շարժիչն է նկարում, դրա համար տառատեսակը պետք է պատրաստ լինի. մինչ այդ երևում է սովորական HTML-ը
    void Promise.race([pictureFonts(), new Promise((done) => setTimeout(done, 1500))]).then(() => {
      if (!live || !host.current || !canvas.current) return;
      director.current = new Director(host.current, canvas.current, decks, latest.current, motion.matches, (on) => setMode(on ? "gl" : "plain"));
      observer.observe(host.current);
    });
    // Բաց/մութ ռեժիմը փոխվեց՝ 3D-ի գույներն էլ փոխել
    const theme = new MutationObserver(() => director.current?.recolor());
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    motion.addEventListener?.("change", onMotion);
    window.addEventListener("popstate", onPop, true);
    return () => {
      live = false;
      window.removeEventListener("popstate", onPop, true);
      motion.removeEventListener?.("change", onMotion);
      observer.disconnect();
      theme.disconnect();
      director.current?.destroy();
      director.current = null;
    };
  }, [decks]);

  useIsomorphicLayoutEffect(() => {
    const stage = director.current;
    if (!screen.from) return;
    if (!stage) { setScreen((now) => ({ ...now, from: null })); return; }
    stage.frozen = false;
    stage.resize();
    const still = stage.still;
    stage.still = still || instant.current;
    instant.current = false;
    let live = true;
    void stage.transition(screen.from, screen.view).then((done) => {
      if (live && done) setScreen((now) => (now.turn === screen.turn ? { ...now, from: null } : now));
    });
    stage.still = still;
    return () => { live = false; };
  }, [screen.turn]);

  useIsomorphicLayoutEffect(() => {
    if (!reading) return;
    window.scrollTo(0, 0);
    if (director.current) director.current.frozen = true;
  }, [reading, screen.turn]);

  useEffect(() => {
    if (view.kind !== "deck" || from) return;
    const stage = director.current;
    if (!stage) return;
    const inside = view.deck ? stage.needs("", decks[""].findIndex((slide) => slide.slug === view.deck)) : stage.needs(decks[""][view.index].slug, 0);
    stage.prepare([...stage.needs(view.deck, view.index), ...inside, ...stage.needs(view.deck, view.index, 8)]);
  }, [decks, view, from, mode]);

  const go = useCallback((to: View) => {
    const path = viewPath(to, decks);
    const next = view.kind === "read" && to.kind === "read" && sameScreen(to, nextRead(view, decks));
    if (view.kind !== "read" || window.scrollY < 8) { navigate(path); return; }
    if (next) {
      // Անցումը սկսվում է «Հաջորդը» էկրանից, այդ պատճառով նախ ամբողջությամբ իջնել նրա վրա
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const near = end - window.scrollY < 4;
      window.scrollTo({ top: end, behavior: near ? "auto" : "smooth" });
      window.setTimeout(() => navigate(path), near ? 0 : 420);
      return;
    }
    setLeaving(true);
    window.setTimeout(() => navigate(path), 200);
  }, [decks, navigate, view]);

  const pick = useCallback((index: number) => {
    if (view.kind !== "deck") return;
    const at = Math.min(decks[view.deck].length - 1, Math.max(0, index));
    director.current?.goTo(view.deck, at);
    setScreen((now) => (now.view.kind === "deck" && now.view.index !== at ? { ...now, view: { ...now.view, index: at } } : now));
    setSaved((now) => ({ ...now, [view.deck]: at }));
  }, [decks, view]);

  useDeckInput(host, view.kind === "deck" && !from, () => {
    const layout = director.current?.layout;
    return { axis: layout?.upright ? "both" : "y", size: layout?.gap ?? 300 };
  }, {
    step: (by) => pick(view.index + by),
    drag: (slides) => director.current?.drag(view.deck, slides),
    release: (slides, speed) => pick(view.index - (Math.abs(speed) > 0.0009 ? Math.sign(speed) : Math.min(1, Math.max(-1, Math.round(slides))))),
    tap: (x, y) => {
      const at = director.current?.hit(x, y) ?? null;
      if (at === view.index) go(childView(view, decks)); else if (at !== null) pick(at);
    },
    hover: (x, y, on) => {
      director.current?.point(x, y, on);
      if (host.current) host.current.style.cursor = on && director.current?.hit(x, y) != null ? "pointer" : "";
    },
  });

  // Խորը էկրանը միշտ վերևում է. ներս գնալիս գիծը բացում է այն, հետ գալիս՝ փակում
  const sideways = !(from?.kind === "read" && view.kind === "read");
  const top = from && (!sideways || depth(view) > depth(from) ? view : from);
  const under = from && (top === view ? from : view);
  const axis = sideways ? "x" : "y";
  const layers = from
    ? [{ id: "under", view: under!, clip: "rest" as const }, { id: "top", view: top!, clip: "covered" as const }]
    : reading ? [] : [{ id: "all", view, clip: "all" as const }];

  return <main className="v3">
    <div className="v3-stage" ref={host} data-off={reading || undefined} data-mode={mode}>
      {mode === "gl" ? null : layers.map((layer) => sideways ? <Back key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} axis={axis} />
        : layer.clip === "rest" ? <Teaser key={layer.id} view={layer.view} decks={decks} go={go} picture={false} />
          : <Back key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} axis={axis} />)}
      {mode === "plain" && !reading ? <div className="v3-plain" data-kind={view.kind}><Picture key={slideOf(view, decks).id} slide={slideOf(view, decks)} className="v3-figure" /></div> : null}
      <canvas ref={canvas} className="v3-canvas" aria-hidden="true" />
      {layers.map((layer) => !sideways && layer.clip === "rest" ? (mode === "gl" ? <Edge key={layer.id} clip="rest"><Teaser view={layer.view} decks={decks} go={go} picture={false} /></Edge> : null) : <Front key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} search={search.open} axis={axis} pick={layer.clip === "all" ? pick : undefined} plain={mode !== "gl"} />)}
      {from ? <div className="v3-fold" data-fold data-axis={axis} aria-hidden="true" /> : null}
    </div>
    {search.sheet}
    <SiteNav />
    {reading ? <Reading key={`${view.deck}/${view.index}`} view={view} decks={decks} go={go} search={search.open} leaving={leaving} late={screen.turn > 0} /> : null}
  </main>;
}

// Ինչ է անում այս ֆայլը. v3-ի սիրտը. հասցեն դարձնում է էկրան, միացնում է 3D-ն, մուտքագրումը և անցումները։
