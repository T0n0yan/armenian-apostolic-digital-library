import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useScrollLock } from "../utils/scroll-lock";
import { FindForm, FindList, FindShade } from "./find";
import { measureLayout } from "./layout";
import { useFindBox, type Find } from "./use-find";

/** Հեռավորությունը ստեղնաշարից և վերևի եզրից (px)։ */
const AIR = 8;
/** Փակվելու տևողությունը (մվրկ). նույնը՝ find.css, v3-sheet։ */
const LEAVE = 320;

/** Սլայդի տեքստի արկղը դառնում է որոնում. նույն տեղից մեծանում է վերև և բարձրանում ստեղնաշարի հետ։ */
export function FindSheet({ find }: { find: Find }) {
  const on = find.at === "sheet";
  const [kept, setKept] = useState(false); // մնում է, մինչև փակվելու անիմացիան ավարտվի
  if (on && !kept) setKept(true);
  useEffect(() => {
    if (on || !kept) return;
    const timer = setTimeout(() => setKept(false), LEAVE);
    return () => clearTimeout(timer);
  }, [on, kept]);
  return on || kept ? <Sheet key={find.turn} find={find} /> : null;
}

function Sheet({ find }: { find: Find }) {
  const box = useFindBox(find, "sheet");
  const { on } = box;
  const node = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  // Սկիզբը ճիշտ ապակու տեղն է։ Հիշում ենք, որովհետև Android-ում ստեղնաշարը փոխում է էկրանի չափը
  const [from] = useState(() => {
    const stage = document.querySelector<HTMLElement>(".v3-stage")!;
    const { panel, find: field, words, top, rem } = measureLayout(stage);
    return { stage, left: panel.left, width: panel.width, height: panel.height, bottom: stage.clientHeight - panel.top - panel.height, pad: words.left - panel.left, round: panel.round, act: words.act, wide: field.width - words.width, top: top - rem * 2.75 };
  });
  useScrollLock(on);

  useLayoutEffect(() => {
    const sheet = node.current;
    if (!sheet || !on) return;
    const view = window.visualViewport;
    const fit = () => {
      const seen = view?.height ?? window.innerHeight;
      const under = Math.max(0, from.stage.clientHeight - seen - (view?.offsetTop ?? 0)); // ստեղնաշարի բարձրությունը
      const typing = under > 60;
      const rise = typing ? under + AIR - from.bottom : 0;
      const room = seen - from.top - (typing ? AIR : from.bottom);
      const need = (inner.current?.offsetHeight ?? 0) + from.act + from.pad * 3; // դաշտը և երեք լուսանցք
      sheet.style.height = `${Math.round(Math.min(room, Math.max(need, typing ? 0 : from.height)))}px`;
      sheet.style.transform = `translateY(${-Math.round(rise)}px)`;
    };
    void sheet.offsetHeight; // նախ՝ ապակու չափով, հետո մեծանալ
    sheet.dataset.on = "true";
    fit();
    const watch = new ResizeObserver(fit);
    if (inner.current) watch.observe(inner.current);
    watch.observe(from.stage);
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => {
      watch.disconnect();
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      delete sheet.dataset.on;
      sheet.style.height = `${from.height}px`;
      sheet.style.transform = "";
    };
  }, [on, from]);

  return <div className="v3-sheet-host" data-on={on || undefined} inert={!on} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); box.close(true); } }}>
    <FindShade close={box.close} />
    <div ref={node} className="v3-sheet" role="dialog" aria-modal="true" aria-label="Որոնում «Կարգեր և վարքեր»-ում" style={{ left: from.left, width: from.width, bottom: from.bottom, height: from.height, borderRadius: from.round, padding: from.pad, gap: from.pad, "--row": `${from.act}px`, "--aside": `${-from.wide}px` } as CSSProperties}>
      <div className="v3-sheet-list" aria-live="polite"><div ref={inner} className="v3-sheet-inner"><FindList box={box} /></div></div>
      <FindForm box={box} />
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. սլայդի որոնումը՝ տեքստի արկղի մեջ, հեռախոսում՝ ստեղնաշարի վրա. կանչում է experience.tsx-ը։
