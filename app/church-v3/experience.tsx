import { useCallback, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { usePreloadChurchIndex } from "../components/church/search-hooks";
import { SiteNav } from "../components/site-nav";
import { AsksContent } from "./asks";
import { useTitleFocus } from "./focus";
import { FloatingHead, Head } from "./head";
import { FindSheet } from "./find-sheet";
import { useDeckInput } from "./input";
import { ListContent } from "./list";
import { Front, Picture, slideOf } from "./parts";
import { arrivalIndex, childView, isPlain, sameScreen, sectionIndex, viewPath } from "./path";
import { Reading } from "./reading";
import { FirstTopic, Shared, type First } from "./topic";
import type { Decks, Extras, Moment, View } from "./types";
import { useFind } from "./use-find";
import { useStage, type Screen } from "./use-stage";
import { Veil } from "./veil";
import { WhenContent } from "./when";
import "./v3.css";

export function Experience({ decks, moments, extras, topic, route }: { decks: Decks; moments: Moment[]; extras: Extras; topic: First; route: View }) {
  const [screen, setScreen] = useState<Screen>({ view: route, from: null, turn: 0, leave: { scrolled: false }, at: 0 });
  const [saved, setSaved] = useState<Record<string, number>>({});
  /** Կետերից բացվող բաժինների անունները (dots.tsx)։ */
  const [names, setNames] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();
  const find = useFind();
  usePreloadChurchIndex();
  const { show } = find;
  const openSearch = useCallback((query: string) => show("head", query), [show]);
  const shared = useMemo(() => ({ extras, openSearch }), [extras, openSearch]);

  // Հասցեն փոխվեց (սեղմում, «հետ», «առաջ»)՝ սկսել անցումը նույն կադրում
  if (!sameScreen(route, screen.view)) {
    const view = { ...route, index: arrivalIndex(screen.view, route, saved, decks) };
    setScreen({ view, from: screen.view, turn: screen.turn + 1, leave: { scrolled: screen.view.kind === "read" && window.scrollY >= 8 }, at: window.scrollY });
    if (!isPlain(view)) setSaved({ ...saved, [view.deck]: view.index }); // «Ի՞նչ անել»-ից հետ գալիս սլայդը նույնն է մնում
    setNames(false);
  }

  const { view, from, leave } = screen;
  const settled = useCallback((turn: number) => setScreen((now) => (now.turn === turn ? { ...now, from: null } : now)), []);
  const { mode, director } = useStage({ decks, screen, settled, host, canvas });
  /** Հանգիստ էջ (ցանկ, թեմա, «Ի՞նչ անել»)՝ սովորական HTML, 3D-ն կանգնած է։ */
  const page = view.kind !== "deck" && !from;

  useTitleFocus(!from && view.kind !== "read", screen.turn); // թեմայի էջը՝ reading.tsx

  const go = useCallback((to: View) => { void navigate(viewPath(to, decks)); }, [decks, navigate]);
  const openNames = useCallback((on: boolean) => {
    if (!director.current) return;
    director.current.names(on);
    setNames(on);
  }, [director]);
  /** Սլայդը շարժեցին. պատուհանը փակել։ */
  const closeNames = () => { if (names) openNames(false); };

  const pick = useCallback((index: number) => {
    if (view.kind !== "deck") return;
    const at = Math.min(decks[""].length - 1, Math.max(0, index));
    director.current?.goTo(at);
    setScreen((now) => (now.view.kind === "deck" && now.view.index !== at ? { ...now, view: { ...now.view, index: at } } : now));
    setSaved((now) => ({ ...now, "": at }));
  }, [decks, view, director]);
  const here = () => director.current?.at ?? view.index;

  useDeckInput(host, view.kind === "deck" && !from, () => ({ axis: "both", mouse: director.current?.layout.upright ?? false }), {
    step: (by) => { closeNames(); pick(here() + by); },
    land: (by) => pick(here() + by),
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

  // Անցման պահին երկու էկրանն էլ կան. հինը մարում է, նորը հայտնվում, նկարը թռչում է դրանց միջև (transition.ts)
  const swift = isPlain(view) || (from !== null && isPlain(from));
  const layers: { id: string; view: View; fade?: "in" | "out" | "gone" }[] = from
    ? [{ id: "out", view: from, fade: leave.scrolled ? "gone" : "out" }, { id: "in", view, fade: "in" }]
    : page ? [] : [{ id: "all", view }];
  // Ոլորված թեման մարում է հենց իր տեղում, մինչ նկարը հայտնվում է (նաև հեռախոսի «հետ» շարժումով)
  const reading = from && leave.scrolled ? from : page && view.kind === "read" ? view : null;

  const inside = (at: View, live = false) => at.kind === "list" ? <ListContent key={at.deck} view={at} decks={decks} go={go} live={live} />
    : at.kind === "when" ? <WhenContent view={sameScreen(at, route) ? route : at} moments={moments} decks={decks} go={go} />
      : at.kind === "asks" ? <AsksContent openSearch={openSearch} /> : null;
  const head = { view, decks, go, find };
  const name = view.kind === "when" ? "Ի՞նչ անել, երբ…" : view.kind === "asks" ? "Հաճախ տրվող հարցեր" : decks[""][sectionIndex(view, decks)].title;

  return <FirstTopic value={topic}><Shared value={shared}><main className="v3">
    <div className="v3-stage" ref={host} data-off={page || undefined} data-swift={swift || undefined} data-mode={mode}>
      {mode === "plain" && view.kind === "deck" ? <div className="v3-plain"><Picture key={view.index} slide={slideOf(view, decks)} /></div> : null}
      <canvas ref={canvas} className="v3-canvas" aria-hidden="true" />
      {view.kind === "deck" ? <Veil slug={slideOf(view, decks).slug} gone={mode !== "wait"} /> : null}
      {layers.map((layer) => <Front key={layer.id} view={layer.view} decks={decks} go={go} find={find} pick={layer.id === "all" ? pick : undefined} names={layer.id === "all" ? { open: names, set: openNames } : undefined} fade={layer.fade} inner={inside(layer.view)} />)}
    </div>
    <FindSheet find={find} />
    <SiteNav />
    {page && view.kind !== "read" ? <div className="v3-page v3-flat">
      <Head {...head} />
      <FloatingHead {...head} title={name} />
      {inside(view, true)}
    </div> : null}
    {reading ? <Reading key={`${reading.deck}/${reading.index}`} view={reading} decks={decks} go={go} find={find} leaving={from ? screen.at : null} late={screen.turn > 0} /> : null}
  </main></Shared></FirstTopic>;
}

// Ինչ է անում այս ֆայլը. նոր դիզայնի սիրտը. հասցեն դարձնում է էկրան, միացնում է 3D-ն (use-stage.ts), մուտքագրումը և անցումները։
