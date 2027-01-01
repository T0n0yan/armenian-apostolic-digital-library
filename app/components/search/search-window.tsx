import { ArrowLeft } from "lucide-react";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useBackToClose } from "../../hooks/use-back-to-close";
import { useDialogFocus } from "../../hooks/use-dialog-focus";
import { keepSearchState, useSearchWindow, type SearchState } from "../../hooks/use-search-window";
import { lockScroll } from "../../utils/scroll-lock";
import { Searching } from "../church/search-marks";
import { loadSearchBody } from "./open-search";
import type { SearchBodyProps } from "./search-body";
import { SearchField } from "./search-field";
import "./search.css";

// Ֆայլը չբեռնվեց (կապ չկա կամ կայքը նոր է թարմացվել)՝ էջը մնում է, միայն հուշում է երևում
const SearchBody = lazy(() => loadSearchBody().catch(() => ({ default: NotLoaded })));

function NotLoaded({ query }: SearchBodyProps) {
  return <section className="paper-card mt-4 grid justify-items-start gap-3 p-5">
    <p className="m-0 text-base text-ink">Որոնումը չբեռնվեց։ Ստուգեք կապը և փորձեք նորից։</p>
    <a className="search-chip" href={query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search"}>Փորձել նորից</a>
  </section>;
}

/** Ամբողջ կայքի որոնումը՝ ընթացիկ էջի վրա բացվող պատուհանով։ */
export function SearchWindow() {
  const { opened, close } = useSearchWindow();
  return opened ? createPortal(<Window key={opened.turn} start={opened} onClose={close} />, document.body) : null;
}

/** ↓ և ↑՝ արդյունքից արդյունք, վերևից ↑՝ դաշտ։ */
function stepRows(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("input[name=q], [data-find-row]")];
  const at = stops.indexOf(document.activeElement as HTMLElement);
  const next = stops[at + (event.key === "ArrowDown" ? 1 : -1)];
  if (at < 0 || !next) return;
  event.preventDefault();
  next.focus();
}

function Window({ start, onClose }: { start: SearchState & { resumed: boolean }; onClose: () => void }) {
  const [query, setQuery] = useState(start.query);
  const [group, setGroup] = useState(start.group);
  const [submitted, setSubmitted] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const unlock = useRef<() => void>(() => undefined);
  useBackToClose(onClose, start.resumed);
  useDialogFocus(panel, true, onClose);
  // Նոր բացվածում՝ միանգամից գրել. «հետ»-ով վերադարձածում ստեղնաշարը չի ծածկում արդյունքները
  useLayoutEffect(() => { if (!start.resumed) input.current?.focus({ preventScroll: true }); }, [start]);
  useEffect(() => { unlock.current = lockScroll(); return () => unlock.current(); }, []);
  useEffect(() => { keepSearchState({ query, group, scroll: start.scroll }); }, [query, group, start]);
  // Արդյունքները նկարվելուց հետո՝ նույն տեղը, որտեղից գնացել էր
  useEffect(() => {
    if (!start.scroll) return;
    const timers = [0, 80, 300].map((wait) => setTimeout(() => { if (scroller.current && scroller.current.scrollTop < start.scroll) scroller.current.scrollTop = start.scroll; }, wait));
    return () => timers.forEach(clearTimeout);
  }, [start]);
  const change = (next: string) => { setQuery(next); if (!next) setGroup(""); scroller.current?.scrollTo({ top: 0 }); };
  // Էջի ոլորումը բացվում է անցումից առաջ, որ «հետ»-ը գտնի նրա ճիշտ տեղը
  const leave = () => { keepSearchState({ query, group, scroll: scroller.current?.scrollTop ?? 0 }); unlock.current(); };

  return (
    <div ref={panel} className="search-window" data-search-window role="dialog" aria-modal="true" aria-label="Որոնում" tabIndex={-1} onKeyDown={stepRows}
      onTouchMove={() => { if (document.activeElement === input.current) input.current?.blur(); }}>
      <div className="search-window-top pt-[calc(var(--tg-inset-top,0px)+12px)] pb-3">
        <div className="search-column flex items-center gap-2">
          <button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-gold-bright hover:text-ink" onClick={onClose} aria-label="Փակել որոնումը"><ArrowLeft aria-hidden="true" size={19} /></button>
          <SearchField query={query} onQuery={change} onSubmit={() => setSubmitted((now) => now + 1)} inputRef={input} />
        </div>
      </div>
      <div ref={scroller} className="search-window-scroll" data-search-scroll>
        <div className="search-column pb-[calc(var(--tg-inset-bottom,0px)+env(safe-area-inset-bottom,0px)+40px)]">
          <Suspense fallback={<Searching />}><SearchBody query={query} onQuery={change} group={group} onGroup={setGroup} submitted={submitted} onLeave={leave} /></Suspense>
        </div>
      </div>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. որոնման պատուհանը ցանկացած էջի վրա. կանչում է components/site-extras.tsx-ը (root.tsx)։
