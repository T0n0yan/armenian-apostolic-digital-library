import { BookOpenCheck, CircleHelp, Flame, Headphones, LoaderCircle, MonitorPlay } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { materialPath } from "../../utils/material-path";
import { MONTHS } from "./grid";

type Entry = { materialId: string; kind: "read" | "listen" | "watch" | "quiz"; title: string; categoryName: string | null };
const ENTRY_TEXT: Record<Entry["kind"], { verb: string; icon: typeof Flame }> = {
  read: { verb: "Կարդացել եք", icon: BookOpenCheck },
  listen: { verb: "Լսել եք", icon: Headphones },
  watch: { verb: "Դիտել եք", icon: MonitorPlay },
  quiz: { verb: "Պատասխանել եք", icon: CircleHelp },
};

function dayTitle(day: string, today: string | null) {
  if (day === today) return "Այսօր";
  const [year, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS[month - 1].toLowerCase()}${year !== new Date().getFullYear() ? ` ${year}` : ""}`;
}

/** What the reader read, listened to or watched on the chosen day. */
export function DayEntries({ day, today, count }: { day: string; today: string | null; count: number }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  useEffect(() => {
    let active = true;
    setEntries(null);
    fetch(`/api/reading-log?day=${day}`, { headers: { accept: "application/json" } })
      .then((response) => response.ok ? response.json() as Promise<{ entries: Entry[] }> : { entries: [] })
      .then((data) => { if (active) setEntries(data.entries); })
      .catch(() => { if (active) setEntries([]); });
    return () => { active = false; };
  }, [day, count]);
  return (
    <div className="grid content-start gap-2 rounded-button bg-subtle p-3">
      <strong className="px-1 text-[0.8125rem] text-ink">{dayTitle(day, today)}</strong>
      {entries === null ? (
        <span className="flex items-center gap-2 px-1 py-2 text-[0.7812rem] text-muted"><LoaderCircle className="animate-search-spin" aria-hidden="true" size={15} /> Բեռնվում է…</span>
      ) : entries.length === 0 ? (
        <span className="px-1 py-1 text-[0.7812rem] leading-snug text-muted">Այս օրը նշված նյութ չկա։ Նյութի էջում սեղմեք «Կարդացել եմ», «Լսել եմ» կամ «Դիտել եմ»։</span>
      ) : (
        <ul className="m-0 grid list-none gap-1 p-0">
          {entries.map((entry) => {
            const { verb, icon: Icon } = ENTRY_TEXT[entry.kind];
            return (
              <li key={entry.materialId}>
                <Link className="grid grid-cols-[30px_1fr] items-center gap-2.5 rounded-control px-1.5 py-1.5 text-inherit no-underline hover:bg-surface-strong" to={materialPath(entry.materialId, entry.categoryName, { title: entry.title })}>
                  <span className="grid size-[30px] place-items-center rounded-full bg-[rgb(217_181_111/14%)] text-gold-bright"><Icon aria-hidden="true" size={15} /></span>
                  <span className="grid min-w-0">
                    <span className="text-[0.6875rem] font-semibold text-muted">{verb}{entry.categoryName ? ` · ${entry.categoryName}` : ""}</span>
                    <strong className="truncate text-[0.8125rem] text-ink">{entry.title}</strong>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Ինչ է անում այս ֆայլը. ընտրված օրվա ցանկը. ինչ է կարդացել, լսել, դիտել կամ պատասխանել ընթերցողը (/api/reading-log)։
// Կանչում է reading-calendar.tsx-ը։
