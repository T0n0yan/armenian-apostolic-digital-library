import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toggleDetails } from "../utils/smooth-details";
import { firstGroup, openAtFirst, type Group } from "./groups";
import { freeHead, holdHead, onHands } from "./hands";
import { slideIn, useSwipe } from "./use-swipe";

/** Համակարգչում աջում միշտ մեկ մաս է երևում, ընտրում են ձախի ցանկից (նույն սահմանը՝ tabs.css)։ */
const wide = () => matchMedia("(min-width: 960px)").matches;
const smooth = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const partOf = (id: string) => document.getElementById(id);
/** Հասցեում գրել բացված մասը, որ էջը թարմացնելիս կամ կիսվելիս բացվի հենց այն (պատմությանը նոր քայլ չի ավելանում)։ */
const mark = (id: string | null) => {
  const { pathname, search, hash } = window.location;
  if (hash !== (id ? `#${id}` : "")) window.history.replaceState(window.history.state, "", `${pathname}${search}${id ? `#${id}` : ""}`);
};

/** Երկար թեմայի էջի վիճակը. որ բաժինն է բաց, որ մասն է բացված, և բոլոր սեղմումները։ */
export function useTabs(groups: Group[]) {
  const root = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(() => firstGroup(groups));
  /** Ձախի ցանկում ընտրված մասը. null՝ բաժնի առաջինը։ */
  const [now, setNow] = useState<string | null>(() => openAtFirst(groups));
  /** Որտեղ էր ոլորված ամեն բաժինը, որ վերադառնալիս նույն տեղում լինի։ */
  const places = useRef<Record<number, number>>({});

  useEffect(() => { const stop = onHands(freeHead); return () => { stop(); freeHead(); }; }, []);

  /** Բացել մեկ մասը. նույն բաժնի մյուս բացը փակվում է, իսկ սեղմած տողը աչքի տակից չի փախչում։ */
  const only = useCallback((part: HTMLElement) => {
    const before = part.getBoundingClientRect().top;
    for (const other of part.closest(".v3-panel")?.querySelectorAll<HTMLDetailsElement>(".v3-part > details[open]") ?? []) if (other !== part) other.open = false;
    const drift = part.getBoundingClientRect().top - before;
    if (drift) window.scrollBy({ top: drift, behavior: "instant" });
  }, []);

  const turn = useCallback((to: number) => {
    if (to === at || !groups[to]) return;
    const top = () => (panels.current?.getBoundingClientRect().top ?? 0) + window.scrollY - (parseFloat(getComputedStyle(panels.current!).scrollMarginTop) || 0);
    places.current[at] = window.scrollY;
    const inside = window.scrollY > top();
    flushSync(() => { setAt(to); setNow(null); });
    mark(groups[to].loose && to !== firstGroup(groups) ? groups[to].sections[0].id : null);
    if (inside) { holdHead(); window.scrollTo({ top: Math.max(top(), places.current[to] ?? 0), behavior: "instant" }); }
    slideIn(panels.current, to > at ? 1 : -1);
  }, [at, groups]);

  /** Մասը բացվեց առանց մեր սեղմելու (հղումով, որոնումով). մյուս բացը փակել։ */
  const seen = useCallback((id: string) => {
    const part = partOf(id);
    if (part) only(part);
    setNow(id);
  }, [only]);

  /** Հեռախոսում՝ տողը սեղմեցին։ Բացելիս վերնագիրը գնում է էկրանի վերև, որ տեքստը սկզբից կարդան։ */
  const toggle = useCallback((id: string) => {
    const part = partOf(id);
    if (!(part instanceof HTMLDetailsElement) || wide()) return;
    const opening = !part.open;
    if (opening) only(part);
    toggleDetails(part, opening);
    setNow(opening ? id : null);
    mark(opening ? id : null);
    if (opening || part.getBoundingClientRect().top < 0) { holdHead(); part.scrollIntoView({ block: "start", behavior: smooth() }); }
  }, [only]);

  /** Ձախի ցանկից կամ ենթավերնագրի կոճակից. բացել մասը և գնալ դրան (`sub`՝ ներսի ենթավերնագրին)։ */
  const reveal = useCallback((id: string, sub?: string) => {
    const index = groups.findIndex((group) => group.sections.some((section) => section.id === id));
    flushSync(() => { setAt(index); setNow(id); });
    mark(id);
    const part = partOf(id);
    if (!part) return;
    if (part instanceof HTMLDetailsElement) { only(part); part.open = true; }
    const goal = sub ? [...part.querySelectorAll("h3")].find((title) => title.textContent === sub) ?? part : part;
    holdHead();
    // Համակարգչում մասն արդեն աչքի առաջ է. ոլորում ենք, միայն եթե դրա սկիզբը չի երևում
    const { top } = part.getBoundingClientRect();
    if (!sub && wide() && top >= 0 && top < window.innerHeight / 2) return;
    goal.scrollIntoView({ block: "start", behavior: smooth() });
  }, [groups, only]);

  // Որոնումը կամ հղումը գտավ թաքնված բաժնում գտնվող բառը. բացում ենք այդ բաժինը
  useEffect(() => {
    const box = root.current;
    const onFound = (event: Event) => {
      const panel = (event.target as HTMLElement).closest<HTMLElement>("[data-panel]");
      if (panel) flushSync(() => setAt(Number(panel.dataset.panel)));
    };
    box?.addEventListener("beforematch", onFound);
    return () => box?.removeEventListener("beforematch", onFound);
  }, []);

  // Համակարգչում աջ կողմը երբեք դատարկ չէ. ոչինչ բացված չէ՝ բացում ենք բաժնի առաջին մասը
  useEffect(() => {
    const query = matchMedia("(min-width: 960px)");
    const fill = () => {
      const panel = root.current?.querySelector(`[data-panel="${at}"]`);
      if (!query.matches || !panel || panel.querySelector(".v3-part > details[open]")) return;
      const first = panel.querySelector<HTMLDetailsElement>(".v3-part > details");
      if (first) first.open = true;
    };
    fill();
    query.addEventListener("change", fill);
    return () => query.removeEventListener("change", fill);
  }, [at]);

  useSwipe(panels, (by) => !wide() && Boolean(groups[at + by]), (by) => turn(at + by));
  return { root, panels, at, now, seen, turn, toggle, reveal };
}

// Ինչ է անում այս ֆայլը. երկար թեմայի էջի վարքը (բաժին փոխել, մաս բացել, ենթավերնագրին գնալ, որոնումից գալ). կանչում է tabs.tsx-ը։
