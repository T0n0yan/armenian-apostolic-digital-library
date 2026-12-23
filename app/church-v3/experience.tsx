import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Director } from "./director";
import { useDeckInput } from "./input";
import { Back, Front, Head, Picture, slideOf, Teaser } from "./parts";
import { arrivalIndex, childView, isPlain, nextRead, sameScreen, sectionIndex, viewPath } from "./path";
import { pictureFonts } from "./placeholder";
import { useChurchSearchSheet } from "../components/church-search";
import { SiteNav } from "../components/site-nav";
import { Reading } from "./reading";
import { ListContent } from "./list";
import { AsksContent } from "./asks";
import { fetchTopic, FirstTopic, Shared, type First } from "./topic";
import { WhenContent } from "./when";
import type { Decks, Extras, Moment, View } from "./types";
import { usePreloadChurchIndex } from "../components/church/search-hooks";
import "./v3.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** Ինչպես ենք դուրս գալիս թեմայից. next՝ էջի վերջից հաջորդ թեման, scrolled՝ ոլորված տեքստից (էջը մարում է իր տեղում)։ */
export type Leave = "next" | "scrolled" | "plain";
type Screen = { view: View; from: View | null; turn: number; leave: Leave; at: number };

function leaveKind(from: View, to: View, decks: Decks): Leave {
  if (from.kind !== "read" || window.scrollY < 8) return "plain";
  const end = document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 40;
  return end && to.kind === "read" && sameScreen(to, nextRead(from, decks)) ? "next" : "scrolled";
}

