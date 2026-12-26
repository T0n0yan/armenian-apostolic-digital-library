import { BookOpenText, ChevronDown, MapPin, User, X } from "lucide-react";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";

import type { GlossaryTerm } from "../utils/glossary";

/** Բացված բառը՝ իր տեղով էջում։ */
export type Open = { term: GlossaryTerm; rect: DOMRect; range: Range };

/** Բառը ընթերցողի պահված նշման (components/highlight-layer.tsx) մեջ է՞։ */
function inUserHighlight(range: Range) {
  const registry = typeof CSS !== "undefined" && "highlights" in CSS ? CSS.highlights : null;
  return ["user-mark", "user-question"].some((name) => {
    const highlight = registry?.get(name);
    if (!highlight) return false;
    for (const item of highlight) if (item instanceof Range && item.isPointInRange(range.startContainer, range.startOffset)) return true;
    return false;
  });
}

// Ավտոմատ սքրոլի ժամանակ (մինչև այս պահը) օգտատիրոջ սքրոլ չենք համարում։
let autoScrollUntil = 0;
export const autoScrolling = () => performance.now() < autoScrollUntil;

const GAP = 12; // բառից մինչև պատուհանը
const LONG_NOTE = 120; // այսքանից երկար ծանոթագրությունը բացվում է «Կարդալ ավելին»-ով
const EDGE = 12; // պատուհանից մինչև էկրանի եզրը

/** Telegram-ի վերևի կոճակների տակ էլ չմնա։ */
function topEdge() {
  const style = getComputedStyle(document.documentElement);
  const inset = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
  return EDGE + inset("--tg-safe-area-inset-top") + inset("--tg-content-safe-area-inset-top");
}

type Place = { side: "above" | "below"; maxHeight?: number };

/**
 * Որտեղ բացել պատուհանը (չափված բարձրությամբ)։ Նախընտրելի է վերևը, հետո ներքևը։
 * Եթե ոչ մի կողմում տեղ չկա, ընտրում է այն կողմը, որտեղ ամենաքիչն է պետք թերթել, և ասում, թե որքան։
 * `keep`՝ «Ավելին»-ից հետո պատուհանը մնում է նույն կողմում, եթե թերթելով այնտեղ տեղ կլինի։
 */
function choosePlace(height: number, rect: DOMRect, keep?: Place["side"]) {
  const top = topEdge();
  const bottom = window.innerHeight - EDGE;
  const roomAbove = rect.top - GAP - top;
  const roomBelow = bottom - rect.bottom - GAP;
  if (keep && height <= (keep === "above" ? roomAbove : roomBelow)) return { place: { side: keep } as Place, scroll: 0 };
  if (!keep && height <= roomAbove) return { place: { side: "above" } as Place, scroll: 0 };
  if (!keep && height <= roomBelow) return { place: { side: "below" } as Place, scroll: 0 };
  // Բառը էլ պետք է երևա, այնպես որ պատուհանը առավելագույնը այսքան կարող է լինել։
  const fullRoom = bottom - top - GAP - rect.height;
  const shown = Math.min(height, fullRoom);
  const canDown = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
  const canUp = window.scrollY;
  const down = Math.max(0, Math.min(shown - roomBelow, canDown));
  const up = Math.max(0, Math.min(shown - roomAbove, canUp));
  // Որքան տեղ կունենա ամեն կողմը թերթելուց հետո։
  const belowAfter = roomBelow + down;
  const aboveAfter = roomAbove + up;
  const belowFits = belowAfter >= shown;
  const aboveFits = aboveAfter >= shown;
  const keepFits = keep === "below" ? belowFits : keep === "above" ? aboveFits : false;
  const useBelow = keepFits ? keep === "below" : belowFits && aboveFits ? down <= up : belowFits || (!aboveFits && belowAfter >= aboveAfter);
  const room = useBelow ? belowAfter : aboveAfter;
  return {
    place: { side: useBelow ? "below" : "above", maxHeight: height > room ? Math.max(room, 120) : undefined } as Place,
    scroll: useBelow ? down : -up,
  };
}

