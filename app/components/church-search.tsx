import { CalendarDays, ChevronRight, LoaderCircle, Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router";
import type { EtiquetteHit, TextMark } from "../utils/etiquette-search";
import { buildFindIndex, findInChurch, type FindHit, type FindIndex } from "../utils/church-find";
import { rememberFind } from "../utils/find-flash";
import { suggestQuery } from "../utils/church-suggest";
import { SearchEmpty, SuggestLine } from "./church/search-empty";
import { dayMonth } from "../utils/church-calendar";
import { yerevanDay } from "../utils/liturgy";
import { useScrollLock } from "../utils/scroll-lock";

// ——— Ինդեքսը (բեռնվում է մեկ անգամ՝ 🔍 սեղմելիս կամ էջի պարապ պահին) ———

let indexPromise: Promise<FindIndex> | null = null;

export function loadChurchIndex() {
  indexPromise ??= fetch("/api/church-index")
    .then((response) => { if (!response.ok) throw new Error(String(response.status)); return response.json() as Promise<{ docs: Parameters<typeof buildFindIndex>[0]; feasts: Parameters<typeof buildFindIndex>[1] }>; })
    .then(({ docs, feasts = [] }) => {
      const today = yerevanDay();
      return buildFindIndex(docs, feasts.filter((feast) => feast.day >= today));
    })
    .catch((error) => { indexPromise = null; throw error; });
  return indexPromise;
}

/** Էջի պարապ պահին նախապես բեռնել ինդեքսը (որ 🔍-ից հետո արդյունքը ակնթարթային լինի)։ */
export function usePreloadChurchIndex() {
  useEffect(() => {
    const run = () => { loadChurchIndex().catch(() => null); };
    if ("requestIdleCallback" in window) { const id = window.requestIdleCallback(run, { timeout: 4000 }); return () => window.cancelIdleCallback(id); }
    const timer = setTimeout(run, 2500);
    return () => clearTimeout(timer);
  }, []);
}

/**
 * Որոնում բրաուզերում. արդյունքը հաշվվում է նույն պահին (մի քանի մվ), ուստի նախորդ հարցման
 * արդյունքները կամ քանակը երբեք չեն երևում նոր հարցման տակ։ null՝ ինդեքսը դեռ բեռնվում է։
 */
export function useChurchFind(query: string, active = true) {
  const [index, setIndex] = useState<FindIndex | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!active || index) return;
    let alive = true;
    loadChurchIndex().then((value) => { if (alive) setIndex(value); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [active, index]);
  const result = useMemo(() => (index && query.trim() ? findInChurch(index, query) : null), [index, query]);
  // «Գուցե նկատի ունեիք…»՝ երբ ոչինչ կամ շատ քիչ է գտնվել (ուղղվածը պետք է ավելին գտնի)
  const suggestion = useMemo(() => (index && result && result.hits.length <= 3 && !result.intent ? suggestQuery(index, query, result.hits.length) : null), [index, result, query]);
  return { ready: Boolean(index), failed, result, suggestion };
}

// ——— Ընդհանուր որոնման էջի համար (/search). նույն շարժիչը սերվերում ———

/** Կայքի ընդհանուր որոնման «Կարգեր և վարքեր» բլոկը (/api/church-search, նույն շարժիչը)։ */
export function useChurchSearch(query: string, limit = 20) {
  const [result, setResult] = useState<{ query: string; hits: EtiquetteHit[] } | null>(null);
  useEffect(() => {
    if (!query.trim()) { setResult({ query, hits: [] }); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/church-search?q=${encodeURIComponent(query)}&limit=${limit}`, { signal: controller.signal })
        .then((response) => response.json() as Promise<{ hits: EtiquetteHit[] }>)
        .then((data) => setResult({ hits: data.hits, query }))
        .catch(() => { if (!controller.signal.aborted) setResult({ query, hits: [] }); });
    }, 80);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, limit]);
  return result && result.query === query ? result.hits : null;
}

const markClass = "rounded-[4px] bg-[rgb(240_196_88/38%)] px-[2px] py-[1px] text-inherit shadow-[0_0_0_1px_rgb(240_196_88/16%)] [box-decoration-break:clone]";

/** Տեքստ՝ գտնված մասը ընդգծված (նույն ոճը, ինչ գլխավոր որոնման արդյունքներում)։ */
export function Marked({ text, mark }: { text: string; mark?: TextMark }) {
  return <MarkedAll text={text} marks={mark ? [mark] : []} />;
}

/** Տեքստ՝ մի քանի ընդգծված մասով (արմատով գտնվածներն էլ՝ «մոմից»-ի համար «մոմը»)։ */
export function MarkedAll({ text, marks }: { text: string; marks: TextMark[] }) {
  const sorted = [...marks].filter(([start, end]) => end > start).sort((left, right) => left[0] - right[0]);
  if (!sorted.length) return <>{text}</>;
  const parts: Array<string | { text: string }> = [];
  let at = 0;
  for (const [start, end] of sorted) {
    if (start < at) continue;
    parts.push(text.slice(at, start), { text: text.slice(start, end) });
    at = end;
  }
  parts.push(text.slice(at));
  return <>{parts.map((part, index) => typeof part === "string" ? part : <mark key={index} className={markClass}>{part.text}</mark>)}</>;
}

/** Հղման սեղմումից հետո բացված էջում գտնված բառը մի պահ վառվում է (utils/find-flash.ts)։ */
export function rememberHit(hit: { find?: string; href: string }) {
  if (hit.find) rememberFind(hit.find, hit.href.split("#")[0]);
}

/** Պտտվող նշան՝ «փնտրում ենք»։ */
export function Searching() {
  return (
    <p className="m-0 flex items-center gap-2 px-1 text-sm text-muted" role="status">
      <LoaderCircle aria-hidden="true" size={16} className="animate-search-spin text-gold" /> Փնտրում ենք…
    </p>
  );
}

// ——— Որոնման պատուհանը ———

export const SEARCH_CHIPS = ["Քառասունք", "Ինչ հագնել", "Պահք", "Մոմ", "Մկրտություն", "Պսակ", "Տնօրհնեք"];
const PAGE = 20;

const daysUntil = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const whenLabel = (days: number) => (days === 0 ? "այսօր" : days === 1 ? "վաղը" : `${days} օրից`);

function readUrlQuery() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

/** Հասցեում ?q= (առանց նավարկության, որ էջը նորից չբեռնվի)։ */
function writeUrlQuery(value: string) {
  const url = new URL(window.location.href);
  if (value.trim()) url.searchParams.set("q", value); else url.searchParams.delete("q");
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

/** Էջի 🔍 կոճակի համար. `open()`-ը բացում է պատուհանը, `sheet`-ը դնել էջում։ ?q=-ով բացված էջը բացում է այն ինքը։ */
export function useChurchSearchSheet() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (readUrlQuery()) setOpen(true); }, []);
  const show = useCallback(() => { loadChurchIndex().catch(() => null); setOpen(true); }, []);
  const close = useCallback(() => setOpen(false), []);
  const openWith = useCallback((query: string) => { writeUrlQuery(query); show(); }, [show]);
  return { open: show, openWith, sheet: open ? <ChurchSearchSheet onClose={close} /> : null };
}

type Row = { key: string; href: string; hit?: FindHit; find?: string };

export function ChurchSearchSheet({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState(readUrlQuery);
  const [limit, setLimit] = useState(PAGE);
  const [active, setActive] = useState(-1);
  const { ready, failed, result, suggestion } = useChurchFind(query);
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const listId = useId();
  useScrollLock(true);

  // Հասցեն՝ դադարից հետո, մաքրելիս և փակելիս՝ միանգամից
  useEffect(() => {
    const timer = setTimeout(() => writeUrlQuery(query), query.trim() ? 300 : 0);
    return () => clearTimeout(timer);
  }, [query]);
  const close = useCallback(() => { writeUrlQuery(""); onClose(); }, [onClose]);
  useEffect(() => { setLimit(PAGE); setActive(-1); }, [query]);

  // Ոչինչ չգտած հարցումը (միայն բառը, անանուն) պահվում է, որ հետո ավելացնենք բառեր/բովանդակություն
  const empty = Boolean(result && !result.hits.length && !result.intent);
  useEffect(() => {
    if (!empty || query.trim().length < 2) return;
    const timer = setTimeout(() => {
      const body = new FormData();
      body.set("q", query.trim());
      fetch("/api/church-index", { method: "POST", body }).catch(() => null);
    }, 1500);
    return () => clearTimeout(timer);
  }, [empty, query]);

  // Focus-ը մնում է պատուհանում (Tab), փակվելիս վերադառնում է 🔍 կոճակին
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    input.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); return; }
      if (event.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>("button, a[href], input")).filter((item) => item.getClientRects().length > 0);
      const first = items[0], last = items.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [close]);

  const today = yerevanDay();
  const shown = result?.hits.slice(0, limit) ?? [];
  const rows: Row[] = [];
  if (result?.intent?.type === "feast") rows.push({ key: "feast", href: `/church/calendar#${result.intent.feast.day}` });
  if (result?.intent?.type === "situation") rows.push({ key: "situation", href: result.intent.hit.doc.href, hit: result.intent.hit });
  for (const hit of shown) rows.push({ key: hit.doc.href, href: hit.doc.href, hit });
  const total = (result?.hits.length ?? 0) + (result?.intent?.type === "situation" ? 1 : 0);

  const open = (row: Row) => { if (row.hit) rememberHit({ find: row.hit.find, href: row.href }); writeUrlQuery(""); onClose(); };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && rows.length) { event.preventDefault(); setActive((value) => Math.min(rows.length - 1, value + 1)); }
    else if (event.key === "ArrowUp" && rows.length) { event.preventDefault(); setActive((value) => Math.max(-1, value - 1)); }
    else if (event.key === "Enter") {
      event.preventDefault();
      const row = rows[active] ?? rows[0];
      if (row) { open(row); navigate(row.href); } else input.current?.blur();
    }
  };
  useEffect(() => {
    if (active < 0) return;
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  const chips = (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Հաճախ փնտրվող">
      {SEARCH_CHIPS.map((word) => (
        <li key={word}><button type="button" className="search-field min-h-11 cursor-pointer rounded-full px-4 text-base font-semibold text-gold-bright" onClick={() => { setQuery(word); input.current?.focus(); }}>{word}</button></li>
      ))}
    </ul>
  );
  const optionClass = (position: number) => `rounded-card ${active === position ? "bg-[rgb(217_181_111/16%)]" : ""}`;

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-center min-[720px]:items-start min-[720px]:p-6 min-[720px]:pt-[8vh]" role="dialog" aria-modal="true" aria-label="Որոնում «Կարգեր և վարքեր»-ում">
      <button type="button" className="absolute inset-0 hidden cursor-default border-0 bg-[rgb(20_10_24/40%)] p-0 min-[720px]:block" aria-label="Փակել" tabIndex={-1} onClick={close} />
      <div ref={panel} className="paper-sheet relative flex h-full w-full flex-col overflow-hidden min-[720px]:h-auto min-[720px]:max-h-[84vh] min-[720px]:max-w-[680px] min-[720px]:rounded-panel min-[720px]:border">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-edge p-3 pt-[calc(var(--tg-inset-top,0px)+12px)] pb-1 min-[720px]:pt-3">
          <form role="search" className="search-field flex min-h-12 min-w-0 flex-1 items-center gap-2.5 pr-1.5 pl-4" onSubmit={(event) => event.preventDefault()}>
            <Search aria-hidden="true" size={18} className="shrink-0 text-muted" />
            <label className="sr-only" htmlFor={`${listId}-input`}>Փնտրել կարգերում և վարքերում</label>
            <input ref={input} id={`${listId}-input`} className="min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-none placeholder:text-faint" type="search" enterKeyHint="search"
              autoComplete="off" autoCorrect="off" spellCheck={false} role="combobox" aria-expanded={rows.length > 0} aria-controls={listId} aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
              value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={onKeyDown} placeholder="Օրինակ՝ ինչ հագնել եկեղեցի" />
            {query ? <button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" onClick={() => { setQuery(""); input.current?.focus(); }} aria-label="Մաքրել"><X aria-hidden="true" size={17} /></button> : null}
          </form>
          <button type="button" className="min-h-11 shrink-0 cursor-pointer rounded-full border-0 bg-transparent px-3 text-base font-semibold text-gold-bright hover:text-ink" onClick={close}>Փակել</button>
          {/* Որտեղ ենք փնտրում և ելք դեպի ամբողջ կայքի որոնումը */}
          <p className="m-0 flex basis-full flex-wrap items-center gap-x-2 px-1 text-sm text-muted">
            <span>Փնտրում ենք «Կարգեր և վարքեր»-ում</span>
            <Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to={`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`} onClick={close}>Փնտրել ամբողջ կայքում →</Link>
          </p>
        </div>

        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto overscroll-contain p-3 pb-[calc(var(--tg-inset-bottom,0px)+16px)]" aria-live="polite">
          {!query.trim() ? (
            <section className="grid gap-2.5" aria-labelledby={`${listId}-chips`}>
              <h2 className="m-0 px-1 text-sm font-semibold text-muted" id={`${listId}-chips`}>Հաճախ փնտրում են</h2>
              {chips}
            </section>
          ) : failed && !ready ? (
            <p className="m-0 px-1 text-base text-ink">Որոնումը չբեռնվեց։ Ստուգեք կապը և փորձեք նորից։</p>
          ) : !result ? (
            <Searching />
          ) : !total && !result.intent ? (
            <SearchEmpty query={query} suggestion={suggestion} chips={chips} onPick={(value) => { setQuery(value); input.current?.focus(); }} onClose={close} />
          ) : (
            <>
              <h2 className="m-0 px-1 text-sm font-semibold text-muted">Գտնվեց՝ {total}</h2>{suggestion ? <SuggestLine suggestion={suggestion} onPick={(value) => { setQuery(value); input.current?.focus(); }} /> : null}
              <ul className="m-0 grid list-none gap-1 p-0" id={listId} role="listbox" aria-label="Արդյունքներ">
                {rows.map((row, position) => (
                  <li key={row.key} id={`${listId}-${position}`} role="option" aria-selected={active === position} className={optionClass(position)}>
                    {row.key === "feast" && result.intent?.type === "feast" ? (
                      <Link className="paper-card flex min-h-[64px] items-center gap-3 rounded-card px-4 py-3 text-inherit no-underline" to={row.href} onClick={() => open(row)}>
                        <CalendarDays aria-hidden="true" size={22} className="shrink-0 text-gold-bright" />
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <span className="text-sm font-semibold text-gold">Տոնացույց</span>
                          <strong className="font-noto text-lg leading-snug font-semibold text-ink">{result.intent.feast.title}</strong>
                          <span className="text-sm text-muted">{dayMonth(result.intent.feast.day)} · {whenLabel(daysUntil(today, result.intent.feast.day))}</span>
                        </span>
                        <ChevronRight className="shrink-0 text-gold" aria-hidden="true" size={18} />
                      </Link>
                    ) : row.hit ? (
                      <Link className={`flex min-h-[64px] items-start gap-3 rounded-card px-4 py-3 text-inherit no-underline ${row.key === "situation" ? "paper-card" : ""}`} to={row.href} onClick={() => open(row)}>
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <span className="text-sm font-semibold text-gold">{row.hit.doc.section}</span>
                          <strong className="font-noto text-[1.0625rem] leading-snug font-semibold text-ink"><MarkedAll text={row.hit.doc.title} marks={row.hit.titleMarks} /></strong>
                          {row.hit.snippet ? <span className="line-clamp-2 text-sm leading-snug text-muted"><MarkedAll text={row.hit.snippet} marks={row.hit.snippetMarks} /></span> : null}
                        </span>
                        <ChevronRight className="mt-6 shrink-0 text-faint" aria-hidden="true" size={18} />
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
              {result.hits.length > limit ? (
                <button type="button" className="search-field min-h-11 cursor-pointer justify-self-center rounded-full px-5 text-base font-semibold text-gold-bright" onClick={() => setLimit((value) => value + PAGE)}>
                  Ցույց տալ ավելին ({result.hits.length - limit})
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման պատուհանը (🔍) և useChurchFind հուկը. կանչում են /church էջերը և church-questions.tsx-ը։
