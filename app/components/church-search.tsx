import { Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { loadChurchIndex, readUrlQuery, writeUrlQuery } from "./church/search-hooks";
import { useSearchResults } from "./church/search-results";
import { useScrollLock } from "../utils/scroll-lock";
import { useVisibleHeight } from "../utils/visible-height";

export function useChurchSearchSheet() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (readUrlQuery()) setOpen(true); }, []);
  const show = useCallback(() => { loadChurchIndex().catch(() => null); setOpen(true); }, []);
  const close = useCallback(() => setOpen(false), []);
  const openWith = useCallback((query: string) => { writeUrlQuery(query); show(); }, [show]);
  return { open: show, openWith, sheet: open ? <ChurchSearchSheet onClose={close} /> : null };
}

function ChurchSearchSheet({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState(readUrlQuery);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useScrollLock(true);
  useVisibleHeight(panel);

  // Հասցեն՝ դադարից հետո, մաքրելիս և փակելիս՝ միանգամից
  useEffect(() => {
    const timer = setTimeout(() => writeUrlQuery(query), query.trim() ? 300 : 0);
    return () => clearTimeout(timer);
  }, [query]);
  const close = useCallback(() => { writeUrlQuery(""); onClose(); }, [onClose]);
  const pick = (value: string) => { setQuery(value); input.current?.focus(); };
  const { field, list } = useSearchResults(query, pick, close);

  // Focus-ը միանգամից դաշտում է (նույն հպումի մեջ, այլապես iPhone-ը ստեղնաշարը չի բացում), մնում է պատուհանում (Tab), փակվելիս վերադառնում է 🔍 կոճակին
  useLayoutEffect(() => {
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

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center p-2.5 pt-[calc(var(--tg-inset-top,0px)+10px)] min-[720px]:p-6 min-[720px]:pt-[8vh]" role="dialog" aria-modal="true" aria-label="Որոնում «Կարգեր և վարքեր»-ում">
      <button type="button" className="absolute inset-0 cursor-default border-0 bg-[rgb(20_10_24/40%)] p-0" aria-label="Փակել" tabIndex={-1} onClick={close} />
      <div ref={panel} className="paper-sheet search-popup relative flex w-full max-w-[680px] flex-col overflow-hidden rounded-panel border">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-edge p-3 pb-1">
          <form role="search" className="search-field flex min-h-12 min-w-0 flex-1 items-center gap-2.5 pr-1.5 pl-4" onSubmit={(event) => event.preventDefault()}>
            <Search aria-hidden="true" size={18} className="shrink-0 text-muted" />
            <label className="sr-only" htmlFor={`${id}-input`}>Փնտրել կարգերում և վարքերում</label>
            <input ref={input} id={`${id}-input`} className="min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-none placeholder:text-faint" type="search" enterKeyHint="search"
              autoComplete="off" autoCorrect="off" spellCheck={false} {...field}
              value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Օրինակ՝ ինչ հագնել եկեղեցի" />
            {query ? <button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" onClick={() => pick("")} aria-label="Մաքրել"><X aria-hidden="true" size={17} /></button> : null}
          </form>
          <button type="button" className="min-h-11 shrink-0 cursor-pointer rounded-full border-0 bg-transparent px-3 text-base font-semibold text-gold-bright hover:text-ink" onClick={close}>Փակել</button>
          {/* Որտեղ ենք փնտրում և ելք դեպի ամբողջ կայքի որոնումը */}
          <p className="m-0 flex basis-full flex-wrap items-center gap-x-2 px-1 text-sm text-muted">
            <span>Փնտրում ենք «Կարգեր և վարքեր»-ում</span>
            <Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to={`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`} onClick={close}>Փնտրել ամբողջ կայքում →</Link>
          </p>
        </div>

        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto overscroll-contain p-3" aria-live="polite">
          {list}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման պատուհանը (🔍) և useChurchSearchSheet-ը. կանչում են /church էջերը։
// Ինդեքսն ու հուկերը՝ church/search-hooks.ts, արդյունքները՝ church/search-results.tsx։