/** Բացատրության պատուհանը՝ բառի վերևում (կամ ներքևում), սլաքով դեպի բառը։ Եթե չի տեղավորվում, էջը թերթվում է այնքան, որքան պետք է։ */
export function GlossaryCard({ open, onClose }: { open: Open; onClose: () => void }) {
  const { term } = open;
  const card = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState(open.rect);
  const [place, setPlace] = useState<Place>({ side: open.rect.top > 230 ? "above" : "below" });
  // Երկար ծանոթագրությունը սկզբում թաքնված է («Կարդալ ավելին»), որ պատուհանը փոքր մնա։
  const longNote = (term.note?.length ?? 0) > LONG_NOTE;
  const [expanded, setExpanded] = useState(false);
  const side = useRef<Place["side"] | undefined>(undefined);
  const sheet = useRef<HTMLDivElement>(null);
  // Ներքևի մարումը երևում է, քանի դեռ պատուհանի ներսում ներքևում տեքստ կա։
  const [more, setMore] = useState(false);
  const checkMore = useCallback(() => {
    const element = sheet.current;
    setMore(!!element && element.scrollTop + element.clientHeight < element.scrollHeight - 4);
  }, []);
  useLayoutEffect(checkMore, [checkMore, place, expanded]);

  // Չափում ենք պատուհանը մինչև էկրանին երևալը և ընտրում տեղը. պետք լինի՝ մեղմ թերթում ենք։
  useLayoutEffect(() => {
    const element = sheet.current;
    if (!card.current || !element) return;
    const start = open.range.getBoundingClientRect();
    // Ամբողջ բովանդակության բարձրությունը (նույնիսկ եթե պատուհանն արդեն սահմանափակված է) + եզրագիծը։
    const { place: next, scroll } = choosePlace(element.scrollHeight + 2, start, side.current);
    side.current = next.side;
    setRect(start);
    setPlace(next);
    if (Math.abs(scroll) < 1) return;
    const reduced = document.documentElement.dataset.motion === "reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const follow = () => setRect(open.range.getBoundingClientRect());
    const finish = () => { autoScrollUntil = 0; follow(); };
    autoScrollUntil = performance.now() + 900;
    // Թերթելու ընթացքում պատուհանը մնում է բառին կպած։
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("scrollend", finish, { once: true });
    window.scrollBy({ top: scroll, behavior: reduced ? "auto" : "smooth" });
    const timer = window.setTimeout(finish, 900);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("scrollend", finish);
      autoScrollUntil = 0;
    };
  }, [open, expanded]);

  const above = place.side === "above";
  const width = Math.min(340, window.innerWidth - 24);
  const left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 12);
  const arrow = Math.min(Math.max(rect.left + rect.width / 2 - left, 22), width - 22);
  return (
    <div data-glossary-card role="dialog" aria-label={`«${term.word}» բառի բացատրությունը`}
      ref={card} className="glossary-card fixed z-[2050]" style={{ left, width, ...(above ? { bottom: window.innerHeight - rect.top + GAP } : { top: rect.bottom + GAP }) }} data-side={above ? "above" : "below"}>
      {/* Սլաքը քարտի տակ է. քարտը ծածկում է նրա կեսը, և երևում է միայն բառին ուղղված եռանկյունին։ */}
      <span className="glossary-arrow absolute size-3.5 rotate-45 border-[var(--card-edge)] sheet-arrow" style={{ left: arrow - 7, ...(above ? { bottom: -7, borderRightWidth: 1, borderBottomWidth: 1 } : { top: -7, borderLeftWidth: 1, borderTopWidth: 1 }) }} aria-hidden="true" />
      {/* Շատ երկար բացատրությունը (էկրանից բարձր) թերթվում է պատուհանի ներսում։ */}
      <div ref={sheet} onScroll={checkMore} style={place.maxHeight ? { maxHeight: place.maxHeight, overflowY: "auto", overscrollBehavior: "contain" } : undefined} className="relative z-[1] overflow-hidden rounded-card border border-[rgb(217_181_111/55%)] paper-sheet shadow-[0_22px_50px_rgb(40_20_10/32%)]">
        {/* Ոսկեգույն լույս վերևի եզրին։ */}
        <div className="h-1 bg-[linear-gradient(90deg,transparent,#e2c27e,#b07d2e,#e2c27e,transparent)]" aria-hidden="true" />
        <div className="grid gap-2 px-4 pt-3 pb-4">
          <div className="flex items-center justify-between gap-2">
            {/* Պիտակը՝ ըստ բաժնի. բառ, անձնանուն կամ տեղանուն։ */}
            <span className="flex items-center gap-1.5 text-sm font-semibold tracking-normal text-gold">
              {term.kind === "person" ? <User aria-hidden="true" size={13} /> : term.kind === "place" ? <MapPin aria-hidden="true" size={13} /> : <BookOpenText aria-hidden="true" size={13} />}
              {term.kind === "person" ? "Անձնանուն" : term.kind === "place" ? "Տեղանուն" : "Բառարան"}
            </span>
            <button className="-mr-1.5 grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" type="button" onClick={onClose} aria-label="Փակել"><X aria-hidden="true" size={15} /></button>
          </div>
          <strong className="font-noto text-[1.375rem] leading-tight font-semibold text-gold-bright">{term.word}</strong>
          <div className="h-px bg-[linear-gradient(90deg,rgb(217_181_111/60%),transparent)]" aria-hidden="true" />
          <div className={term.picture ? "grid grid-cols-[5.5rem_1fr] items-center gap-3.5" : undefined}>
            {term.picture ? <img className="h-26 w-22 rounded-button bg-subtle object-contain p-1" src={term.picture.src} alt="" width={88} height={104} /> : null}
            <p className="m-0 text-[0.9375rem] leading-relaxed text-ink">{term.meaning}</p>
          </div>
          {term.picture ? <Link className="w-fit py-1 text-sm font-semibold text-gold-bright" to={term.picture.to} onClick={onClose}>Դիտել 3D-ով և կարդալ ավելին →</Link> : null}
          {term.note && (!longNote || expanded) ? <p className="m-0 text-[0.8125rem] leading-relaxed text-muted italic">{term.note}</p> : null}
          {longNote && !expanded ? (
            <button className="-my-1 flex w-fit cursor-pointer items-center gap-1 border-0 bg-transparent p-0 py-1 text-[0.8125rem] font-semibold text-gold-bright" type="button" aria-expanded="false" onClick={() => setExpanded(true)}>
              Կարդալ ավելին<ChevronDown aria-hidden="true" size={15} />
            </button>
          ) : null}
          {!term.verified ? <span className="w-fit rounded-full bg-subtle px-2.5 py-0.5 text-[0.6875rem] text-faint">⚑ Ճշտել՝ սպասում է հոգևորականի ստուգմանը</span> : null}
          {inUserHighlight(open.range) ? (
            <button className="w-fit cursor-pointer rounded-full border border-[rgb(217_181_111/45%)] bg-[rgb(217_181_111/12%)] px-3 py-1 text-[0.75rem] font-bold text-gold-bright" type="button"
              onClick={() => { const range = open.range; onClose(); window.dispatchEvent(new CustomEvent("highlight-open-at", { detail: range })); }}>📌 Այս տողը պահված է՝ բացել նշումը</button>
          ) : null}
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-px bottom-px z-[2] h-14 rounded-b-[var(--radius-card)] bg-[linear-gradient(transparent,var(--sheet-bg)_85%)] transition-opacity duration-200" style={{ opacity: more ? 1 : 0 }} />
    </div>
  );
}

// Ինչ է անում այս ֆայլը. բառարանի բառի բացատրության պատուհանը և նրա տեղը էկրանին. կանչում է glossary-layer.tsx-ը։
