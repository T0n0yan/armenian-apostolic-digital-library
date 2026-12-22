import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Director } from "./director";
import { useDeckInput } from "./input";
import { Back, Front, Picture, slideOf, Teaser } from "./parts";
import { arrivalIndex, childView, depth, nextRead, sameScreen, viewPath } from "./path";
import { paintPicture, pictureFonts } from "./placeholder";
import { Reading } from "./reading";
import type { Decks, View } from "./types";
import "./v3.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
type Screen = { view: View; from: View | null; turn: number };

export function Experience({ decks, route }: { decks: Decks; route: View }) {
  const [screen, setScreen] = useState<Screen>({ view: route, from: null, turn: 0 });
  const [saved, setSaved] = useState<Record<string, number>>({});
  const [gl, setGl] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const director = useRef<Director | null>(null);
  const instant = useRef(false);
  const navigate = useNavigate();

  // Հասցեն փոխվեց (սեղմում, «հետ», «առաջ»)՝ սկսել անցումը նույն կադրում
  if (!sameScreen(route, screen.view)) {
    const view = { ...route, index: arrivalIndex(screen.view, route, saved, decks) };
    setScreen({ view, from: screen.view, turn: screen.turn + 1 });
    setSaved({ ...saved, [view.deck]: view.index });
    setLeaving(false);
  }

  const { view, from } = screen;
  const reading = view.kind === "read" && !from;

  useIsomorphicLayoutEffect(() => {
    if (!host.current || !canvas.current) return;
    const picture = (id: string, pixels: number) => {
      const slide = Object.values(decks).flat().find((item) => item.id === id);
      return slide ? paintPicture(document.createElement("canvas"), slide, pixels) : null;
    };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const made = new Director(host.current, canvas.current, decks, picture, view, motion.matches, setGl);
    director.current = made;
    const onMotion = () => { made.still = motion.matches; };
    motion.addEventListener?.("change", onMotion);
    const observer = new ResizeObserver(() => made.resize());
    observer.observe(host.current);
    void pictureFonts().then(() => { if (director.current === made) made.repaint(); });
    // Հեռախոսի «հետ» շարժումը (swipe) ինքն արդեն անիմացիա ունի. երկրորդը չավելացնել
    const onPop = (event: PopStateEvent) => { instant.current = Boolean((event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition); };
    window.addEventListener("popstate", onPop, true);
    return () => {
      window.removeEventListener("popstate", onPop, true);
      motion.removeEventListener?.("change", onMotion);
      observer.disconnect();
      made.destroy();
      director.current = null;
    };
    // Շարժիչը մեկն է ամբողջ v3-ի համար. էկրանների փոփոխությունը գնում է ներքևի effect-ով
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decks]);

  useIsomorphicLayoutEffect(() => {
    const stage = director.current;
    if (!stage || !screen.from) return;
    stage.frozen = false;
    stage.resize();
    alignTitles(host.current);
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
    const near = (deck: Decks[string], at: number) => [at, at + 1, at + 2, at - 1, at - 2, at + 3].flatMap((index) => deck[index]?.id ?? []);
    const inside = view.deck ? near(decks[""], decks[""].findIndex((slide) => slide.slug === view.deck)) : near(decks[decks[""][view.index].slug], 0);
    director.current?.prepare([...near(decks[view.deck], view.index), ...inside]);
  }, [decks, view, from]);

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
    release: (slides, speed) => pick(view.index - (Math.abs(speed) > 0.0009 ? Math.sign(speed) : Math.round(slides))),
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
    <div className="v3-stage" ref={host} data-off={reading || undefined}>
      {layers.map((layer) => sideways ? <Back key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} axis={axis} />
        : layer.clip === "rest" ? <Teaser key={layer.id} view={layer.view} decks={decks} go={go} picture={false} />
          : <Back key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} axis={axis} />)}
      {!gl && !reading ? <div className="v3-plain" data-kind={view.kind}><Picture key={slideOf(view, decks).id} slide={slideOf(view, decks)} className="v3-figure" /></div> : null}
      <canvas ref={canvas} className="v3-canvas" aria-hidden="true" />
      {layers.map((layer) => !sideways && layer.clip === "rest" ? null : <Front key={layer.id} view={layer.view} clip={layer.clip} decks={decks} go={go} axis={axis} pick={layer.clip === "all" ? pick : undefined} />)}
    </div>
    {reading ? <Reading key={`${view.deck}/${view.index}`} view={view} decks={decks} go={go} leaving={leaving} /> : null}
  </main>;
}

/** Սլայդի և էջի վերնագրերը տարբեր բարձրության են. չափել տարբերությունը, որ մեկը սահի մյուսի տեղը։ */
function alignTitles(host: HTMLElement | null) {
  const hero = host?.querySelector(".v3-hero-title .v3-title");
  const deck = host?.querySelector(".v3-copy .v3-in .v3-title, .v3-copy .v3-still .v3-title");
  if (!host) return;
  host.style.setProperty("--pose", "0.5");
  host.style.setProperty("--dy", "0px");
  if (hero && deck) host.style.setProperty("--dy", `${hero.getBoundingClientRect().top - deck.getBoundingClientRect().top}px`);
}

// Ինչ է անում այս ֆայլը. v3-ի սիրտը. հասցեն դարձնում է էկրան, միացնում է 3D-ն, մուտքագրումը և անցումները։
