// Պատարագամատույցի որոնման պատուհանը. ամեն տառից հետո արդյունքները միանգամից (առանց սերվերի)։
import { Search, X } from "lucide-react";
import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { BookRow, Landmark } from "../utils/patarag-book";
import { buildSearchIndex, searchBook, type SearchField, speakerOf } from "../utils/patarag-search";
import { useVisibleHeight } from "../utils/visible-height";

/** Արագ ընտրություններ, երբ դեռ ոչինչ գրված չէ։ */
const QUICK = ["Հայր մեր", "Հավատամք", "Սուրբ, Սուրբ, Սուրբ", "Ողջույն", "Խորհուրդ խորին", "Տեր ողորմյա", "Հաղորդություն", "Ավետարան"];

export type SearchPick = { row: number; field: SearchField };

export function PataragSearch({ open, onClose, rows, landmarks, partOf, onPick }: {
  open: boolean; onClose: () => void; rows: BookRow[]; landmarks: Landmark[];
  /** Տողի տեղը՝ «Մաս · պահ» */
  partOf: (row: number) => string;
  onPick: (pick: SearchPick) => void;
}) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useVisibleHeight(panel, open);
  // Ինդեքսը՝ առաջին բացելիս (մոտ 5 մվ), հետո՝ միայն գիրքը փոխվելիս (խմբագրիչ)
  const index = useMemo(() => (open ? buildSearchIndex(rows, landmarks) : null), [open, rows, landmarks]);
  const hits = useMemo(() => (index ? searchBook(index, deferred) : []), [index, deferred]);

  // Focus-ը միանգամից դաշտում է՝ նույն հպումի մեջ, այլապես iPhone-ը ստեղնաշարը չի բացում
  useLayoutEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    input.current?.focus({ preventScroll: true });
    input.current?.select();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  if (!open) return null;
  const empty = !deferred.trim();
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-[rgb(20_10_24/40%)] p-2.5 pt-[calc(var(--tg-inset-top,0px)+10px)] min-[720px]:p-6 min-[720px]:pt-[8vh]" role="dialog" aria-modal="true" aria-label="Որոնել Պատարագամատույցում"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {/* Փոքր պատուհան՝ պարունակության չափով, բայց ոչ ավելի, քան ստեղնաշարից վերև մնացած տեղը */}
      <div ref={panel} className="paper-sheet flex max-h-[min(84dvh,calc(var(--visible,100dvh)-var(--tg-inset-top,0px)-20px))] w-full max-w-[680px] flex-col overflow-hidden rounded-panel border transition duration-200 ease-out starting:-translate-y-2 starting:opacity-0">
        <div className="flex items-center gap-2 border-b border-edge p-2.5">
          <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-button border border-edge bg-subtle px-3 focus-within:border-gold has-[input:focus-visible]:outline-none!">
            <Search aria-hidden="true" size={18} className="shrink-0 text-gold-bright" />
            <input ref={input} className="min-w-0 flex-1 border-0 bg-transparent text-[1rem] text-ink focus-visible:outline-none! placeholder:text-faint" type="search" inputMode="search" enterKeyHint="search"
              autoComplete="off" autoCorrect="off" spellCheck={false} lang="hy" placeholder="Որոնել. ողջույն, voghjuyn, Хайр мер…" value={query} onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter" && hits[0]) onPick({ row: hits[0].row, field: hits[0].field }); }} aria-label="Որոնել" />
            {query ? <button type="button" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted" onClick={() => { setQuery(""); input.current?.focus(); }} aria-label="Մաքրել"><X aria-hidden="true" size={16} /></button> : null}
          </label>
          <button type="button" className="min-h-11 shrink-0 cursor-pointer rounded-button border-0 bg-transparent px-2 text-[0.875rem] font-semibold text-gold-bright" onClick={onClose}>Փակել</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5 pb-3">
          {empty ? (
            <div className="grid gap-3 p-1">
              <p className="m-0 text-[0.8438rem] leading-snug text-muted">Գրեք ցանկացած բառ՝ հայատառ, լատինատառ կամ ռուսատառ, գրաբար կամ աշխարհաբար ուղղագրությամբ։ Բավական է բառի սկիզբը։</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK.map((word) => <button key={word} type="button" className="min-h-9 cursor-pointer rounded-chip border border-edge bg-subtle px-3 text-[0.8438rem] font-semibold text-ink" onClick={() => setQuery(word)}>{word}</button>)}
              </div>
            </div>
          ) : hits.length ? (
            <ol className="m-0 grid list-none gap-1 p-0" aria-label={`${hits.length} արդյունք`}>
              {hits.map((hit) => {
                const row = rows[hit.row];
                const speaker = speakerOf(row);
                return (
                  <li key={hit.row}>
                    <button type="button" className="grid w-full cursor-pointer gap-0.5 rounded-button border-0 bg-transparent px-3 py-2.5 text-left hover:bg-subtle focus-visible:bg-subtle" onClick={() => onPick({ row: hit.row, field: hit.field })}>
                      <span className="text-[0.75rem] font-semibold text-gold">{partOf(hit.row)}{hit.field === "a" ? " · աշխարհաբար" : ""}</span>
                      <span className="font-book text-[0.9688rem] leading-snug text-ink" lang="hy">
                        {speaker ? <span className="mr-1.5 font-sans text-[0.8125rem] font-semibold text-gold-bright">{speaker}</span> : null}
                        {hit.cutStart ? "… " : ""}
                        {hit.words.map((word, at) => <span key={at}>{at ? " " : ""}{word.hit ? <mark className="rounded-sm bg-[rgb(217_181_111/38%)] px-0.5 text-ink">{word.t}</mark> : word.t}</span>)}
                        {hit.cutEnd ? " …" : ""}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="m-0 p-2 text-[0.875rem] leading-snug text-muted">Ոչինչ չգտնվեց։ Փորձեք ավելի կարճ՝ միայն բառի սկիզբը, կամ մեկ այլ բառ։</p>
          )}
        </div>
      </div>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. Պատարագամատույցի որոնման պատուհանը. կանչում է routes/patarag.tsx-ը։
