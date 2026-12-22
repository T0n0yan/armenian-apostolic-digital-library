import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { localDay } from "../utils/local-day";
import { DayEntries } from "./reading-calendar/day-entries";
import { MONTHS, MonthView, WeeksView } from "./reading-calendar/grid";

type Range = "month" | "3" | "6" | "12" | "all";
const RANGES: Array<{ value: Range; label: string }> = [
  { value: "month", label: "Ամիս" },
  { value: "3", label: "3 ամիս" },
  { value: "6", label: "6 ամիս" },
  { value: "12", label: "1 տարի" },
  { value: "all", label: "Սկզբից" },
];

/**
 * The reader's reading calendar: this month as a calendar page by default, or 3, 6, 12 months or
 * everything since the first reading day, with today's status and the current streak.
 */
/** Longer views only once the account is old enough for them to show more than emptiness. */
const RANGE_MIN_DAYS: Record<Range, number> = { month: 0, "3": 60, "6": 150, "12": 300, all: 60 };

export function ReadingCalendar({ days, joinedAt }: { days: Record<string, number>; joinedAt: string | null }) {
  const [today, setToday] = useState<string | null>(null);
  const [range, setRange] = useState<Range>("month");
  const [month, setMonth] = useState(() => new Date());
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => { const day = localDay(); setToday(day); setSelected(day); }, []);

  const { streak, inRange, weeks } = useMemo(() => {
    let run = 0;
    const cursor = new Date();
    if (!days[localDay(cursor)]) cursor.setDate(cursor.getDate() - 1);
    while (days[localDay(cursor)]) { run += 1; cursor.setDate(cursor.getDate() - 1); }
    const keys = Object.keys(days).sort();
    let from: string;
    if (range === "month") {
      from = localDay(new Date(month.getFullYear(), month.getMonth(), 1));
      const to = localDay(new Date(month.getFullYear(), month.getMonth() + 1, 0));
      return { streak: run, inRange: keys.filter((key) => key >= from && key <= to).length, weeks: 0 };
    }
    const since = new Date();
    if (range === "all") {
      const firstDay = joinedAt ? new Date(joinedAt) : keys[0] ? new Date(`${keys[0]}T12:00:00`) : new Date();
      from = localDay(firstDay);
      return { streak: run, inRange: keys.length, weeks: Math.max(4, Math.ceil((Date.now() - firstDay.getTime()) / (7 * 86_400_000)) + 1) };
    }
    since.setMonth(since.getMonth() - Number(range));
    from = localDay(since);
    return { streak: run, inRange: keys.filter((key) => key >= from).length, weeks: Math.ceil(Number(range) * 4.35) };
  }, [days, joinedAt, month, range]);

  const joined = joinedAt ? new Date(joinedAt) : null;
  const joinedDay = joined ? localDay(joined) : null;
  const ageDays = joined ? Math.max(0, Math.floor((Date.now() - joined.getTime()) / 86_400_000)) : 9999;
  const ranges = RANGES.filter((option) => ageDays >= RANGE_MIN_DAYS[option.value]);
  // Days since joining (today included) and how many of them had a reading.
  const sinceJoined = joinedDay ? Object.keys(days).filter((key) => key >= joinedDay).length : 0;
  const totalDays = ageDays + 1;
  const readToday = today ? Boolean(days[today]) : false;
  const isCurrentMonth = month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth();
  const shift = (by: number) => setMonth((value) => new Date(value.getFullYear(), value.getMonth() + by, 1));
  return (
    <section className="paper-panel grid gap-3 px-4 py-4" aria-label="Ընթերցանության օրացույց">
      <div className="flex items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <strong className="text-[0.9062rem] text-ink">{readToday ? "Այսօր կարդացել եք ✓" : "Այսօր դեռ չեք կարդացել"}</strong>
          <span className="text-[0.75rem] text-muted">{inRange} օր {range === "month" ? "այս ամսում" : range === "all" ? "ընդհանուր" : `վերջին ${range} ամսում`}</span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(217_181_111/40%)] bg-[rgb(217_181_111/12%)] px-3 py-1.5 text-[0.8125rem] font-bold text-gold-bright" title="Անընդմեջ օրեր">
          <Flame aria-hidden="true" size={15} /> {streak}
        </span>
      </div>
      {joined ? (
        <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 rounded-control bg-subtle px-3 py-2 text-[0.75rem] text-muted">
          <span>Գրանցվել եք՝ <strong className="font-semibold text-ink">{joined.getDate()} {MONTHS[joined.getMonth()].toLowerCase()} {joined.getFullYear()}</strong></span>
          <span>Կարդացել եք՝ <strong className="font-semibold text-[rgb(52_130_74)]">{sinceJoined} օր</strong></span>
          <span>Չեք կարդացել՝ <strong className="font-semibold text-ink">{Math.max(0, totalDays - sinceJoined)} օր</strong></span>
        </p>
      ) : null}
      {ranges.length > 1 ? (
      <div className="grid gap-1 rounded-control bg-subtle p-1" style={{ gridTemplateColumns: `repeat(${ranges.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label="Ժամանակահատված">
        {ranges.map((option) => (
          <button key={option.value} className={`min-h-8 cursor-pointer rounded-chip border-0 text-[0.7188rem] font-semibold ${range === option.value ? "chip-on text-gold-bright" : "bg-transparent text-muted"}`} type="button" role="radio" aria-checked={range === option.value} onClick={() => setRange(option.value)}>{option.label}</button>
        ))}
      </div>
      ) : null}
      {range === "month" ? (
        <>
          {/* Phones: the day's list under the calendar; tablets and computers: side by side. */}
          <div className="grid gap-3 min-[860px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] min-[860px]:items-start min-[860px]:gap-5">
            <div className="mx-auto grid w-full max-w-[460px] gap-2">
              <div className="flex items-center justify-between">
                <button className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-gold-bright" type="button" onClick={() => shift(-1)} aria-label="Նախորդ ամիս"><ChevronLeft aria-hidden="true" size={18} /></button>
                <strong className="text-[0.8438rem] text-ink">{MONTHS[month.getMonth()]} {month.getFullYear()}</strong>
                <button className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-gold-bright disabled:opacity-30" type="button" onClick={() => shift(1)} disabled={isCurrentMonth} aria-label="Հաջորդ ամիս"><ChevronRight aria-hidden="true" size={18} /></button>
              </div>
              <MonthView days={days} month={month} today={today} selected={selected} onSelect={setSelected} />
            </div>
            {selected ? <DayEntries day={selected} today={today} count={days[selected] ?? 0} /> : null}
          </div>
        </>
      ) : (
        <WeeksView days={days} weeks={weeks} />
      )}
      <p className="m-0 text-[0.7188rem] leading-snug text-faint">Օրը նշվում է, երբ նյութի էջում սեղմում եք «Կարդացել եմ», «Լսել եմ» կամ «Դիտել եմ», կամ պատասխանում եք հարցին։ Սեղմեք օրվա վրա՝ տեսնելու, թե ինչ եք կարդացել։</p>
    </section>
  );
}

// Ինչ է անում այս ֆայլը. ընթերցողի օրացույցը «Իմ անկյունում». ամիս կամ 3/6/12 ամիս, այսօրվա վիճակը և անընդմեջ օրերը։
// Մասերը՝ reading-calendar/ թղթապանակում։ Կանչում է app/routes/saved.tsx-ը։
