import { BookPlus, Copy, HelpCircle, Highlighter, PencilLine, Play, Share2, X } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { useLocation, useRouteLoaderData } from "react-router";

import { GlossaryTermSheet } from "./glossary-term-sheet";
import { HighlightSheet, highlightRequest } from "./highlight-sheet";
import { shareLink } from "./share-button";
import { SignInSheet } from "./sign-in-sheet";
import type { StorySource } from "./story-editor";
import {
  anchorFor, findQuote, highlightCopyText, mergeSpans, sentenceAt, toggleSentence, verseSpan, QUOTE_MAX, type Highlight, type HighlightKind, type Span,
} from "../utils/highlights";
import {
  buildTextMap, glossaryHit, highlightRegistry, highlightRoot, offsetOf, rangeFor, rangeHit, readingBodies, verseBoundsAt,
} from "../utils/highlight-dom";
import { verseLabel } from "../utils/psalm-verses";
import "./card-bar.css";

// Նկարով կիսվելու խմբագիրը բեռնվում է միայն «Կիսվել» սեղմելիս։
const StoryEditor = lazy(() => import("./story-editor").then((module) => ({ default: module.StoryEditor })));

type Source = { quote: string; prefix: string; suffix: string };
type Painted = { item: Highlight; range: Range };
type Pending = { materialId: string; kind: HighlightKind; sources: Source[] };
/** Սաղմոսի տողի հնարավորությունները (համարը, ձայնը, համարի էջը)։ */
type Psalm = { verse: number; audio: boolean; path: string | null } | null;
type Place = { top: number; left: number; width: number; arrow: number; above: boolean; dotTop: number; dotLeft: number };
/** Բացված պատուհանը 1 վայրկյան հետո փոքրանում է կլոր կոճակի՝ նախադասության վերջում։ */
const COLLAPSE_MS = 1000;
const CLOSE_MS = 180;
const DOT = 38;
const PENDING_KEY = "pending-highlight";
const HINT_KEY = "highlight-hint";
const POPUP_WIDTH = 360;

function readPending(): Pending | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null") as Pending | null;
    return value && Array.isArray(value.sources) ? value : null;
  } catch { return null; }
}
function writePending(value: Pending | null) {
  try { if (value) sessionStorage.setItem(PENDING_KEY, JSON.stringify(value)); else sessionStorage.removeItem(PENDING_KEY); } catch { /* պահեստը փակ է */ }
}

/** Սեղմված կետը տեքստում (բրաուզերների երկու ձևով)։ */
function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const position = doc.caretPositionFromPoint?.(x, y);
  if (position) return { node: position.offsetNode, offset: position.offset };
  const range = doc.caretRangeFromPoint?.(x, y);
  return range ? { node: range.startContainer, offset: range.startOffset } : null;
}

/** Կուրսորի տակի բառը (տառեր, շեշտեր, գծիկ)։ */
function wordAt(node: Node, offset: number) {
  const text = node.nodeType === Node.TEXT_NODE ? node.textContent ?? "" : "";
  const letter = /[\p{L}\p{M}\u055B-\u055F-]/u;
  let start = offset;
  let end = offset;
  while (start > 0 && letter.test(text[start - 1]!)) start -= 1;
  while (end < text.length && letter.test(text[end]!)) end += 1;
  return text.slice(start, end).replace(/[\u055B-\u055F]/gu, "").replace(/^-+|-+$/gu, "");
}

function psalmAt(node: Node): Psalm {
  const element = node instanceof Element ? node : node.parentElement;
  const line = element?.closest<HTMLElement>("[data-verse]");
  const lines = element?.closest<HTMLElement>(".psalm-lines");
  const verse = Number(line?.dataset.verse);
  if (!line || !lines || !Number.isInteger(verse) || verse < 1) return null;
  return { verse, audio: lines.dataset.psalmAudio === "1", path: lines.dataset.psalmPath ? `${lines.dataset.psalmPath}/${verse}` : null };
}