export function Experience({ decks, moments, extras, topic, route }: { decks: Decks; moments: Moment[]; extras: Extras; topic: First; route: View }) {
  const [screen, setScreen] = useState<Screen>({ view: route, from: null, turn: 0, leave: "plain", at: 0 });
  const [saved, setSaved] = useState<Record<string, number>>({});
  /** wait՝ մինչև շարժիչը պատրաստ լինի, plain՝ սարքը WebGL չունի։ */
  const [mode, setMode] = useState<"wait" | "gl" | "plain">("wait");
  /** Հեռախոսում կետերից բացվող բաժինների անունները (dots.tsx)։ */
  const [names, setNames] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const director = useRef<Director | null>(null);
  const instant = useRef(false);
  /** Ցանկի և «Ի՞նչ անել»-ի ոլորման տեղը, որ վերադառնալիս էջը նույն տեղում լինի։ */
  const scrolls = useRef<Record<string, number>>({});
  const navigate = useNavigate();
  const search = useChurchSearchSheet();
  usePreloadChurchIndex();
  const shared = useMemo(() => ({ extras, openSearch: search.openWith }), [extras, search.openWith]);

  // Հասցեն փոխվեց (սեղմում, «հետ», «առաջ»)՝ սկսել անցումը նույն կադրում
  if (!sameScreen(route, screen.view)) {
    const view = { ...route, index: arrivalIndex(screen.view, route, saved, decks) };
    setScreen({ view, from: screen.view, turn: screen.turn + 1, leave: leaveKind(screen.view, route, decks), at: window.scrollY });
    setSaved({ ...saved, [view.deck]: view.index });
    setNames(false);
  }

  const { view, from, leave } = screen;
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

  useIsomorphicLayoutEffect(() => { director.current?.sync(); }, [screen.turn, from, mode]);

  useIsomorphicLayoutEffect(() => {
    const stage = director.current;
    if (!screen.from) return;
    if (!stage) { setScreen((now) => ({ ...now, from: null })); return; }
    stage.frozen = false;
    stage.resize();
    if (screen.view.kind === "read") void fetchTopic(slideOf(screen.view, decks).to).catch(() => null);
    if (screen.view.kind === "asks") void fetchTopic("/church/questions").catch(() => null);
    const list = [screen.from, screen.view].find((item) => item.kind === "list");
    stage.scroll = list ? (scrolls.current[viewPath(list, decks)] ?? 0) : 0;
    for (const node of host.current?.querySelectorAll<HTMLElement>("[data-scrolled]") ?? []) node.style.transform = `translateY(${-(scrolls.current[node.dataset.scrolled!] ?? 0)}px)`;
    const still = stage.still;
    stage.still = still || instant.current;
    instant.current = false;
    let live = true;
    void stage.transition(screen.from, screen.view, screen.leave).then((done) => {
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
    if (from || !stage || view.kind === "read" || isPlain(view)) return;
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
    navigate(path);
  }, [decks, navigate, view]);

  // Telegram-ում մատը վեր-վար քաշելը փակում է Mini App-ը. սլայդերի էկրանում դա անջատում ենք, որ սլայդերը շարժվեն
  const deckOpen = view.kind === "deck";
  useEffect(() => {
    const app = (window as Window & { Telegram?: { WebApp?: { isVersionAtLeast?: (version: string) => boolean; disableVerticalSwipes?: () => void; enableVerticalSwipes?: () => void } } }).Telegram?.WebApp;
    if (!deckOpen || !app?.isVersionAtLeast?.("7.7")) return;
    app.disableVerticalSwipes?.();
    return () => app.enableVerticalSwipes?.();
  }, [deckOpen, mode]);

  const show = useCallback((id: string | null) => { if (director.current) director.current.shown = id; }, []);

  const openNames = useCallback((on: boolean) => {
    if (!director.current) return;
    director.current.names(on);
    setNames(on);
  }, []);
  /** Սլայդը շարժեցին. պատուհանը փակել։ */
  const closeNames = () => { if (names) openNames(false); };

  const pick = useCallback((index: number) => {
    if (view.kind !== "deck") return;
    const at = Math.min(decks[view.deck].length - 1, Math.max(0, index));
    director.current?.goTo(at);
    settle(at);
  }, [decks, view]);
  const settle = (at: number) => {
    setScreen((now) => (now.view.kind === "deck" && now.view.index !== at ? { ...now, view: { ...now.view, index: at } } : now));
    setSaved((now) => ({ ...now, "": at }));
  };

  useDeckInput(host, view.kind === "deck" && !from, () => {
    const upright = director.current?.layout.upright ?? false;
    return { axis: "both", mouse: upright };
  }, {
    step: (by) => { closeNames(); pick((director.current?.at ?? view.index) + by); },
    land: (by) => pick((director.current?.at ?? view.index) + by),
    pull: (units) => { closeNames(); director.current?.scrollBy(units); },
    drag: (pixels) => { closeNames(); director.current?.drag(pixels); },
    release: (speed) => { if (director.current) pick(director.current.release(speed)); },
    tap: (x, y) => {
      const at = director.current?.hit(x, y) ?? null;
      if (at === view.index) go(childView(view, decks)); else if (at !== null) pick(at);
    },
    hover: (x, y, on) => {
      director.current?.point(x, y, on);
      if (host.current) host.current.style.cursor = on && director.current?.hit(x, y) != null ? "pointer" : "";
    },
  });

  // Անցման պահին երկու էկրանն էլ կան. հինը մարում է, նորը հայտնվում, նկարը թռչում է դրանց միջև (director.ts, transition)
  const forward = leave === "next";
  const swift = isPlain(view) || (from !== null && isPlain(from));
  const layers: { id: string; view: View; fade?: "in" | "out" | "gone" }[] = from
    ? [...(forward ? [] : [{ id: "out", view: from, fade: leave === "scrolled" ? "gone" as const : "out" as const }]), { id: "in", view, fade: "in" }]
    : page ? [] : [{ id: "all", view }];

  // Ոլորված թեման մարում է հենց իր տեղում, մինչ նկարը հայտնվում է (նաև հեռախոսի «հետ» շարժումով)
  const reading = from && leave === "scrolled" ? from : page && view.kind === "read" ? view : null;

  const inside = (at: View, live = false) => at.kind === "list" ? <ListContent key={at.deck} view={at} decks={decks} go={go} live={live} onShow={live ? show : undefined} />
    : at.kind === "when" ? <WhenContent view={sameScreen(at, route) ? route : at} moments={moments} decks={decks} go={go} />
      : at.kind === "asks" ? <AsksContent openSearch={search.openWith} /> : null;

  return <FirstTopic value={topic}><Shared value={shared}><main className="v3">
    <div className="v3-stage" ref={host} data-off={page || undefined} data-swift={swift || undefined} data-mode={mode}>
      {mode === "gl" ? null : layers.map((layer) => <Back key={layer.id} view={layer.view} fade={layer.fade} decks={decks} go={go} />)}
      {mode === "plain" && (view.kind === "deck" || (from && view.kind === "read")) ? <div className="v3-plain" data-kind={view.kind}><Picture key={slideOf(view, decks).id} slide={slideOf(view, decks)} className="v3-figure" /></div> : null}
      <canvas ref={canvas} className="v3-canvas" aria-hidden="true" />
      {from && forward ? <Teaser view={from} decks={decks} go={go} picture={false} fade="out" /> : null}
      {layers.map((layer) => <Front key={layer.id} view={layer.view} decks={decks} go={go} search={search.open} pick={layer.id === "all" ? pick : undefined} names={layer.id === "all" ? { open: names, set: openNames } : undefined} fade={layer.fade} inner={inside(layer.view)} plain={mode !== "gl"} />)}
    </div>
    {search.sheet}
    <SiteNav />
    {page && view.kind !== "read" ? <div className="v3-page v3-flat">
      <Head view={view} decks={decks} go={go} search={search.open} />
      {inside(view, true)}
    </div> : null}
    {reading ? <Reading key={`${reading.deck}/${reading.index}`} view={reading} decks={decks} go={go} search={search.open} leaving={from ? screen.at : null} late={screen.turn > 0} /> : null}
  </main></Shared></FirstTopic>;
}

// Ինչ է անում այս ֆայլը. նոր դիզայնի սիրտը. հասցեն դարձնում է էկրան, միացնում է 3D-ն, մուտքագրումը և անցումները։
