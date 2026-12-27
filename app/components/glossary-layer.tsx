import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";

import { buildGlossaryIndex, findGlossaryWords, type GlossaryTerm } from "../utils/glossary";
import { insertStar, outerBodies, restoreStars, touchesReading, type Split } from "../utils/glossary-stars";
import { autoScrolling, GlossaryCard, type Open } from "./glossary-card";

/**
 * Բառարանը կայքի բոլոր տեքստերում (.reading-body)։
 * Բառը ոսկեգույն է, իսկ նրանից հետո փոքրիկ աստղանիշ (*) է, ինչպես գրքերում ծանոթագրության նշանը։
 * Աստղը դատարկ <span> է (նշանը CSS-ով), այնպես որ պատճենելիս չի անցնում, իսկ նշումները և որոնումը չեն փոխվում։ Բառի վրա սեղմելիս բացվում է փոքրիկ պատուհան՝ բացատրությամբ։
 */

type Glossary = { terms: GlossaryTerm[]; index: ReturnType<typeof buildGlossaryIndex> };

// Բառարանը պահվում է հեռախոսում (localStorage), որ էջը բացվելիս բառերը միանգամից նշվեն՝
// առանց ցանցին սպասելու։ Ցանցից թարմ տարբերակը բերվում է մեկ անգամ ամբողջ այցի համար։
const CACHE = "glossary-cache-v1";
let current: Glossary | null = null;
let refreshing: Promise<boolean> | null = null;

const makeGlossary = (terms: GlossaryTerm[]): Glossary => ({ terms, index: buildGlossaryIndex(terms) });

function cachedGlossary() {
  if (current) return current;
  try {
    const terms = JSON.parse(localStorage.getItem(CACHE) ?? "null") as GlossaryTerm[] | null;
    if (terms?.length) current = makeGlossary(terms);
  } catch { /* պահոցը փակ է կամ վնասված */ }
  return current;
}

/** Բերում է թարմ բառարանը։ true, եթե այն տարբերվում է արդեն օգտագործվողից։ */
function refreshGlossary() {
  refreshing ??= fetch("/api/glossary")
    .then((response) => (response.ok ? response.json() as Promise<{ terms: GlossaryTerm[] }> : null))
    .then((data) => {
      if (!data?.terms.length) return false;
      const raw = JSON.stringify(data.terms);
      let saved: string | null = null;
      try { saved = localStorage.getItem(CACHE); localStorage.setItem(CACHE, raw); } catch { /* առանց պահոցի էլ աշխատում է */ }
      if (current && saved === raw) return false;
      current = makeGlossary(data.terms);
      return true;
    })
    .catch(() => { refreshing = null; return false; });
  return refreshing;
}

type Mark = { range: Range; termId: number };

