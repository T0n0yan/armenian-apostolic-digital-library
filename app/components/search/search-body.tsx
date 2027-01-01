import { CalendarRange } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { rememberFind } from "../../utils/find-flash";
import { keepRecentSearch } from "../../utils/recent-searches";
import { PLACES_GROUP, type FindRow } from "../../utils/site-find";
import { Searching } from "../church/search-marks";
import { SearchDates } from "./search-dates";
import { BestCard, SearchRow } from "./search-row";
import { SearchStart } from "./search-start";
import { useSiteFind, type Dates, type ServerFound } from "./use-site-find";
import "./search.css";

const PAGE = 30;
/** «Բոլորը»-ում սրբավայրերից՝ միայն առաջինները, մնացածը՝ իրենց կոճակի տակ։ */
const PLACES_IN_ALL = 3;

export type SearchBodyProps = {
  query: string; onQuery: (query: string) => void;
  /** Ընտրված խումբը («Աղոթքներ»). դատարկ՝ բոլորը։ */
  group: string; onGroup: (group: string) => void;
  /** Քանի անգամ է սեղմվել Enter կամ «Որոնել»։ */
  submitted: number;
  /** Մարդը բացում է արդյունքը՝ էջի փոխվելուց անմիջապես առաջ։ */
  onLeave?: () => void;
  server?: ServerFound | null;
};

/** Դաշտի տակի ամբողջ մասը՝ սկզբի տեսքը կամ արդյունքները։ */
export default function SearchBody({ query: typed, onQuery, group, onGroup, submitted, onLeave, server }: SearchBodyProps) {
  const [dates, setDates] = useState<Dates | null>(null);
  const { query, result, help } = useSiteFind(typed, dates ?? { from: "", to: "" }, server);
  const [more, setMore] = useState({ of: "", limit: PAGE });
  const leave = () => onLeave?.();
  // Enter՝ որոնումը հիշվում է, լատինատառ գրածը դառնում է հայերեն (տիրոջ որոշում, 2026-11-25)
  const armenian = query === typed.trim() ? help.armenian : "";
  const [answered, setAnswered] = useState(submitted);
  useEffect(() => {
    if (submitted === answered || query !== typed.trim()) return;
    setAnswered(submitted);
    keepRecentSearch(armenian || query);
    if (armenian) onQuery(armenian);
  }, [submitted, answered, armenian, query, typed, onQuery]);
  if (!typed.trim()) return <SearchStart onPick={onQuery} onLeave={leave} />;

  const open = (row: FindRow) => {
    keepRecentSearch(help.armenian || query);
    if (row.find) rememberFind(row.find, row.href.split(/[?#]/u)[0]);
    leave();
  };
  const groups = result?.groups ?? [];
  const chosen = groups.includes(group) ? group : "";
  const inGroup = (row: FindRow) => !chosen || row.group === chosen;
  const best = result?.best && inGroup(result.best) ? result.best : null;
  let places = 0;
  const rows = (result?.rows ?? []).filter((row) => inGroup(row) && (chosen || row.group !== PLACES_GROUP || ++places <= PLACES_IN_ALL));
  const key = `${query}|${chosen}`;
  const limit = more.of === key ? more.limit : PAGE;
  const total = rows.length + (best ? 1 : 0);

  return <>
    <p className="sr-only" role="status">{result ? `Գտնվեց՝ ${total}` : "Փնտրում ենք…"}</p>
    {best ? <BestCard row={best} onOpen={open} /> : null}
    {groups.length > 1 || total > 1 || dates ? (
      <div className="search-chips no-scrollbar" role="group" aria-label="Զտել արդյունքները">
        {["", ...(groups.length > 1 ? groups : [])].map((name) => <button key={name} type="button" className="search-chip" aria-pressed={chosen === name} onClick={() => onGroup(name)}>{name || "Բոլորը"}</button>)}
        <button type="button" className="search-chip" aria-pressed={Boolean(dates)} aria-label="Զտել ամսաթվով" title="Ամսաթիվ" onClick={() => setDates(dates ? null : { from: "", to: "" })}><CalendarRange aria-hidden="true" size={17} /></button>
      </div>
    ) : null}
    {dates ? <SearchDates dates={dates} onDates={setDates} /> : null}
    {!result ? <div className="mt-5"><Searching /></div> : rows.length ? (
      <ul className="search-list paper-card mt-3" aria-label="Որոնման արդյունքներ">
        {rows.slice(0, limit).map((row) => <li key={row.key}><SearchRow row={row} onOpen={open} /></li>)}
      </ul>
    ) : total ? null : <Nothing query={query} dated={Boolean(dates?.from || dates?.to)} />}
    {rows.length > limit ? <button type="button" className="search-chip mx-auto mt-3" onClick={() => setMore({ of: key, limit: limit + PAGE })}>Ցույց տալ ավելին</button> : null}
    {chosen === PLACES_GROUP ? <Link className="search-chip mx-auto mt-3" to={`/places?q=${encodeURIComponent(query)}`} onClick={leave}>Բոլորը քարտեզում</Link> : null}
    {result && total < 4 && help.words.length ? (
      <section className="mt-5 grid gap-2.5" aria-labelledby="search-similar">
        <h2 className="m-0 px-1 text-sm font-semibold text-gold" id="search-similar">Գուցե նկատի ունեիք</h2>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">{help.words.map((word) => <li key={word}><button type="button" className="search-chip" onClick={() => onQuery(word)}>{word}</button></li>)}</ul>
      </section>
    ) : null}
  </>;
}

function Nothing({ query, dated }: { query: string; dated: boolean }) {
  return (
    <section className="paper-card mt-4 grid gap-1.5 p-5">
      <h2 className="m-0 text-[1rem] leading-snug text-ink">«{query}»-ի համար ոչինչ չգտնվեց</h2>
      <p className="m-0 text-[0.875rem] leading-relaxed text-muted">{dated ? "Այդ օրերին այսպիսի նյութ չկա։ Փոխեք ամսաթիվը կամ անջատեք օրացույցի կոճակը։" : "Փորձեք ավելի կարճ բառ կամ նույն միտքը ուրիշ բառերով։"}</p>
    </section>
  );
}

// Ինչ է անում այս ֆայլը. որոնման արդյունքների տեսքը (մեծ քարտ, զտիչներ, մեկ ցուցակ). կանչում են search-window.tsx-ը և routes/search.tsx-ը։
