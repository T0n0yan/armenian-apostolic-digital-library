import { ArrowRight, Search, X } from "lucide-react";
import type { RefObject } from "react";

type Props = { query: string; onQuery: (query: string) => void; onSubmit: () => void; inputRef: RefObject<HTMLInputElement | null> };

/** Որոնման դաշտը՝ նույնը պատուհանում և /search էջում։ Առանց JS-ի սովորական ձև է։ */
export function SearchField({ query, onQuery, onSubmit, inputRef }: Props) {
  return (
    <form className="search-field min-w-0 flex-1 pr-[6px] pl-[14px]" action="/search" method="get" role="search" onSubmit={(event) => { event.preventDefault(); inputRef.current?.blur(); onSubmit(); }}>
      <Search aria-hidden="true" size={20} strokeWidth={1.9} className="shrink-0" />
      <input ref={inputRef} className="min-w-0 flex-1 border-0 bg-transparent text-[1rem] text-ink outline-none placeholder:text-faint" type="search" name="q" value={query} onChange={(event) => onQuery(event.target.value)}
        placeholder="Ի՞նչ ես փնտրում" aria-label="Որոնել ամբողջ կայքում" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={120} enterKeyHint="search" />
      {query ? <button type="button" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:text-gold-bright" aria-label="Մաքրել" onClick={() => { onQuery(""); inputRef.current?.focus({ preventScroll: true }); }}><X aria-hidden="true" size={17} /></button> : null}
      {query ? <button className="search-go" type="submit" aria-label="Որոնել"><ArrowRight aria-hidden="true" size={18} /></button> : null}
    </form>
  );
}

// Ինչ է անում այս ֆայլը. ընդհանուր որոնման դաշտը. կանչում են search-window.tsx-ը և routes/search.tsx-ը։