// Սերվերում useLayoutEffect չկա. այնտեղ պարզապես useEffect (որը չի աշխատում)։
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const registry = () => (globalThis.CSS as { highlights?: Map<string, unknown> } | undefined)?.highlights;
const HighlightClass = () => (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;

export function GlossaryLayer() {
  const location = useLocation();
  const marks = useRef<Mark[]>([]);
  const terms = useRef(new Map<number, GlossaryTerm>());
  const [open, setOpen] = useState<Open | null>(null);
  const close = useCallback(() => setOpen(null), []);

  // Էջի տեքստերում գտնում է բառերը և նշում դրանք։ useLayoutEffect՝ որ նշվի մինչև էջը նկարվելը։
  useIsomorphicLayoutEffect(() => {
    const highlights = registry();
    const Highlight = HighlightClass();
    let cancelled = false;
    const splits: Split[] = [];
    // Մեր սեփական փոփոխություններից հետո observer-ի հերթը մաքրում ենք, որ նորից չսկսի։
    const quiet = (change: () => void) => { change(); observer.takeRecords(); };
    const apply = () => {
      quiet(() => restoreStars(splits));
      const glossary = cachedGlossary();
      const roots = outerBodies();
      if (!roots.length || !glossary) { marks.current = []; highlights?.delete("glossary"); return; }
      // Սպասքի էջում նկարները հենց էջի վրա են, իսկ երկիմաստ բառերը նշվում են միայն եկեղեցական էջերում
      const here = (term: GlossaryTerm) => (!term.only || term.only.some((path) => location.pathname.startsWith(path))) && !(term.picture && location.pathname === "/church/symbols");
      terms.current = new Map(glossary.terms.filter(here).map((term) => [term.id, term]));
      const found: Mark[] = [];
      const stars: Array<{ node: Text; at: number }> = [];
      // Ամեն բառ նշվում է միայն առաջին անգամ (ինչպես գրքում). նույն բառի այլ ձևերն էլ նույն termId-ն ունեն։
      const seen = new Set<number>();
      for (const root of roots) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (const word of findGlossaryWords((node as Text).data, glossary.index)) {
            if (seen.has(word.termId) || !terms.current.has(word.termId)) continue;
            seen.add(word.termId);
            const range = document.createRange();
            range.setStart(node, word.start);
            range.setEnd(node, word.end);
            found.push({ range, termId: word.termId });
            // Աստղը՝ անմիջապես բառից հետո, կետադրական նշանից առաջ («ժառանգութիւն*,»)։
            stars.push({ node: node as Text, at: word.end });
          }
        }
      }
      // Վերջից սկիզբ, որ նույն հանգույցի նախորդ կետերը չշարժվեն (Range-երը բրաուզերը ինքն է ուղղում)։
      quiet(() => { for (const star of stars.reverse()) insertStar(star.node, star.at, splits); });
      marks.current = found;
      // Բառը ոսկեգույն է («glossary» նշումը, app.css). պետք է նաև highlight-layer-ին (glossaryHit)։
      if (!highlights || !Highlight) return;
      if (found.length) highlights.set("glossary", new Highlight(...found.map((mark) => mark.range)));
      else highlights.delete("glossary");
    };
    // Միայն կարդալու տեքստի փոփոխությունները (ոչ թե, օրինակ, նվագարկչի ժամը)։ Նորից նշում ենք
    // անմիջապես՝ նույն պահին, մինչև էջը նկարվելը, այնպես որ բառը չի «թարթում»։
    const observer = new MutationObserver((records) => {
      if (records.some(touchesReading)) apply();
    });
    apply();
    const main = document.querySelector("main");
    if (main) observer.observe(main, { childList: true, subtree: true, characterData: true });
    void refreshGlossary().then((changed) => { if (changed && !cancelled) apply(); });
    return () => {
      cancelled = true;
      observer.disconnect();
      restoreStars(splits);
      highlights?.delete("glossary");
      marks.current = [];
      setOpen(null);
    };
  }, [location.pathname]);

  // Բառի վրա սեղմելը. բացում է պատուհանը (և չի բացում սաղմոսի համարի պատուհանը)։
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!marks.current.length || window.getSelection()?.toString().trim()) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest(".reading-body") || target.closest("a, button, input, textarea")) return;
      const { clientX: x, clientY: y } = event;
      // Աջից մի քիչ ավելի լայն, որ աստղի վրա սեղմելն էլ բացի։
      const hit = marks.current.find((mark) => [...mark.range.getClientRects()].some((rect) => x >= rect.left - 3 && x <= rect.right + 10 && y >= rect.top - 4 && y <= rect.bottom + 4));
      const term = hit ? terms.current.get(hit.termId) : undefined;
      if (!hit || !term) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen({ term, rect: hit.range.getBoundingClientRect(), range: hit.range });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Բաց բառը մի քիչ ավելի պայծառ է, քանի դեռ պատուհանը բաց է։
  useEffect(() => {
    const highlights = registry();
    const Highlight = HighlightClass();
    if (!highlights || !Highlight) return;
    if (open) highlights.set("glossary-open", new Highlight(open.range));
    else highlights.delete("glossary-open");
  }, [open]);

  // Փակվում է դրսում սեղմելիս, Escape-ով, էջը թերթելիս կամ չափը փոխելիս։
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => { if (!(event.target instanceof Element && event.target.closest("[data-glossary-card]"))) close(); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    // Մեր սեփական սքրոլը (պատուհանը էկրանում տեղավորելու համար) պատուհանը չի փակում։
    const onScroll = () => { if (!autoScrolling()) close(); };
    const timer = window.setTimeout(() => {
      document.addEventListener("pointerdown", onDown);
      window.addEventListener("scroll", onScroll, { passive: true });
    }, 0);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
    };
  }, [close, open]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(<GlossaryCard key={`${open.term.id}:${open.rect.top}:${open.rect.left}`} open={open} onClose={close} />, document.body);
}

// Ինչ է անում այս ֆայլը. բառարանի բառերը նշում է կայքի բոլոր տեքստերում (.reading-body) և սեղմելիս բացում բացատրությունը. կանչում է root.tsx-ը։
