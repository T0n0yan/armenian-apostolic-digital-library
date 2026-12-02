import { ChevronRight, LoaderCircle, Search, X } from "lucide-react";
import { forwardRef, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { EtiquetteHit, TextMark } from "../utils/etiquette-search";
import { rememberFind } from "../utils/find-flash";
import { card, groupTitle } from "./etiquette-ui";
import { ASK_URL } from "../utils/questions";

/**
 * «Կարգեր և վարքեր»-ի որոնման դաշտը (հարցումը՝ ?q=)։ Գրելիս տեքստը տեղական վիճակ է, հասցեն թարմանում է
 * միայն դադարից հետո. առաջ ամեն տառը նոր նավարկություն էր (էջի loader + որոնում ամեն տառի հետ)։
 */
export const ChurchSearchField = forwardRef<HTMLInputElement, { placeholder?: string }>(function ChurchSearchField({ placeholder = "Օրինակ՝ քառասունք, գլխաշոր, մոմ" }, ref) {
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
        value={value} onChange={(event) => change(event.target.value)} placeholder={placeholder} />
      {value ? <button type="button" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" onClick={() => change("")} aria-label="Մաքրել"><X aria-hidden="true" size={17} /></button> : null}
    </form>
  );
});

/** Որոնումը սերվերում է (ուղեցույցները բազայում են)։ `query`՝ որ հարցման պատասխանն է։ */
export type ChurchSearchResult = { query: string; hits: EtiquetteHit[]; corrected?: string | null; similar?: string[] };

export function useChurchSearch(query: string, limit = 20, record = false) {
  const result = useChurchSearchResult(query, limit, record);
  return result && result.query === query ? result.hits : null;
}

/**
 * Արդյունքները և «Գուցե նկատի ունեիք…»։ Նախորդ պատասխանը մնում է, մինչև նորը գա (որ էջը չցատկի).
 * `result.query !== query`՝ դեռ փնտրում է։
 */
export function useChurchSearchResult(query: string, limit = 20, record = false) {
  const [result, setResult] = useState<ChurchSearchResult | null>(null);
  useEffect(() => {
    if (!query.trim()) { setResult({ query, hits: [] }); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/church-search?q=${encodeURIComponent(query)}&limit=${limit}${record ? "&record=1" : ""}`, { signal: controller.signal })
        .then((response) => response.json() as Promise<Omit<ChurchSearchResult, "query">>)
        .then((data) => setResult({ ...data, query }))
        .catch(() => { if (!controller.signal.aborted) setResult({ query, hits: [] }); });
    }, record ? 150 : 120);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, limit, record]);
  return result;
}

/** Տեքստ՝ գտնված մասը ընդգծված (նույն ոճը, ինչ գլխավոր որոնման արդյունքներում)։ */
export function Marked({ text, mark }: { text: string; mark?: TextMark }) {
  if (!mark || mark[1] <= mark[0]) return <>{text}</>;
  return <>{text.slice(0, mark[0])}<mark className="rounded-[4px] bg-[rgb(240_196_88/38%)] px-[2px] py-[1px] text-inherit shadow-[0_0_0_1px_rgb(240_196_88/16%)] [box-decoration-break:clone]">{text.slice(mark[0], mark[1])}</mark>{text.slice(mark[1])}</>;
}

/** Հղման սեղմումից հետո բացված էջում գտնված բառը մի պահ վառվում է (utils/find-flash.ts)։ */
export function rememberHit(hit: EtiquetteHit) {
  if (hit.find) rememberFind(hit.find, hit.href.split("#")[0]);
}

/** Պտտվող նշան՝ «փնտրում ենք»։ */
export function Searching() {
  return (
    <p className="m-0 flex items-center gap-2 px-1 text-[13px] text-muted" role="status">
      <LoaderCircle aria-hidden="true" size={16} className="animate-search-spin text-gold" /> Փնտրում ենք…
    </p>
  );
}

export function ChurchSearchResults({ query }: { query: string }) {
  const result = useChurchSearchResult(query, 20, true);
  const [, setParams] = useSearchParams();
  // Առաջին պատասխանից առաջ կամ նախորդ «ոչինչ»-ի փոխարեն՝ միայն բեռնման նշանը
  const stale = !result || result.query !== query;
  if (!result || (stale && !result.hits.length)) return <div className="mt-5"><Searching /></div>;
  const { hits, corrected, similar = [] } = result;
  const search = (word: string) => setParams({ q: word }, { replace: true, preventScrollReset: true });
  return (
    <section className={`mt-5 grid gap-2 transition-opacity ${stale ? "opacity-60" : ""}`} aria-live="polite" aria-busy={stale} aria-labelledby="church-found">
      {stale ? <Searching /> : null}
      {corrected && !stale ? (
        <p className="m-0 px-1 text-[13.5px] leading-relaxed text-muted">
          Ցույց ենք տալիս «<strong className="text-ink">{corrected}</strong>»-ի արդյունքները։ «{query}» ոչինչ չգտնվեց։
        </p>
      ) : null}
      <h2 className={groupTitle} id="church-found">{hits.length ? `Գտնվեց՝ ${hits.length}` : "Ոչինչ չգտնվեց"}</h2>
      {hits.length ? (
        <ul className={`${card} m-0 list-none p-0`}>
          {hits.map((hit, index) => (
            <li key={hit.href} className={index ? "border-t border-[rgb(150_110_50/14%)]" : ""}>
              <Link className="flex items-start gap-3.5 px-4 py-3 text-inherit no-underline" to={hit.href} onClick={() => rememberHit(hit)}>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-[11.5px] font-semibold text-gold">{hit.topic}</span>
                  <strong className="font-noto text-[15.5px] leading-snug font-semibold text-ink"><Marked text={hit.title} mark={hit.titleMark} /></strong>
                  <span className="line-clamp-2 text-[13px] leading-snug text-muted"><Marked text={hit.text} mark={hit.textMark} /></span>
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
