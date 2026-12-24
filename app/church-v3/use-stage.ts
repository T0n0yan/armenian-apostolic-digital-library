import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Director } from "./director";
import { measureLayout } from "./layout";
import { placeCss } from "./page-parts";
import { isPlain, sectionIndex, viewPath } from "./path";
import { slideOf } from "./parts";
import { onTheme, readPalette } from "./color";
import { loadPicture, loadPreviews } from "./pictures";
import { pictureFonts } from "./placeholder";
import { fetchTopic } from "./topic";
import type { Leaving } from "./transition";
import type { Decks, View } from "./types";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
export type Screen = { view: View; from: View | null; turn: number; leave: Leaving; at: number };

/** Շարժիչը (director.ts) React-ի ներսում. ստեղծել, չափերը հետևել, անցումները սկսել, ոլորման տեղը հիշել։ */
export function useStage({ decks, screen, settled, host, canvas }: { decks: Decks; screen: Screen; settled: (turn: number) => void; host: RefObject<HTMLDivElement | null>; canvas: RefObject<HTMLCanvasElement | null> }) {
  /** wait՝ մինչև շարժիչը պատրաստ լինի, plain՝ սարքը WebGL չունի։ */
  const [mode, setMode] = useState<"wait" | "gl" | "plain">("wait");
  const director = useRef<Director | null>(null);
  const instant = useRef(false);
  /** Ցանկի և «Ի՞նչ անել»-ի ոլորման տեղը, որ վերադառնալիս էջը նույն տեղում լինի։ */
  const scrolls = useRef<Record<string, number>>({});
  const { view, from, turn, leave } = screen;
  const page = view.kind !== "deck" && !from;
  const path = viewPath(view, decks);
  const latest = useRef({ view, settled });
  useIsomorphicLayoutEffect(() => { latest.current = { view, settled }; });
  // Տեքստի տեղը հաշվել անմիջապես, տառատեսակին ու 3D-ին չսպասելով. առաջ տեքստը նախ վերևում էր երևում, հետո ցատկում էր ներքև
  useIsomorphicLayoutEffect(() => { if (host.current?.clientWidth) placeCss(host.current.parentElement ?? host.current, measureLayout(host.current)); }, [host]);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new ResizeObserver(() => director.current?.resize());
    const onMotion = () => { if (director.current) director.current.still = motion.matches; };
    // Հեռախոսի «հետ» շարժումը (swipe) ինքն արդեն անիմացիա ունի. երկրորդը չավելացնել
    const onPop = (event: PopStateEvent) => { instant.current = Boolean((event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition); };
    let live = true;
    // Առաջին նկարը սպասում ենք, մինչ այդ երևում է դրա մշուշոտ պատկերը՝ veil.tsx (դանդաղ ինտերնետում՝ ոչ ավելի, քան 1,5 վրկ)
    const start = latest.current.view;
    const first = start.kind === "deck" ? loadPicture(decks[""][start.index].slug, readPalette().night) : null;
    // Վերնագրերը շարժիչն է նկարում, դրա համար տառատեսակը պետք է պատրաստ լինի. մինչ այդ երևում է սովորական HTML-ը
    void Promise.race([Promise.all([pictureFonts(), loadPreviews(), first]), new Promise((done) => setTimeout(done, 1500))]).then(() => {
      if (!live || !host.current || !canvas.current) return;
      director.current = new Director(host.current, canvas.current, decks, latest.current.view, motion.matches, (on) => setMode(on ? "gl" : "plain"));
      observer.observe(host.current);
    });
    const stop = onTheme(() => director.current?.recolor());
    motion.addEventListener?.("change", onMotion);
    window.addEventListener("popstate", onPop, true);
    return () => {
      live = false;
      window.removeEventListener("popstate", onPop, true);
      motion.removeEventListener?.("change", onMotion);
      observer.disconnect();
      stop();
      director.current?.destroy();
      director.current = null;
    };
  }, [decks, host, canvas]);

  useIsomorphicLayoutEffect(() => { director.current?.sync(); }, [turn, from, mode]);

  useIsomorphicLayoutEffect(() => {
    const stage = director.current;
    if (!from) return;
    if (!stage) { latest.current.settled(turn); return; }
    stage.frozen = false;
    stage.resize();
    if (view.kind === "read") void fetchTopic(slideOf(view, decks).to).catch(() => null);
    if (view.kind === "asks") void fetchTopic("/church/questions").catch(() => null);
    const list = [from, view].find((item) => item.kind === "list");
    stage.scroll = list ? (scrolls.current[viewPath(list, decks)] ?? 0) : 0;
    for (const node of host.current?.querySelectorAll<HTMLElement>("[data-scrolled]") ?? []) node.style.transform = `translateY(${-(scrolls.current[node.dataset.scrolled!] ?? 0)}px)`;
    const still = stage.still;
    stage.still = still || instant.current;
    instant.current = false;
    let live = true;
    void stage.transition(from, view, leave).then((done) => { if (live && done) latest.current.settled(turn); });
    stage.still = still;
    return () => { live = false; };
  }, [turn]);

  useIsomorphicLayoutEffect(() => {
    if (!page) return;
    const keep = view.kind !== "read";
    window.scrollTo(0, keep ? (scrolls.current[path] ?? 0) : 0);
    if (director.current) director.current.frozen = true;
    if (!keep) return;
    const onScroll = () => { scrolls.current[path] = window.scrollY; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [page, turn]);

  useEffect(() => {
    const stage = director.current;
    if (from || !stage || view.kind === "read" || isPlain(view)) return;
    // Ցանկում՝ նախ բոլոր թեմաները (մեկը հիմա կբացվի), հետո գլխավորի սլայդերը («հետ»-ի համար)
    const home: View = { kind: "deck", deck: "", index: sectionIndex(view, decks) };
    stage.prepare(view.kind === "list"
      ? [...decks[view.deck].flatMap((_, index) => stage.needs({ kind: "read", deck: view.deck, index })), ...stage.needs(home)]
      : [...stage.needs(view), ...stage.needs(view, 6)]);
  }, [decks, view, from, mode]);

  // Telegram-ում մատը վեր-վար քաշելը փակում է Mini App-ը. սլայդերի էկրանում դա անջատում ենք, որ սլայդերը շարժվեն
  const deckOpen = view.kind === "deck";
  useEffect(() => {
    const app = (window as Window & { Telegram?: { WebApp?: { isVersionAtLeast?: (version: string) => boolean; disableVerticalSwipes?: () => void; enableVerticalSwipes?: () => void } } }).Telegram?.WebApp;
    if (!deckOpen || !app?.isVersionAtLeast?.("7.7")) return;
    app.disableVerticalSwipes?.();
    return () => app.enableVerticalSwipes?.();
  }, [deckOpen, mode]);

  return { mode, director };
}

// Ինչ է անում այս ֆայլը. կապում է 3D շարժիչը React-ի հետ. experience.tsx-ը որոշում է՝ որ էկրանն է, սա՝ ինչպես հասնել։
