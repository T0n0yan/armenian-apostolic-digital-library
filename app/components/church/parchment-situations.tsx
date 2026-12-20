// «Ի՞նչ անել, երբ…»՝ մագաղաթի մեջ (/church/v1). փակ մագաղաթ ժապավենով և կնիքով, սեղմելիս կնիքը կոտրվում է և մագաղաթը բացվում։
// Նկարները 3D մոդելից են (scripts/parchment3d/), իսկ շարժումը՝ միայն CSS transform (parchment.css). JS-ը փոխում է միայն վիճակը։
// Համակարգչում (≥720px)՝ հորիզոնական, 2 սյունակ, հեռախոսում՝ ուղղահայաց, 1 սյունակ։
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { Link } from "react-router";
import { situationTiles, type SituationItem, type SituationTile } from "../church-hub";
import { PARCHMENT_SPRITES } from "../../data/parchment-sprites";
import "./parchment.css";

type State = "closed" | "breaking" | "open" | "closing";
type Layout = (typeof PARCHMENT_SPRITES)["h" | "v"];
type Box = { x: number; y: number; w: number; h: number };

const KEY = "church-scroll-open"; // այս session-ում բացված է՝ վերադառնալիս միանգամից բաց
// Մինչև էջի նկարվելը. եթե բացված էր, մագաղաթը միանգամից բաց է (առանց «փակ → բացվում է» թարթման)
const EARLY = `try{if(sessionStorage.getItem("${KEY}")==="1")document.documentElement.dataset.churchScroll="open"}catch(e){}`;
const BREAK_MS = 560, OPEN_MS = 1500, CLOSE_MS = 1200;

const box = ({ x, y, w, h }: Box): CSSProperties => ({ left: `${x}cqw`, top: `${y}cqw`, width: `${w}cqw`, height: `${h}cqw` });
const sprite = (part: Box & { src: string }, closed?: string): CSSProperties =>
  ({ ...box(part), backgroundImage: `url(${part.src})`, ...(closed ? { "--closed": closed } : {}) }) as CSSProperties;

