import { ChevronRight, Search, X } from "lucide-react";
import { forwardRef, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { EtiquetteHit } from "../utils/etiquette-search";
import { card, groupTitle } from "./etiquette-ui";
import { ASK_URL } from "../utils/questions";

/**
 * «Կարգեր և վարքեր»-ի որոնման դաշտը (հարցումը՝ ?q=)։ Գրելիս տեքստը տեղական վիճակ է, հասցեն թարմանում է
 * միայն դադարից հետո. առաջ ամեն տառը նոր նավարկություն էր (էջի loader + որոնում ամեն տառի հետ)։
 */
export const ChurchSearchField = forwardRef<HTMLInputElement>(function ChurchSearchField(_, ref) {
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [value, setValue] = useState(urlQuery);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Հասցեն փոխվեց դրսից (հետ կոճակ, «Գուցե…» հղում)՝ դաշտը նույնը
  useEffect(() => { setValue(urlQuery); }, [urlQuery]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const commit = (next: string) => {
    clearTimeout(timer.current);
    if (next.trim() === urlQuery.trim()) return;
    setParams(next.trim() ? { q: next } : {}, { replace: true, preventScrollReset: true });
  };
  const change = (next: string) => {
    setValue(next);
    clearTimeout(timer.current);
    // Մաքրելիս՝ միանգամից, գրելիս՝ դադարից հետո
    if (!next.trim()) commit(next); else timer.current = setTimeout(() => commit(next), 350);
  };
  return (
    <form role="search" className="search-field mt-5 flex min-h-[52px] items-center gap-2.5 pr-2 pl-4" onSubmit={(event) => { event.preventDefault(); commit(value); (document.activeElement as HTMLElement | null)?.blur(); }}>
      <Search aria-hidden="true" size={18} className="shrink-0 text-muted" />
      <label className="sr-only" htmlFor="church-search-input">Փնտրել կարգերում և վարքերում</label>
      <input ref={ref} id="church-search-input" className="min-w-0 flex-1 border-0 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint" type="search" enterKeyHint="search"
        autoComplete="off" autoCorrect="off" spellCheck={false}
        value={value} onChange={(event) => change(event.target.value)} placeholder="Օրինակ՝ քառասունք, գլխաշոր, մոմ" />
      {value ? <button type="button" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" onClick={() => change("")} aria-label="Մաքրել"><X aria-hidden="true" size={17} /></button> : null}
    </form>
  );
});

/** Արդյունքները՝ բոլոր ենթաբաժիններից։ */
/** Որոնումը սերվերում է (ուղեցույցները բազայում են)։ null՝ դեռ բեռնվում է։ */
export type ChurchSearchResult = { hits: EtiquetteHit[]; corrected?: string | null; similar?: string[] };

export function useChurchSearch(query: string, limit = 20, record = false) {
  return useChurchSearchResult(query, limit, record)?.hits ?? null;
}

/** Արդյունքները և «Գուցե նկատի ունեիք…» (null՝ դեռ բեռնվում է)։ */
export function useChurchSearchResult(query: string, limit = 20, record = false) {
  const [result, setResult] = useState<ChurchSearchResult | null>(null);
  const setHits = (hits: EtiquetteHit[]) => setResult({ hits });
  useEffect(() => {
    if (!query.trim()) { setHits([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/church-search?q=${encodeURIComponent(query)}&limit=${limit}${record ? "&record=1" : ""}`, { signal: controller.signal })
        .then((response) => response.json() as Promise<ChurchSearchResult>)
        .then((data) => setResult(data))
        .catch(() => { if (!controller.signal.aborted) setHits([]); });
    }, record ? 300 : 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, limit, record]);
  return result;
}

export function ChurchSearchResults({ query }: { query: string }) {
  const result = useChurchSearchResult(query, 20, true);
  const [, setParams] = useSearchParams();
  if (!result) return <p className="mt-5 mb-0 px-1 text-[13px] text-muted" aria-live="polite">Փնտրում ենք…</p>;
  const { hits, corrected, similar = [] } = result;
  const search = (word: string) => setParams({ q: word }, { replace: true, preventScrollReset: true });
  return (
    <section className="mt-5 grid gap-2" aria-live="polite" aria-labelledby="church-found">
      {corrected ? (
        <p className="m-0 px-1 text-[13.5px] leading-relaxed text-muted">
          Ցույց ենք տալիս «<strong className="text-ink">{corrected}</strong>»-ի արդյունքները։ «{query}» ոչինչ չգտնվեց։
        </p>
      ) : null}
      <h2 className={groupTitle} id="church-found">{hits.length ? `Գտնվեց՝ ${hits.length}` : "Ոչինչ չգտնվեց"}</h2>
      {hits.length ? (
        <ul className={`${card} m-0 list-none p-0`}>
          {hits.map((hit, index) => (
            <li key={hit.href} className={index ? "border-t border-[rgb(150_110_50/14%)]" : ""}>
              <Link className="flex items-start gap-3.5 px-4 py-3 text-inherit no-underline" to={hit.href}>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-[11.5px] font-semibold text-gold">{hit.topic}</span>
                  <strong className="font-noto text-[15.5px] leading-snug font-semibold text-ink">{hit.title}</strong>
                  <span className="line-clamp-2 text-[13px] leading-snug text-muted">{hit.text}</span>
                </span>
                <ChevronRight className="mt-6 shrink-0 text-faint" aria-hidden="true" size={18} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid gap-2">
        {similar.length ? (
          <p className="m-0 flex flex-wrap items-center gap-2 px-1 text-[13.5px] text-muted">
            Գուցե նկատի ունեիք՝
            {similar.map((word) => <button key={word} type="button" className="search-field cursor-pointer rounded-full px-3 py-1 text-[14px] font-semibold text-gold-bright" onClick={() => search(word)}>{word}</button>)}
          </p>
        ) : null}
        <p className={`${card} m-0 px-4 py-4 text-[14px] leading-relaxed text-ink`}>
          Չգտա՞ք։ <a className="font-semibold text-gold-bright" href={ASK_URL} target="_blank" rel="noreferrer">Հարցրեք մեզ Telegram-ով</a>, և պատասխանը կավելացնենք։
        </p>
        </div>
      )}
    </section>
  );
}