/** Պատուհանի տեղը՝ նախադասության վերջի տակ (տեղ չլինելու դեպքում՝ վերևում), սլաքով դեպի վերջը։ */
function placeAt(range: Range): Place | null {
  const rects = [...range.getClientRects()].filter((rect) => rect.width > 0);
  const last = rects[rects.length - 1];
  if (!last) return null;
  const width = Math.min(POPUP_WIDTH, window.innerWidth - 24);
  const point = last.right - 6;
  const left = Math.min(Math.max(12, point - width / 2), window.innerWidth - width - 12);
  const above = last.bottom > window.innerHeight - 150 && last.top > 150;
  return {
    top: window.scrollY + (above ? last.top - 12 : last.bottom + 12),
    left: left + window.scrollX, width, above,
    arrow: Math.min(Math.max(point - left, 22), width - 22),
    // Կլոր կոճակը՝ նախադասության վերջին տառից աջ, տողի մեջտեղում։
    dotTop: window.scrollY + last.top + last.height / 2 - DOT / 2,
    dotLeft: window.scrollX + Math.min(last.right + 6, window.innerWidth - DOT - 8),
  };
}

/**
 * Նշումներ տեքստում (կայքի բոլոր նյութերում, `.reading-body`-ի մեջ)։
 * - Սեղմում նախադասության վրա (վերջակետից վերջակետ) ընտրում է այն, և նախադասության վերջում բացվում
 *   է փոքր պատուհան՝ Պահել · ❓ Հարց · Պատճենել (սաղմոսում՝ նաև Լսել, Կիսվել)։ Կարելի է ընտրել մի
 *   քանի նախադասություն՝ ցանկացած տեղից, ցանկացած հերթով. ընտրվածի վրա նորից սեղմելը հանում է այն։
 * - Երկար սեղմումով ընտրությունը պահվում է հենց այնպես, ինչպես նշել է մարդը. պատուհանը մնում է,
 *   նույնիսկ երբ բրաուզերը մաքրում է ընտրությունը (Google-ի պատուհանը փակելիս)։
 * - Պահվածները ներկվում են CSS Highlight API-ով։ Պահված տողի վրա սեղմելը բացում է նշման քարտը,
 *   բառարանի բառի վրա սեղմելը՝ բառարանը։
 */
