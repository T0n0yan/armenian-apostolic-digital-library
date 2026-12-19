// «Ի՞նչ անել, երբ…»՝ մագաղաթի մեջ. փակ մագաղաթ ժապավենով և կնիքով, սեղմելիս կնիքը կոտրվում է և մագաղաթը բացվում։
// Համակարգչում՝ հորիզոնական (2 սյունակ), հեռախոսում՝ ուղղահայաց (1 սյունակ)։ Թույլ կամ առանց 3D սարքում՝ սովորական քարտերը։
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { SituationCards, situationTiles, type SituationItem } from "../church-hub";
import { gfx3d, gfxFlat, graphicsTier, lowerGraphicsTier } from "../../utils/graphics-tier";
import type { Orientation, ParchmentViewer, Rect } from "../../parchment3d/viewer";

const WIDE = "(min-width: 720px)";
const OPENED = "church-scroll-open"; // այս session-ում արդեն բացել է՝ միանգամից բաց
const INK = "#3a2210";

type Phase = "loading" | "closed" | "moving" | "open";

function Stage({ items }: { items: SituationItem[] }) {
  const tiles = situationTiles(items);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<ParchmentViewer | null>(null);
  const [orientation, setOrientation] = useState<Orientation | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");

  useEffect(() => {
    const query = matchMedia(WIDE);
    const update = () => setOrientation(query.matches ? "horizontal" : "vertical");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!orientation || graphicsTier() === "off" || !hostRef.current) return;
    let cancelled = false;
    setPhase("loading");
    const host = hostRef.current;
    import("../../parchment3d/viewer").then(({ createParchmentViewer }) => {
      if (cancelled) return;
      const lite = graphicsTier() === "lite";
      const viewer = createParchmentViewer(host, orientation, lite, {
        onFrame: (full, shown, height) => place(full, shown, height),
        onReady: () => {
          if (cancelled) return;
          let opened = false;
          try { opened = sessionStorage.getItem(OPENED) === "1"; } catch { /* */ }
          if (opened) viewer.open(false);
          setPhase(opened ? "open" : "closed");
        },
        // 3D-ն ընդհատվեց կամ չբեռնվեց. այս սարքում այլևս միայն քարտեր
        onFail: () => { if (!cancelled) lowerGraphicsTier("off"); },
        onSlow: (ms) => { if (ms > (lite ? 90 : 55)) lowerGraphicsTier(lite ? "off" : "lite"); },
      });
      viewerRef.current = viewer;
    }).catch(() => { if (!cancelled) lowerGraphicsTier("off"); });
    return () => { cancelled = true; viewerRef.current?.dispose(); viewerRef.current = null; };
  }, [orientation]);

  // HTML-ը թղթի վրա. տուփը՝ բացված թղթի չափով, երևում է միայն արդեն բացված մասը (clip-path)
  const place = (full: Rect, shown: Rect, height: number) => {
    const stage = stageRef.current, paper = paperRef.current;
    // միայն փոփոխված արժեքները (ամեն գրանցում ստիպում է բրաուզերին նորից դասավորել էջը)
    const set = (element: HTMLElement, name: "height" | "left" | "top" | "width", value: number) => {
      const text = `${Math.round(value)}px`;
      if (element.style[name] !== text) element.style[name] = text;
    };
    if (stage) { set(stage, "height", height); if (stage.style.aspectRatio !== "auto") stage.style.aspectRatio = "auto"; }
    if (!paper) return;
    set(paper, "left", full.x); set(paper, "top", full.y); set(paper, "width", full.w); set(paper, "height", full.h);
    const visible = shown.w > 2 && shown.h > 2;
    paper.style.opacity = visible ? "1" : "0";
    paper.style.clipPath = visible
      ? `inset(${Math.max(0, shown.y - full.y)}px ${Math.max(0, full.x + full.w - shown.x - shown.w)}px ${Math.max(0, full.y + full.h - shown.y - shown.h)}px ${Math.max(0, shown.x - full.x)}px)`
      : "inset(50%)";
  };

  const open = () => {
    if (phase !== "closed" || !viewerRef.current) return;
    setPhase("moving");
    viewerRef.current.open(true);
    try { sessionStorage.setItem(OPENED, "1"); } catch { /* */ }
    window.setTimeout(() => setPhase("open"), 2500);
  };
  const close = () => {
    if (phase !== "open" || !viewerRef.current) return;
    setPhase("moving");
    viewerRef.current.close();
    try { sessionStorage.removeItem(OPENED); } catch { /* */ }
    window.setTimeout(() => setPhase("closed"), 2000);
  };

  const wide = orientation === "horizontal";
  return (
    <div className="grid gap-2">
      <div ref={stageRef} className="relative -mx-3.5 overflow-hidden min-[560px]:-mx-6 min-[720px]:mx-0 aspect-[2.82] min-[720px]:aspect-[1.49]">
        <div ref={hostRef} className="absolute inset-x-0 top-0" />
        {phase === "loading" ? (
          <picture>
            <source media={WIDE} srcSet="/parchment/closed-h.webp" />
            <img className="absolute inset-x-0 top-0 w-full" src="/parchment/closed-v.webp" alt="" decoding="async" />
          </picture>
        ) : null}
        <div ref={paperRef} className="absolute z-[1] opacity-0 [container-type:size]" style={{ color: INK }} onFocus={() => { if (phase === "closed") open(); }}>
          <ul className={`absolute m-0 grid list-none p-0 ${wide ? "inset-x-[4%] inset-y-[15%] grid-flow-col grid-cols-2 grid-rows-4 gap-x-[6%]" : "inset-x-[12%] inset-y-[3%] grid-rows-8"}`}>
            {tiles.map(({ key, to, title, Icon, all }) => (
              <li key={key} className="grid border-b border-[rgb(138_36_20/22%)] last:border-b-0 [&:nth-child(4)]:min-[720px]:border-b-0">
                <Link className={`flex items-center gap-2.5 font-noto font-semibold leading-tight no-underline hover:underline ${wide ? "text-[clamp(12.5px,6.6cqh,17px)]" : "text-[clamp(13px,6.4cqw,16.5px)]"}`} style={{ color: all ? "#8a2414" : INK }} to={to}>
                  <Icon aria-hidden="true" className="shrink-0 text-[#8a2414]" size={wide ? 17 : 16} strokeWidth={1.8} />
                  <span className="min-w-0 [overflow-wrap:break-word]">{title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {phase === "closed" || phase === "loading" ? (
          <button type="button" className="absolute inset-0 z-[2] cursor-pointer bg-transparent" aria-label="Բացել մագաղաթը" disabled={phase === "loading"} onClick={open} />
        ) : null}
      </div>
      <p className="m-0 min-h-11 text-center text-sm text-muted">
        {phase === "open" ? (
          <button type="button" className="inline-flex min-h-11 cursor-pointer items-center bg-transparent font-semibold text-gold-bright" onClick={close}>Փակել մագաղաթը</button>
        ) : phase === "moving" ? null : "Սեղմեք կնիքին՝ մագաղաթը բացելու համար"}
      </p>
    </div>
  );
}

/** «Ի՞նչ անել, երբ…»՝ մագաղաթով կամ (թույլ սարքում) քարտերով. ընտրությունը՝ `<html data-gfx>`-ով, մինչև էջի նկարվելը։ */
export function ParchmentSituations({ items }: { items: SituationItem[] }) {
  return (
    <>
      <div className={gfxFlat}><SituationCards items={items} /></div>
      <div className={gfx3d}><Stage items={items} /></div>
    </>
  );
}

// Ինչ է անում այս ֆայլը. /church էջի «Ի՞նչ անել, երբ…» 8 կետերը մագաղաթի մեջ (կամ քարտերով). կանչում է church.tsx-ը։
