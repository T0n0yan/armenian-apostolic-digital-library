import { CalendarDays, ChevronRight } from "lucide-react";
import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { dayMonth } from "../../utils/church-calendar";
import type { FindHit } from "../../utils/church-find-core";
import { yerevanDay } from "../../utils/liturgy";
import { SearchEmpty, SuggestLine } from "./search-empty";
import { useChurchFind } from "./search-hooks";
import { MarkedAll, rememberHit, Searching } from "./search-marks";

const SEARCH_CHIPS = ["Քառասունք", "Ինչ հագնել", "Պահք", "Մոմ", "Մկրտություն", "Պսակ", "Տնօրհնեք"];
const PAGE = 20;
type Row = { key: string; href: string; hit?: FindHit };

const daysUntil = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const whenLabel = (days: number) => (days === 0 ? "այսօր" : days === 1 ? "վաղը" : `${days} օրից`);

/**
 * Կարգերի որոնման ուղեղը՝ ցանկացած դաշտի համար։ `pick`՝ բառը դնել դաշտում, `done`՝ արդյունքը բացեցին կամ փակեցին։
 * Վերադարձնում է դաշտի ստեղները (↑ ↓ Enter), հասանելիության նշանները և արդյունքների տեսքը։
 */
export function useSearchResults(query: string, pick: (query: string) => void, done: () => void) {
  // Նոր հարցում՝ ցանկը նորից սկզբից
  const [place, setPlace] = useState({ query, limit: PAGE, active: -1 });
  const { limit, active } = place.query === query ? place : { limit: PAGE, active: -1 };
  const move = (next: Partial<{ limit: number; active: number }>) => setPlace({ query, limit, active, ...next });
  const { ready, failed, result, suggestion } = useChurchFind(query);
  const navigate = useNavigate();
  const listId = useId();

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
  useEffect(() => { if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, listId]);

  const intent = result?.intent;
  const rows: Row[] = [];
  if (intent?.type === "feast") rows.push({ key: "feast", href: `/church/calendar#${intent.feast.day}` });
  if (intent?.type === "situation") rows.push({ key: "situation", href: intent.hit.doc.href, hit: intent.hit });
  for (const hit of result?.hits.slice(0, limit) ?? []) rows.push({ key: hit.doc.href, href: hit.doc.href, hit });
  const total = (result?.hits.length ?? 0) + (intent?.type === "situation" ? 1 : 0);

  const open = (row: Row) => { if (row.hit) rememberHit({ find: row.hit.find, href: row.href }); done(); };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && rows.length) { event.preventDefault(); move({ active: Math.min(rows.length - 1, active + 1) }); }
    else if (event.key === "ArrowUp" && rows.length) { event.preventDefault(); move({ active: Math.max(-1, active - 1) }); }
    else if (event.key === "Enter") {
      event.preventDefault();
      const row = rows[active] ?? rows[0];
      if (row) { open(row); navigate(row.href); } else event.currentTarget.blur();
    }
  };

  const chips = <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Հաճախ փնտրվող">
    {SEARCH_CHIPS.map((word) => <li key={word}><button type="button" className="search-field min-h-11 cursor-pointer rounded-full px-4 text-base font-semibold text-gold-bright! shadow-none" onClick={() => pick(word)}>{word}</button></li>)}
  </ul>;

  let list: ReactNode;
  if (!query.trim()) list = <section className="grid gap-2.5" aria-labelledby={`${listId}-chips`}>
    <h2 className="m-0 px-1 text-sm font-semibold text-muted" id={`${listId}-chips`}>Հաճախ փնտրում են</h2>
    {chips}
  </section>;
  else if (failed && !ready) list = <p className="m-0 px-1 text-base text-ink">Որոնումը չբեռնվեց։ Ստուգեք կապը և փորձեք նորից։</p>;
  else if (!result) list = <Searching />;
  else if (!total && !intent) list = <SearchEmpty query={query} suggestion={suggestion} chips={chips} onPick={pick} onClose={done} />;
  else list = <>
    <h2 className="m-0 px-1 text-sm font-semibold text-muted">Գտնվեց՝ {total}</h2>{suggestion ? <SuggestLine suggestion={suggestion} onPick={pick} /> : null}
    <ul className="m-0 grid list-none gap-1 p-0" id={listId} role="listbox" aria-label="Արդյունքներ">
      {rows.map((row, position) => <li key={row.key} id={`${listId}-${position}`} role="option" aria-selected={active === position} className={`rounded-card ${active === position ? "bg-[rgb(217_181_111/16%)]" : ""}`}>
        {row.key === "feast" && intent?.type === "feast" ? <Feast day={intent.feast.day} title={intent.feast.title} href={row.href} onOpen={() => open(row)} />
          : row.hit ? <Hit hit={row.hit} href={row.href} strong={row.key === "situation"} onOpen={() => open(row)} /> : null}
      </li>)}
    </ul>
    {result.hits.length > limit ? <button type="button" className="search-field min-h-11 cursor-pointer justify-self-center rounded-full px-5 text-base font-semibold text-gold-bright!" onClick={() => move({ limit: limit + PAGE })}>
      Ցույց տալ ավելին ({result.hits.length - limit})
    </button> : null}
  </>;

  const field = { role: "combobox", "aria-expanded": rows.length > 0, "aria-controls": listId, "aria-autocomplete": "list", "aria-activedescendant": active >= 0 ? `${listId}-${active}` : undefined, onKeyDown } as const;
  return { field, list };
}

function Feast({ day, title, href, onOpen }: { day: string; title: string; href: string; onOpen: () => void }) {
  return <Link className="paper-card flex min-h-16 items-center gap-3 rounded-card px-4 py-3 text-inherit no-underline" to={href} onClick={onOpen}>
    <CalendarDays aria-hidden="true" size={22} className="shrink-0 text-gold-bright" />
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="text-sm font-semibold text-gold">Տոնացույց</span>
      <strong className="font-noto text-lg leading-snug font-semibold text-ink">{title}</strong>
      <span className="text-sm text-muted">{dayMonth(day)} · {whenLabel(daysUntil(yerevanDay(), day))}</span>
    </span>
    <ChevronRight className="shrink-0 text-gold" aria-hidden="true" size={18} />
  </Link>;
}

function Hit({ hit, href, strong, onOpen }: { hit: FindHit; href: string; strong: boolean; onOpen: () => void }) {
  return <Link className={`flex min-h-16 items-start gap-3 rounded-card px-4 py-3 text-inherit no-underline ${strong ? "paper-card" : ""}`} to={href} onClick={onOpen}>
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="text-sm font-semibold text-gold">{hit.doc.section}</span>
      <strong className="font-noto text-base leading-snug font-semibold text-ink"><MarkedAll text={hit.doc.title} marks={hit.titleMarks} /></strong>
      {hit.snippet ? <span className="line-clamp-2 text-sm leading-snug text-muted"><MarkedAll text={hit.snippet} marks={hit.snippetMarks} /></span> : null}
    </span>
    <ChevronRight className="mt-6 shrink-0 text-faint" aria-hidden="true" size={18} />
  </Link>;
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման արդյունքները և ստեղները. կանչում են պատուհանը (church-search.tsx) և դաշտը (church-v3/find.tsx)։
