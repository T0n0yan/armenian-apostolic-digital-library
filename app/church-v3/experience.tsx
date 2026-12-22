import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Director } from "./director";
import { useDeckInput } from "./input";
import { Back, Edge, Front, Head, Picture, slideOf, Teaser } from "./parts";
import { arrivalIndex, childView, depth, nextRead, sameScreen, sectionIndex, viewPath } from "./path";
import { pictureFonts } from "./placeholder";
import { useChurchSearchSheet } from "../components/church-search";
import { SiteNav } from "../components/site-nav";
import { Reading } from "./reading";
import { ListContent } from "./list";
import { fetchTopic } from "./topic";
import { WhenContent } from "./when";
import type { Decks, Moment, Topic, View } from "./types";
import "./v3.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
type Screen = { view: View; from: View | null; turn: number };

export function Experience({ decks, moments, topic, route }: { decks: Decks; moments: Moment[]; topic: { path: string; value: Topic | null } | null; route: View }) {
  const [screen, setScreen] = useState<Screen>({ view: route, from: null, turn: 0 });
  const [saved, setSaved] = useState<Record<string, number>>({});
  /** wait՝ մինչև շարժիչը պատրաստ լինի, plain՝ սարքը WebGL չունի։ */
  const [mode, setMode] = useState<"wait" | "gl" | "plain">("wait");
  const [leaving, setLeaving] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const director = useRef<Director | null>(null);
  const instant = useRef(false);
  /** Ցանկի և «Ի՞նչ անել»-ի ոլորման տեղը, որ վերադառնալիս էջը նույն տեղում լինի։ */
  const scrolls = useRef<Record<string, number>>({});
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
  /** Հանգիստ էջ (ցանկ, թեմա, «Ի՞նչ անել»)՝ սովորական HTML, 3D-ն կանգնած է։ */
  const page = view.kind !== "deck" && !from;
  const path = viewPath(view, decks);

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
    if (screen.view.kind === "read") void fetchTopic(slideOf(screen.view, decks)).catch(() => null);
    const list = [screen.from, screen.view].find((item) => item.kind === "list");
    stage.scroll = list ? (scrolls.current[viewPath(list, decks)] ?? 0) : 0;
    for (const node of host.current?.querySelectorAll<HTMLElement>("[data-scrolled]") ?? []) node.style.transform = `translateY(${-(scrolls.current[node.dataset.scrolled!] ?? 0)}px)`;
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
    if (!page) return;
    const keep = view.kind !== "read";
    window.scrollTo(0, keep ? (scrolls.current[path] ?? 0) : 0);
    if (director.current) director.current.frozen = true;
    if (!keep) return;
    const onScroll = () => { scrolls.current[path] = window.scrollY; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [page, screen.turn]);

  useEffect(() => {
    const stage = director.current;
    if (from || !stage || view.kind === "read" || view.kind === "when") return;
    // Ցանկում՝ նախ բոլոր թեմաները (մեկը հիմա կբացվի), հետո գլխավորի սլայդերը («հետ»-ի համար)
    const home: View = { kind: "deck", deck: "", index: sectionIndex(view, decks) };
    stage.prepare(view.kind === "list"
      ? [...decks[view.deck].flatMap((_, index) => stage.needs({ kind: "read", deck: view.deck, index })), ...stage.needs(home)]
      : [...stage.needs(view), ...stage.needs(view, 6)]);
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

  const show = useCallback((id: string | null) => { if (director.current) director.current.shown = id; }, []);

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
  const glide = from && ((from.kind === "deck" && view.kind === "list" && sectionIndex(view, decks) === from.index) || (from.kind === "list" && view.kind === "deck" && sectionIndex(from, decks) === view.index));
  const top = from && (!sideways || depth(view) > depth(from) ? view : from);
  const under = from && (top === view ? from : view);
  const axis = sideways ? "x" : "y";
  const layers: { id: string; view: View; clip: "all" | "covered" | "rest"; fade?: "in" | "out" }[] = glide
    ? [{ id: "out", view: from, clip: "all", fade: "out" }, { id: "in", view, clip: "all", fade: "in" }]
    : from
    ? [{ id: "under", view: under!, clip: "rest" }, { id: "top", view: top!, clip: "covered" }]
    : page ? [] : [{ id: "all", view, clip: "all" }];

  const inside = (at: View, live = false) => at.kind === "list" ? <ListContent key={at.deck} view={at} decks={decks} go={go} onShow={live ? show : undefined} />
    : at.kind === "when" ? <WhenContent moments={moments} decks={decks} go={go} /> : null;

  return <main className="v3">
    <div className="v3-stage" ref={host} data-off={page || undefined} data-mode={mode}>
      {mode === "gl" ? null : layers.map((layer) => sideways ? <Back key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} axis={axis} />
        : layer.clip === "rest" ? <Teaser key={layer.id} view={layer.view} decks={decks} go={go} picture={false} />
          : <Back key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} axis={axis} />)}
      {mode === "plain" && (view.kind === "deck" || (from && view.kind === "read")) ? <div className="v3-plain" data-kind={view.kind}><Picture key={slideOf(view, decks).id} slide={slideOf(view, decks)} className="v3-figure" /></div> : null}
      <canvas ref={canvas} className="v3-canvas" aria-hidden="true" />
      {layers.map((layer) => !sideways && layer.clip === "rest" ? (mode === "gl" ? <Edge key={layer.id} clip="rest"><Teaser view={layer.view} decks={decks} go={go} picture={false} /></Edge> : null) : <Front key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} search={search.open} axis={axis} pick={layer.id === "all" ? pick : undefined} fade={layer.fade} inner={inside(layer.view)} plain={mode !== "gl"} />)}
      {from && !glide ? <div className="v3-fold" data-fold data-axis={axis} aria-hidden="true" /> : null}
    </div>
    {search.sheet}
    <SiteNav />
    {page && view.kind !== "read" ? <div className="v3-page v3-flat">
      <Head view={view} decks={decks} go={go} search={search.open} />
      {inside(view, true)}
    </div> : null}
    {page && view.kind === "read" ? <Reading key={`${view.deck}/${view.index}`} view={view} decks={decks} go={go} search={search.open} leaving={leaving} late={screen.turn > 0} first={topic?.path === slideOf(view, decks).to ? topic.value : undefined} /> : null}
  </main>;
}

// Ինչ է անում այս ֆայլը. v3-ի սիրտը. հասցեն դարձնում է էկրան, միացնում է 3D-ն, մուտքագրումը և անցումները։
