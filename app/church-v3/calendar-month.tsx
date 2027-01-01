import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import type { CalendarDay, CalendarMonth } from "../utils/calendar-days";
import { dayNote } from "../utils/calendar-notes";
import { CALENDAR_KINDS, dayMonth, plainDayLabel, weekdayName } from "../utils/church-calendar";
import type { Show } from "./calendar";
import { dayMarks, dayWords, WEEK } from "./calendar-year";

function DayRow({ day, on, pick }: { day: CalendarDay; on: boolean; pick: () => void }) {
  return <li><button type="button" onClick={pick} aria-pressed={on} {...dayMarks(day, "all")}>
    <i aria-hidden="true">{day.date}</i>
    <span>{day.feasts.map((entry) => <span key={entry.title}><b>{entry.title}</b><small>{CALENDAR_KINDS[entry.kind].label}</small></span>)}</span>
  </button></li>;
}

/** Ընտրված օրը՝ լրիվ. տոները, պահքը, կամ պարզապես «Սովորական օր»։ */
function DayCard({ day }: { day: CalendarDay }) {
  const note = dayNote(day.day);
  return <div className="cal-day paper-card" aria-live="polite" {...dayMarks(day, "all")}>
    <i aria-hidden="true">{day.date}</i>
    <div>
      <small>{dayMonth(day.day)}, {weekdayName(day.day).toLocaleLowerCase("hy")}</small>
      {day.feasts.map((entry) => <p key={entry.title}><b>{entry.title}</b> <span>{CALENDAR_KINDS[entry.kind].label}</span></p>)}
      {day.feasts.length ? null : <p><b>{day.fast ? "Պահքի օր" : plainDayLabel(day.day)}</b></p>}
      {note ? <p>{note}</p> : null}
      {day.fast ? <p className="cal-fast">{day.long ? day.fast : `${day.fast}՝ շաբաթական պահք`}</p> : null}
    </div>
  </div>;
}

export function CalendarMonthView({ month, year, today, show }: { month: CalendarMonth; year: number; today: string; show: Show }) {
  const { hash } = useLocation();
  const find = (day: string) => month.days.find((item) => item.day === day)?.day ?? null;
  const [picked, setPicked] = useState(() => find(today));
  // Հղում կոնկրետ օրվան (/church/calendar?year=2026&month=4#2026-04-05)
  useEffect(() => { const day = find(hash.slice(1)); if (day) setPicked(day); }, [hash]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = month.days.find((day) => day.day === picked);
  const busy = month.days.filter((day) => dayMarks(day, show)["data-mark"]);
  return <>
    <div className="cal-month paper-card" role="group" aria-label={`${month.name} ${year}`}>
      {WEEK.map((name) => <span key={name} className="cal-week" aria-hidden="true">{name}</span>)}
      {month.days.map((day, index) => <button key={day.day} id={day.day} type="button" style={index ? undefined : { gridColumnStart: month.lead + 1 }}
        aria-label={dayWords(day)} aria-pressed={day.day === picked} data-today={day.day === today || undefined} {...dayMarks(day, show)} onClick={() => setPicked(day.day)}>
        <b>{day.date}</b>
        {dayMarks(day, show)["data-mark"] ? <span>{day.feasts.map((entry) => entry.title).join(", ")}</span> : null}
      </button>)}
    </div>
    {chosen ? <DayCard day={chosen} /> : null}
    {busy.length ? <ul className="cal-agenda paper-card">{busy.map((day) => <DayRow key={day.day} day={day} on={day.day === picked} pick={() => setPicked(day.day)} />)}</ul> : null}
  </>;
}

// Ինչ է անում այս ֆայլը. մեկ ամիսը մեծ ցանցով, ընտրված օրը և ամսվա տոների ցանկը. կանչում է calendar.tsx-ը։