function Links({ tiles, wide }: { tiles: SituationTile[]; wide: boolean }) {
  return (
    <ul className={`absolute m-0 grid list-none p-0 ${wide ? "inset-x-[5%] inset-y-[16%] grid-flow-col grid-cols-2 grid-rows-4 gap-x-[6%]" : "inset-x-[13%] inset-y-[2.5%] grid-rows-8"}`}>
      {tiles.map(({ key, to, title, Icon, all }, index) => (
        <li key={key} className={`grid ${index % (wide ? 4 : 8) === (wide ? 3 : 7) ? "" : "border-b border-[rgb(138_36_20/22%)]"}`}>
          <Link className={`flex items-center gap-[0.6em] font-noto font-semibold leading-tight ${all ? "ps-all" : ""} ${wide ? "text-[clamp(12.5px,1.9cqw,17px)]" : "text-[clamp(13px,3.9cqw,17px)]"}`} to={to}>
            <Icon aria-hidden="true" className="size-[1.1em] shrink-0 text-[#8a2414]" strokeWidth={1.8} />
            <span className="min-w-0 [overflow-wrap:break-word]">{title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Մեկ ուղղության մագաղաթը (h՝ հորիզոնական, v՝ ուղղահայաց)։ */
function Frame({ layout, wide, tiles }: { layout: Layout; wide: boolean; tiles: SituationTile[] }) {
  const s = layout.sprites, t = layout.travel, half = t / 2;
  const paper = s.paper;
  // տեքստի տուփը՝ թղթի նկարի նկատմամբ
  const text: Box = { x: layout.paper.x - paper.x, y: layout.paper.y - paper.y, w: layout.paper.w, h: layout.paper.h };
  const closedHeight = Math.max(s["roller-b"].y + s["roller-b"].h - t, s.tails.y + s.tails.h) + 2;
  const style = { "--h-open": `${layout.height}cqw`, "--h-closed": wide ? `${layout.height}cqw` : `${closedHeight}cqw` } as CSSProperties;
  const inner = (offset: number, closed: string) => (
    <div className="ps-part ps-move" style={{ ...sprite({ ...paper, x: offset, y: 0 }, closed) }}>
      {wide ? null : <div className="ps-ink absolute" style={box(text)}><Links tiles={tiles} wide={false} /></div>}
    </div>
  );
  return (
    <div className="ps-frame" style={style}>
      {/* թղթի ստվերը՝ առանձին շերտ, միայն scale (ֆիլտրը ամեն կադրում չի վերահաշվարկվում) */}
      <div className="ps-under ps-move" style={{ ...box(layout.paper), transformOrigin: wide ? "50% 50%" : "50% 0", "--closed": wide ? `scaleX(${(1 - t / layout.paper.w).toFixed(3)})` : `scaleY(${(1 - t / layout.paper.h).toFixed(3)})` } as CSSProperties} />
      {wide ? (
        <>
          {/* կեսերից յուրաքանչյուրը՝ անշարժ շրջանակի մեջ, որ փակ ժամանակ երևա միայն փաթաթված մասը */}
          <div className="ps-clip" style={box({ ...paper, w: paper.w / 2 })}><div className="ps-mask ps-move" style={{ "--closed": `translateX(${half}cqw)` } as CSSProperties}>{inner(0, `translateX(-${half}cqw)`)}</div></div>
          <div className="ps-clip" style={box({ ...paper, x: paper.x + paper.w / 2, w: paper.w / 2 })}><div className="ps-mask ps-move" style={{ "--closed": `translateX(-${half}cqw)` } as CSSProperties}>{inner(-paper.w / 2, `translateX(${half}cqw)`)}</div></div>
          <div className="ps-ink ps-fade absolute" style={box(layout.paper)}><Links tiles={tiles} wide /></div>
        </>
      ) : (
        <div className="ps-clip" style={box(paper)}><div className="ps-mask ps-move" style={{ "--closed": `translateY(-${t}cqw)` } as CSSProperties}>{inner(0, `translateY(${t}cqw)`)}</div></div>
      )}
      <div className={`ps-part ps-shadow ${wide ? "ps-move" : ""}`} style={sprite(s["roller-a"], wide ? `translateX(${half}cqw)` : undefined)} />
      <div className="ps-part ps-move ps-shadow" style={sprite(s["roller-b"], wide ? `translateX(-${half}cqw)` : `translateY(-${t}cqw)`)} />
      <div className="ps-part ps-seal ps-ribbon" style={sprite(s.ribbon)} />
      <div className="ps-part ps-seal ps-tails" style={sprite(s.tails)} />
      <div className="ps-part ps-seal ps-seal-l ps-shadow" style={sprite(s["seal-left"])} />
      <div className="ps-part ps-seal ps-seal-r ps-shadow" style={sprite(s["seal-right"])} />
    </div>
  );
}

/** «Ի՞նչ անել, երբ…» 8 կետերը մագաղաթի մեջ։ Վիճակը (data-state) փոխվում է անմիջապես DOM-ում, առանց React-ի
 *  վերանկարման, որ թույլ հեռախոսում էլ սեղմելը ակնթարթային լինի. կոճակներն ու հուշումը ցույց է տալիս CSS-ը։ */
export function ParchmentSituations({ items }: { items: SituationItem[] }) {
  const tiles = situationTiles(items);
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const state = () => (rootRef.current?.dataset.state ?? "closed") as State;
  const setState = (next: State) => { if (rootRef.current) rootRef.current.dataset.state = next; };

  useLayoutEffect(() => {
    let stored = false;
    try { stored = sessionStorage.getItem(KEY) === "1"; } catch { /* գաղտնի ռեժիմ */ }
    if (stored) setState("open");
    // html-ի նշանը պետք էր միայն առաջին նկարման համար
    delete document.documentElement.dataset.churchScroll;
    return () => window.clearTimeout(timer.current);
  }, []);

  const reduced = () => document.documentElement.dataset.motion === "reduced";
  // Ներքևի բովանդակությունը. էջի բարձրությունը փոխվում է մեկ անգամ, իսկ շարժումը՝ transform-ով (FLIP)
  const following = () => {
    const root = rootRef.current;
    const list: HTMLElement[] = [];
    for (let node = root?.nextElementSibling; node; node = node.nextElementSibling) list.push(node as HTMLElement);
    for (let node = root?.closest("section")?.nextElementSibling; node; node = node.nextElementSibling) list.push(node as HTMLElement);
    return list;
  };
  const slide = (from: number, to: number, ms: number) => {
    const nodes = following();
    if (reduced() || !nodes.length || from === to) return;
    for (const node of nodes) { node.style.transition = "none"; node.style.transform = `translateY(${from}px)`; }
    void nodes[0].offsetHeight;
    for (const node of nodes) { node.style.transition = `transform ${ms}ms cubic-bezier(0.65, 0, 0.35, 1)`; node.style.transform = `translateY(${to}px)`; }
    window.setTimeout(() => { for (const node of nodes) { node.style.transition = ""; node.style.transform = ""; } }, ms + 50);
  };
  const frame = () => [...(rootRef.current?.querySelectorAll<HTMLElement>(".ps-frame") ?? [])].find((node) => node.offsetWidth > 0);
  const heights = () => {
    const node = frame();
    if (!node) return { open: 0, closed: 0 };
    const style = getComputedStyle(node), cqw = node.offsetWidth / 100;
    return { open: parseFloat(style.getPropertyValue("--h-open")) * cqw, closed: parseFloat(style.getPropertyValue("--h-closed")) * cqw };
  };

  const open = () => {
    if (state() !== "closed") return;
    try { sessionStorage.setItem(KEY, "1"); } catch { /* */ }
    setState("breaking");
    timer.current = window.setTimeout(() => {
      const { open, closed } = heights();
      setState("open");
      slide(closed - open, 0, OPEN_MS);
    }, reduced() ? 0 : BREAK_MS);
  };
  const close = () => {
    if (state() !== "open") return;
    try { sessionStorage.removeItem(KEY); } catch { /* */ }
    setState("closing");
    const { open, closed } = heights();
    slide(0, closed - open, CLOSE_MS);
    // «Փակել»-ը երկար մագաղաթի ներքևում է. էջը մեղմ բարձրանում է, որ փակվելը երևա
    const top = rootRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 96, behavior: reduced() ? "auto" : "smooth" });
    timer.current = window.setTimeout(() => setState("closed"), reduced() ? 0 : CLOSE_MS);
  };

  return (
    <div ref={rootRef} className="ps relative grid gap-1" data-state="closed" onFocus={(event) => { if (event.target instanceof HTMLAnchorElement) open(); }}>
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      <div className="-mx-3.5 min-[560px]:-mx-6 min-[720px]:hidden"><Frame layout={PARCHMENT_SPRITES.v} wide={false} tiles={tiles} /></div>
      <div className="hidden min-[720px]:block"><Frame layout={PARCHMENT_SPRITES.h} wide tiles={tiles} /></div>
      <button type="button" className="ps-opener absolute inset-0 z-[3] cursor-pointer bg-transparent" aria-label="Բացել մագաղաթը" onClick={open} />
      <p className="m-0 grid min-h-11 place-items-center text-center text-sm text-muted">
        <span className="ps-hint">Սեղմեք կնիքին՝ մագաղաթը բացելու համար</span>
        <button type="button" className="ps-closer min-h-11 cursor-pointer items-center bg-transparent font-semibold text-gold-bright" onClick={close}>Փակել մագաղաթը</button>
      </p>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. /church/v1-ի «Ի՞նչ անել, երբ…» 8 կետերը մագաղաթի մեջ (CSS անիմացիա). կանչում է church-home.tsx-ը։
