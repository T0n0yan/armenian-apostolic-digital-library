// Տոնացույցը. տարվա անիվ, 12 ամիս իսկական օրացույցի տեսքով, ամսվա վրա սեղմելիս՝ մեծ ամիսը (տիրոջ խնդրանք, 2026-12-24)։
import { useContext, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { calendarMonths } from "../utils/calendar-days";
import { CalendarMonthView } from "./calendar-month";
import { CalendarWheel } from "./calendar-wheel";
import { CalendarYear } from "./calendar-year";
import { Shared } from "./topic";
import { EditLink } from "./topics";
import type { CalendarTopic } from "./types";
import "./calendar.css";

export type Show = "all" | "feasts" | "fasts" | "memory";
const SHOWS: [Show, string][] = [["all", "Բոլորը"], ["feasts", "Տոներ"], ["fasts", "Պահքեր"], ["memory", "Հիշատակ"]];

/** Ամսվա կամ տարվա հասցեն. «հետ» կոճակն էլ է աշխատում։ */
export const calendarLink = (year: number, month?: number) => `?year=${year}${month === undefined ? "" : `&month=${month + 1}`}`;

export function CalendarText({ topic: { year, today, feasts, periods, free } }: { topic: CalendarTopic }) {
  const [query] = useSearchParams();
  const [show, setShow] = useState<Show>("all");
  const next = useContext(Shared)?.extras.today.next ?? null;
  const months = useMemo(() => calendarMonths(year, feasts, periods, free), [year, feasts, periods, free]);
  const asked = Number(query.get("month"));
  const month = Number.isInteger(asked) && asked >= 1 && asked <= 12 ? months[asked - 1] : null;
  const arrow = (to: string, label: string, back: boolean) => <Link className="cal-arrow" to={to} replace preventScrollReset viewTransition aria-label={label}>
    {back ? <ChevronLeft aria-hidden="true" size={20} /> : <ChevronRight aria-hidden="true" size={20} />}</Link>;
  /** Նախորդ և հաջորդ ամիսը (տարվա սահմանն էլ է անցնում)։ */
  const beside = (index: number, by: -1 | 1) => calendarLink(year + (index + by < 0 ? -1 : index + by > 11 ? 1 : 0), (index + by + 12) % 12);
  return <div className="cal" data-show={show} data-month={month ? true : undefined}>
    <aside className="cal-side paper-card">
      <CalendarWheel year={year} months={months} periods={periods} today={today} next={next} open={month?.index ?? null} />
    </aside>
    <div className="cal-main">
      <div className="cal-bar">
        <div className="cal-when">
          {month ? arrow(beside(month.index, -1), "Նախորդ ամիսը", true) : arrow(calendarLink(year - 1), `${year - 1}`, true)}
          <h2 aria-live="polite">{month ? <>{month.name} <Link to={calendarLink(year)} preventScrollReset viewTransition aria-label={`${year}, ամբողջ տարին`}>{year}</Link></> : year}</h2>
          {month ? arrow(beside(month.index, 1), "Հաջորդ ամիսը", false) : arrow(calendarLink(year + 1), `${year + 1}`, false)}
        </div>
        <div className="cal-shows" role="group" aria-label="Ինչ ցույց տալ">
          {SHOWS.map(([key, label]) => <button key={key} type="button" data-kind={key} aria-pressed={key === show} onClick={() => setShow(key)}>{label}</button>)}
        </div>
      </div>
      {month ? <CalendarMonthView key={`${year}-${month.index}`} month={month} year={year} today={today.day} show={show} />
        : <CalendarYear year={year} months={months} periods={periods} today={today.day} show={show} />}
      <EditLink to={`/admin/calendar?year=${year}`} label="Ուղղել" />
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. /church/calendar էջը՝ անիվը, վերևի տողը (տարի, ամիս, ինչ ցույց տալ) և բացված տեսքը։ Տվյալները՝ content.server.ts, calendar։