export function HighlightLayer() {
  const location = useLocation();
  const rootData = useRouteLoaderData("root") as { signedIn?: boolean; adminPermissions?: string[] } | undefined;
  const signedIn = Boolean(rootData?.signedIn);
  // «Բառարան» իրավունք ունեցողը սեղմած բառը կարող է անմիջապես ավելացնել բառարանում։
  const canGlossary = Boolean(rootData?.adminPermissions?.includes("glossary"));
  const tappedWord = useRef("");
  const [glossaryWord, setGlossaryWord] = useState<string | null>(null);
  const closeGlossary = useCallback(() => setGlossaryWord(null), []);
  const [materialId, setMaterialId] = useState<string | null>(null);
  const [items, setItems] = useState<Highlight[]>([]);
  const [spans, setSpans] = useState<Span[]>([]);
  const [focus, setFocus] = useState<Span | null>(null);
  const [psalm, setPsalm] = useState<Psalm>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [closing, setClosing] = useState(false);
  const collapseTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState<Highlight | null>(null);
  const [askSignIn, setAskSignIn] = useState(false);
  const [toast, setToast] = useState<{ text: string; item?: Highlight } | null>(null);
  const [busy, setBusy] = useState(false);
  const [story, setStory] = useState<StorySource | null>(null);
  const painted = useRef<Painted[]>([]);
  const spansRef = useRef<Span[]>([]);
  const lastTap = useRef(0);
  const pointerDown = useRef<{ x: number; y: number } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  spansRef.current = spans;

  const showToast = useCallback((text: string, item?: Highlight, ms = 3500) => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, item });
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  const clearSpans = useCallback(() => {
    window.clearTimeout(collapseTimer.current);
    setSpans([]); setFocus(null); setPsalm(null); setExpanded(false); setClosing(false);
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) selection.removeAllRanges();
  }, []);

  // Պատուհանը սահուն փոքրանում է դեպի նախադասության վերջը, հետո այնտեղ «ծնվում» է կլոր կոճակը։
  const collapse = useCallback(() => {
    setClosing(true);
    collapseTimer.current = window.setTimeout(() => { setExpanded(false); setClosing(false); }, CLOSE_MS);
  }, []);
  const openBriefly = useCallback(() => {
    window.clearTimeout(collapseTimer.current);
    setClosing(false);
    setExpanded(true);
    collapseTimer.current = window.setTimeout(collapse, COLLAPSE_MS);
  }, [collapse]);
  useEffect(() => () => window.clearTimeout(collapseTimer.current), []);

  // Էջը փոխելիս (նույնիսկ նույն նյութի մեջ)՝ ընտրվածը չեղարկվում է։
  useEffect(() => { clearSpans(); setStory(null); }, [location.key, clearSpans]);

  // Ո՞ր նյութի էջում ենք (article[data-highlight-material])։
  useEffect(() => {
    const find = () => setMaterialId(highlightRoot()?.dataset.highlightMaterial ?? null);
    find();
    const timer = window.setTimeout(find, 300);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => { setItems([]); setSpans([]); setFocus(null); setPsalm(null); setOpen(null); }, [materialId]);

  // Առաջին անգամ՝ մեկ հուշում, թե ինչպես նշել։
  useEffect(() => {
    if (!materialId) return;
    const timer = window.setTimeout(() => {
      const root = highlightRoot();
      if (!root || !readingBodies(root).length) return;
      try { if (localStorage.getItem(HINT_KEY)) return; localStorage.setItem(HINT_KEY, "1"); } catch { return; }
      showToast("👆 Սեղմեք նախադասության վրա՝ այն պահելու կամ հարց նշելու համար", undefined, 6500);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [materialId, showToast]);

  // Այս նյութի նշումները. մուտքից հետո պահում է նաև մուտքից առաջ ընտրվածը։
  useEffect(() => {
    if (!materialId || !signedIn) return;
    let cancelled = false;
    void (async () => {
      const response = await fetch(`/api/highlights?materialId=${encodeURIComponent(materialId)}`).catch(() => null);
      const data = (await response?.json().catch(() => null)) as { highlights?: Highlight[] } | null;
      if (cancelled) return;
      setItems(data?.highlights ?? []);
      const saved = readPending();
      if (saved?.materialId !== materialId) return;
      writePending(null);
      const created: Highlight[] = [];
      for (const source of saved.sources) {
        const result = await highlightRequest({ action: "create", materialId, kind: saved.kind, ...source });
        if (result?.ok && result.highlight) created.push(result.highlight);
      }
      if (cancelled || !created.length) return;
      setItems((current) => [...current, ...created.filter((item) => !current.some((old) => old.id === item.id))]);
      if (saved.kind === "question") setOpen(created[created.length - 1]); else showToast("Պահված է ✓", created[created.length - 1]);
    })();
    return () => { cancelled = true; };
  }, [materialId, signedIn, showToast]);

  // Ներկում է պահված տողերը. կրկնում է, երբ էջի տեքստը փոխվում է (օր.՝ բեռնվում է ուշ)։
  useEffect(() => {
    const registry = highlightRegistry();
    const root = materialId ? highlightRoot() : null;
    if (!registry || !root) { painted.current = []; return; }
    const paint = () => {
      const map = buildTextMap(readingBodies(root));
      const next: Painted[] = [];
      for (const item of items) {
        const found = findQuote(map.text, item);
        const range = found ? rangeFor(map, found.start, found.end) : null;
        if (range) next.push({ item, range });
      }
      painted.current = next;
      const marks = next.filter((entry) => entry.item.kind === "mark").map((entry) => entry.range);
      const questions = next.filter((entry) => entry.item.kind === "question").map((entry) => entry.range);
      if (marks.length) registry.set("user-mark", new Highlight(...marks)); else registry.delete("user-mark");
      if (questions.length) registry.set("user-question", new Highlight(...questions)); else registry.delete("user-question");
    };
    paint();
    let timer: number | undefined;
    const observer = new MutationObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(paint, 250); });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { observer.disconnect(); window.clearTimeout(timer); registry.delete("user-mark"); registry.delete("user-question"); };
  }, [items, materialId]);

  // Ընտրված (դեռ չպահված) նախադասությունները և պատուհանի տեղը՝ վերջին ընտրվածի վերջում։
  useLayoutEffect(() => {
    const registry = highlightRegistry();
    const root = highlightRoot();
    if (!spans.length || !root) { registry?.delete("user-pending"); setPlace(null); return; }
    const map = buildTextMap(readingBodies(root));
    const ranges = spans.map((span) => rangeFor(map, span.start, span.end)).filter((range): range is Range => Boolean(range));
    if (registry && ranges.length) registry.set("user-pending", new Highlight(...ranges));
    const target = focus && spans.some((span) => span.start === focus.start && span.end === focus.end) ? focus : spans[spans.length - 1];
    const range = rangeFor(map, target.start, target.end);
    setPlace(range ? placeAt(range) : null);
    const onResize = () => { const again = rangeFor(buildTextMap(readingBodies(root)), target.start, target.end); setPlace(again ? placeAt(again) : null); };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); registry?.delete("user-pending"); };
  }, [spans, focus]);

  // «Իմ նշումները»-ից եկած հղումը (?hl=…). թերթում է մինչև տողը և մի պահ վառում այն։
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("hl");
    if (!id || !items.length) return;
    const timer = window.setTimeout(() => {
      const entry = painted.current.find((item) => item.item.id === id);
      if (!entry) return;
      const rect = entry.range.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + rect.top - window.innerHeight / 3, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      const registry = highlightRegistry();
      // Մի պահ վառ, հետո սահուն մարում է դեպի նշման սովորական գույնը (find-flash-0…5, app.css)։
      registry?.set("user-flash", new Highlight(entry.range));
      const steps = ["find-flash-0", "find-flash-1", "find-flash-2", "find-flash-3", "find-flash-4", "find-flash-5"];
      steps.forEach((name, index) => window.setTimeout(() => {
        registry?.delete(index ? steps[index - 1] : "user-flash");
        registry?.set(name, new Highlight(entry.range));
      }, 1500 + index * 160));
      window.setTimeout(() => registry?.delete(steps[steps.length - 1]), 1500 + steps.length * 160);
      const url = new URL(window.location.href);
      url.searchParams.delete("hl");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [items, location.search]);

  // Երկար սեղմումով ընտրություն՝ հենց այնպես, ինչպես նշել է մարդը։ Ընտրությունը մաքրվելիս պատուհանը մնում է։
  useEffect(() => {
    if (!materialId) return;
    let timer: number | undefined;
    const read = () => {
      const selection = window.getSelection();
      const root = highlightRoot();
      const range = selection && selection.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
      const bodies = root ? readingBodies(root) : [];
      const inside = (node: Node) => bodies.some((body) => body.contains(node));
      if (!range || !inside(range.startContainer) || !inside(range.endContainer)) return;
      // Մեր սեղմումից անմիջապես հետո բրաուզերի ընտրած բառը չի փոխարինում նախադասությանը։
      if (Date.now() - lastTap.current < 800) return;
      const map = buildTextMap(bodies);
      const start = offsetOf(map, range.startContainer, range.startOffset);
      const end = offsetOf(map, range.endContainer, range.endOffset);
      if (start === null || end === null || end - start < 2) return;
      const anchor = anchorFor(map.text, start, end);
      if (anchor.quote.length < 2) return;
      const span = { start: anchor.start, end: anchor.end };
      const first = !spansRef.current.length;
      setSpans([span]); setFocus(span); setPsalm(psalmAt(range.startContainer));
      if (first) openBriefly();
    };
    const onChange = () => { window.clearTimeout(timer); timer = window.setTimeout(read, 150); };
    document.addEventListener("selectionchange", onChange);
    return () => { document.removeEventListener("selectionchange", onChange); window.clearTimeout(timer); };
  }, [materialId, openBriefly]);

  // Սեղմում տեքստի վրա։
  useEffect(() => {
    if (!materialId) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.closest("[data-highlight-bar], [data-glossary-card], [role='dialog']")) return;
      const root = highlightRoot();
      const bodies = root ? readingBodies(root) : [];
      const body = target.closest(".reading-body");
      if (!body || !bodies.includes(body as HTMLElement)) { if (spansRef.current.length) clearSpans(); return; }
      if (target.closest("a, button, input, textarea")) return;
      const { clientX: x, clientY: y } = event;
      // Բրաուզերի ընտրությունը հաղթում է միայն մկնիկով քաշելիս կամ կրկնակի սեղմումով (բառի ընտրություն)։
      // Մնացած դեպքերում (Chrome-ի «Touch to Search»-ի ընտրած բառը, երկար սեղմումից մնացած ընտրությունը)
      // այն մաքրվում է. նախկինում հենց դա էր խանգարում նույն տողը կրկին սեղմելով հանել։
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.toString().trim()) {
        const down = pointerDown.current;
        const dragged = down ? Math.hypot(x - down.x, y - down.y) > 10 : false;
        if (dragged || event.detail > 1) return;
        selection.removeAllRanges();
      }
      if (glossaryHit(x, y)) return;
      const hit = painted.current.find((entry) => rangeHit(entry.range, x, y));
      if (hit && !spansRef.current.length) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(hit.item);
        return;
      }
      const map = buildTextMap(bodies);
      // Ընտրվածի վրա սեղմելը միշտ հանում է այն՝ ըստ իր իրական տեղի էկրանին, ոչ թե ըստ կուրսորի
      // հաշվարկի (որը վերջակետի, տողի վերջի կամ երկար սեղմումով ընտրվածի դեպքում կարող էր սխալվել)։
      const tapped = spansRef.current.find((span) => { const range = rangeFor(map, span.start, span.end); return range ? rangeHit(range, x, y) : false; });
      let next: Span[];
      let sentence: Span | null = null;
      let caretNode: Node | null = null;
      if (tapped) next = spansRef.current.filter((span) => span !== tapped);
      else {
        const caret = caretAt(x, y);
        if (!caret) return;
        caretNode = caret.node;
        tappedWord.current = wordAt(caret.node, caret.offset);
        const offset = offsetOf(map, caret.node, caret.offset);
        // Համարակալված տեքստում (սաղմոս, Աստվածաշունչ) նշվում է ամբողջ համարը, մնացածում՝ նախադասությունը.
        // առանց դրա վերջակետ չունեցող համարը կպչում էր նախորդին և նույնիսկ վերևի գրություններին։
        const verse = verseBoundsAt(map, caret.node);
        sentence = verse ? verseSpan(map.text, verse.start, verse.end) : offset === null ? null : sentenceAt(map.text, offset);
        if (!sentence) return;
        next = toggleSentence(spansRef.current, sentence);
      }
      const added = next.length > spansRef.current.length;
      lastTap.current = Date.now();
      // Էջը փոխվում է հենց սեղմման պահին. այդ դեպքում Chrome-ը չի բացում իր «Touch to Search»-ը։
      const first = !spansRef.current.length;
      flushSync(() => {
        setSpans(next);
        setFocus(added ? sentence : next[next.length - 1] ?? null);
        setPsalm(added && caretNode ? psalmAt(caretNode) : next.length ? psalm : null);
        // Առաջին անգամ պատուհանը մի պահ բաց է, հետո դառնում է կլոր կոճակ. հաջորդ նշումները այն չեն բացում։
        if (first) openBriefly(); else { window.clearTimeout(collapseTimer.current); setExpanded(false); setClosing(false); }
      });
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && spansRef.current.length) clearSpans(); };
    // Բառարանի պատուհանից «Բացել նշումը»։
    const onOpenAt = (event: Event) => {
      const range = (event as CustomEvent<Range>).detail;
      const hit = painted.current.find((entry) => entry.range.isPointInRange(range.startContainer, range.startOffset));
      if (hit) setOpen(hit.item);
    };
    // Որտեղ է սկսվել սեղմումը. քաշելով ընտրությունը (մկնիկով) տարբերելու համար պարզ սեղմումից։
    const onDown = (event: PointerEvent) => { pointerDown.current = { x: event.clientX, y: event.clientY }; };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("highlight-open-at", onOpenAt);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("highlight-open-at", onOpenAt);
    };
  }, [materialId, clearSpans, openBriefly, psalm]);

  /** Ընտրվածների տեքստը. իրար կպածները՝ մեկ կտոր։ Հաշվվում է միայն ընտրվածը փոխվելիս.
   * նախկինում ամեն նկարելիս ամբողջ տեքստը երեք անգամ էր անցնում, և պատուհանը կտրտվում էր։ */
  const selected = useMemo((): Source[] => {
    if (!spans.length || typeof document === "undefined") return [];
    const root = highlightRoot();
    if (!root) return [];
    const map = buildTextMap(readingBodies(root));
    return mergeSpans(spans, map.text).map((span) => anchorFor(map.text, span.start, span.end))
      .filter((anchor) => anchor.quote).map(({ quote, prefix, suffix }) => ({ quote, prefix, suffix }));
  }, [spans]);
  const sources = () => selected;

  const save = async (kind: HighlightKind) => {
    const list = sources();
    if (!list.length || !materialId || busy) return;
    if (!signedIn) {
      // Մուտքը առաջնային է. նշելու պատուհանը փակվում է, ընտրվածը պահվում է մուտքից հետո։
      writePending({ materialId, kind, sources: list });
      clearSpans();
      setAskSignIn(true);
      return;
    }
    setBusy(true);
    const created: Highlight[] = [];
    let limit = false;
    for (const source of list) {
      const result = await highlightRequest({ action: "create", materialId, kind, ...source });
      if (result?.ok && result.highlight) created.push(result.highlight);
      else if (result?.reason === "limit") limit = true;
    }
    setBusy(false);
    if (!created.length) {
      showToast(limit ? "Նշումների թիվը հասել է սահմանին (2000)։ Ջնջեք հներից մի քանիսը։" : "Չհաջողվեց պահել. ստուգեք կապը։");
      return;
    }
    clearSpans();
    setItems((current) => [...current, ...created.filter((item) => !current.some((old) => old.id === item.id))]);
    if (kind === "question") setOpen(created[created.length - 1]); else showToast("Պահված է ✓", created[created.length - 1]);
  };

  const copy = async () => {
    const list = sources();
    if (!list.length) return;
    const root = highlightRoot();
    const text = highlightCopyText({ quote: list.map((source) => source.quote).join("\n"), title: root?.dataset.highlightTitle ?? "", path: root?.dataset.highlightPath ?? window.location.pathname }, window.location.origin);
    const ok = await navigator.clipboard?.writeText(text).then(() => true, () => false);
    clearSpans();
    showToast(ok ? "Պատճենված է ✓" : "Չհաջողվեց պատճենել");
  };

  // Աղոթքում և սաղմոսում «Կիսվել»-ը բացում է մեր նկարով կիսվելու պատուհանը՝ միայն ընտրված տողերով։
  // Մեկ համար ընտրելիս հղումը տանում է հենց այդ համարին (/psalms/1/4)։
  const share = () => {
    const root = highlightRoot();
    const kind = root?.dataset.storyKind;
    if (!root || !kind) return;
    const verse = single && psalm?.path ? psalm : null;
    const pagePath = root.dataset.highlightPath ?? window.location.pathname;
    const pageTitle = root.dataset.storyTitle || root.dataset.highlightTitle || "";
    const text = sources().map((source) => source.quote.trim()).filter(Boolean).join("\n");
    if (!text) return;
    setStory({
      title: verse ? verseLabel(pagePath, pageTitle, verse.verse) : pageTitle,
      text: `«${text}»`,
      path: verse?.path ?? pagePath,
      ornate: kind === "prayer",
    });
    clearSpans();
  };
  const shareStoryLink = async () => {
    if (!story) return;
    const outcome = await shareLink(`${window.location.origin}${story.path}`);
    if (outcome === "copied") showToast("Հղումը պատճենվեց");
  };

  const listen = () => {
    if (!psalm) return;
    window.dispatchEvent(new CustomEvent("psalm-listen", { detail: { verse: psalm.verse } }));
    clearSpans();
  };

  const length = selected.reduce((total, source) => total + source.quote.length, 0);
  const tooLong = selected.some((source) => source.quote.length > QUOTE_MAX);
  const single = spans.length === 1;
  const storyKind = typeof document !== "undefined" && spans.length ? highlightRoot()?.dataset.storyKind : undefined;
  const icon = "grid size-10 shrink-0 cursor-pointer place-items-center rounded-button border-0 bg-subtle text-ink disabled:opacity-50";
  const main = "inline-flex min-h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-button border-0 px-1.5 text-[0.8125rem] font-bold disabled:cursor-default disabled:opacity-50";

  if (typeof document === "undefined") return null;
  return (
    <>
      {spans.length && place && !open && !askSignIn && glossaryWord === null && !expanded ? createPortal(
        <button type="button" data-highlight-bar onClick={() => { window.clearTimeout(collapseTimer.current); setClosing(false); setExpanded(true); }}
          className="highlight-dot absolute z-[2040] grid cursor-pointer place-items-center rounded-full border border-[rgb(217_181_111/70%)] bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] p-0 text-[#2a1708] shadow-[0_8px_22px_rgb(120_80_20/35%)]"
          style={{ top: place.dotTop, left: place.dotLeft, width: DOT, height: DOT }} aria-label={`Ընտրված է ${spans.length} նախադասություն. բացել՝ պահելու համար`}>
          <Highlighter aria-hidden="true" size={18} strokeWidth={2} />
          {spans.length > 1 ? <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--page-bg)] px-1 text-[0.6875rem] font-bold text-gold-bright shadow-card">{spans.length}</span> : null}
        </button>,
        document.body,
      ) : null}

      {spans.length && place && !open && !askSignIn && glossaryWord === null && expanded ? createPortal(
        <div className="absolute z-[2040]" style={{ top: place.top, left: place.left, width: place.width, transform: place.above ? "translateY(-100%)" : undefined }} data-highlight-bar>
          <div className={`${closing ? "highlight-pop-out" : "highlight-pop"} relative`} data-side={place.above ? "above" : "below"} style={{ transformOrigin: `${place.arrow}px ${place.above ? "100%" : "0"}` }}>
            <span className="absolute size-3.5 rotate-45 border-[var(--card-edge)] sheet-arrow" aria-hidden="true"
              style={{ left: place.arrow - 7, ...(place.above ? { bottom: -7, borderRightWidth: 1, borderBottomWidth: 1 } : { top: -7, borderLeftWidth: 1, borderTopWidth: 1 }) }} />
            <div className="relative grid gap-1.5 rounded-card border border-[rgb(217_181_111/55%)] paper-sheet p-1.5 shadow-[0_16px_40px_rgb(40_20_10/26%)] select-none" role="toolbar" aria-label="Նշել ընտրվածը"
              onMouseDown={(event) => event.preventDefault()}>
              {tooLong ? <p className="m-0 px-1 text-center text-[0.7188rem] text-muted">Շատ երկար է. ընտրեք ավելի կարճ (մինչև {QUOTE_MAX} նշան)։</p> : null}
              <div className="flex items-center gap-1">
                <button className={`${main} bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[#2a1708] shadow-[inset_0_1px_0_rgb(255_255_255/45%)]`} type="button" disabled={tooLong || busy} onClick={() => void save("mark")}><Highlighter aria-hidden="true" size={17} /> Պահել</button>
                {canGlossary && single ? <button className={icon} type="button" onClick={() => {
                  const quote = sources()[0]?.quote.trim() ?? "";
                  // Երկար սեղմումով ընտրված կարճ հատվածը, թե չէ՝ սեղմած բառը։
                  setGlossaryWord(quote.length <= 60 && quote.split(/\s+/u).length <= 2 && !/[.,։:;]/u.test(quote) ? quote : tappedWord.current);
                }} aria-label="Ավելացնել բառարանում" title="Ավելացնել բառարանում"><BookPlus aria-hidden="true" size={17} /></button> : null}
                <button className={icon} type="button" onClick={() => void copy()} aria-label="Պատճենել" title="Պատճենել"><Copy aria-hidden="true" size={17} /></button>
                {storyKind ? <button className={icon} type="button" onClick={share} aria-label="Կիսվել նկարով" title="Կիսվել"><Share2 aria-hidden="true" size={17} /></button> : null}
                {single && psalm?.audio ? <button className={`${icon} bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[#2a1708]`} type="button" onClick={listen} aria-label="Լսել այստեղից" title="Լսել այստեղից"><Play aria-hidden="true" size={17} /></button> : null}
                <button className={`${icon} bg-transparent text-muted`} type="button" onClick={clearSpans} aria-label="Փակել" title="Փակել"><X aria-hidden="true" size={18} /></button>
              </div>
              {spans.length > 1 ? <p className="m-0 text-center text-[0.6875rem] text-faint">Ընտրված է {spans.length} նախադասություն · {length} նշան</p> : null}
            </div>
          </div>
        </div>,
        document.body,
      ) : null}

      {toast && !spans.length && !open ? createPortal(
        // Հուշումները վերևից են գալիս, որ չծածկեն էջի ներքևի կոճակները (Կիսվել, Պահել)։
        <div className="pointer-events-none fixed inset-x-0 top-[calc(var(--tg-inset-top,0px)+12px)] z-[2040] flex justify-center px-3" role="status" data-highlight-bar>
          <div className="highlight-toast pointer-events-auto flex max-w-[440px] items-center gap-2 rounded-full card-bar py-1.5 pr-1.5 pl-4 text-[0.8125rem] text-ink">
            <span className="py-1.5">{toast.text}</span>
            {toast.item ? (
              <button className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border-0 bg-[rgb(217_181_111/16%)] px-3 text-[0.7812rem] font-bold text-gold-bright" type="button"
                onClick={() => { setOpen(toast.item ?? null); setToast(null); }}><PencilLine aria-hidden="true" size={14} /> Նշում</button>
            ) : null}
          </div>
        </div>,
        document.body,
      ) : null}

      <HighlightSheet item={open} onClose={() => setOpen(null)}
        onChange={(changed) => setItems((current) => current.map((item) => item.id === changed.id ? changed : item))}
        onDelete={(id) => setItems((current) => current.filter((item) => item.id !== id))} />
      <SignInSheet open={askSignIn} onClose={() => { setAskSignIn(false); writePending(null); }} reason="պահեք Ձեր նշումները և հարցերը" hint="Կարդալ կարելի է առանց մուտքի։ Մուտքից հետո ընտրվածը կպահվի ինքնաբերաբար։" />
      {story ? (
        <Suspense fallback={null}>
          <StoryEditor source={story} onClose={() => setStory(null)} onLink={() => void shareStoryLink()} />
        </Suspense>
      ) : null}
      {canGlossary ? <GlossaryTermSheet word={glossaryWord} onClose={closeGlossary} /> : null}
    </>
  );
}

// Ինչ է անում այս ֆայլը. տեքստի նշումները կարդալիս և «նշվեց» հուշումը. կանչում են ընթերցման էջերը։
