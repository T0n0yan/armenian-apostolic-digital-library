import { Link } from "react-router";
import type { CalendarDay, CalendarMonth } from "../utils/calendar-days";
import { dayMonth, weekdayName, type FastPeriod } from "../utils/church-calendar";
import { calendarLink, type Show } from "./calendar";

export const WEEK = ["Երկ", "Երք", "Չրք", "Հնգ", "Ուրբ", "Շբթ", "Կիր"];

/** Օրվա նշանները CSS-ի համար. ընտրված բաժնից դուրս օրերը չեն նշվում։ */
export function dayMarks({ mark, fast, long }: CalendarDay, show: Show) {
  const seen = show === "all" || (show === "feasts" && mark !== "memorial") || (show === "memory" && mark === "memorial");
  const fasting = show === "fasts" ? Boolean(fast) : show === "all" && long;
  return { "data-mark": (seen && mark) || undefined, "data-fast": fasting ? (long ? "long" : "week") : undefined };
}

/** Օրը բառերով՝ էկրանի ընթերցողի և մկնիկի հուշման համար։ */
export const dayWords = ({ day, feasts, fast, long }: CalendarDay) =>
  [dayMonth(day), ...feasts.map((entry) => entry.title), ...(fast ? [long ? fast : "պահքի օր"] : [])].join(", ");

function MiniMonth({ month, year, today, show }: { month: CalendarMonth; year: number; today: string; show: Show }) {
  const words = month.days.filter((day) => day.feasts.length).map(dayWords).join("։ ");
  return <Link className="cal-mini paper-card" to={calendarLink(year, month.index)} preventScrollReset viewTransition
    data-now={today.startsWith(month.days[0].day.slice(0, 7)) || undefined}>
    <strong>{month.name}</strong>
    <span className="cal-dots" aria-hidden="true">
      {month.days.map((day, index) => <i key={day.day} style={index ? undefined : { gridColumnStart: month.lead + 1 }} {...dayMarks(day, show)} data-today={day.day === today || undefined}>{day.date}</i>)}
    </span>
    <span className="sr-only">{words}</span>
  </Link>;
}

const span = ({ from, to }: FastPeriod) => from === to ? dayMonth(from) : from.slice(5, 7) === to.slice(5, 7) ? `${Number(from.slice(8))}–${dayMonth(to)}` : `${dayMonth(from)} – ${dayMonth(to)}`;

/** Ընտրված բաժնի կարճ ցանկը՝ ամիսների տակ։ Տոներից՝ հինգ տաղավարը, մնացածը երևում են օրացույցում։ */
function ShowList({ months, periods, show }: { months: CalendarMonth[]; periods: FastPeriod[]; show: Show }) {
  const rows = show === "fasts" ? periods.map((period) => ({ key: period.from, when: span(period), title: period.title, at: Number(period.from.slice(5, 7)) - 1 }))
    : months.flatMap((month) => month.days.flatMap(({ day, feasts }) => feasts.filter((entry) => show === "feasts" ? entry.kind === "taghavar" : entry.kind === "memorial" || entry.kind === "barekendan")
      .map((entry) => ({ key: `${day}-${entry.title}`, when: `${dayMonth(day)}, ${weekdayName(day).toLocaleLowerCase("hy")}`, title: entry.title, at: month.index }))));
  const year = Number(months[0].days[0].day.slice(0, 4));
  return <section className="cal-list paper-card" data-kind={show}>
    <h3>{show === "fasts" ? "Պահոց շրջանները" : show === "feasts" ? "Հինգ տաղավար տոները" : "Հիշատակի օրեր և Բարեկենդաններ"}</h3>
    <ul>{rows.map((row) => <li key={row.key}><Link to={calendarLink(year, row.at)} preventScrollReset viewTransition><b>{row.title}</b><span>{row.when}</span></Link></li>)}</ul>
    {show === "fasts" ? <p>Պահք է նաև ամեն չորեքշաբթի և ուրբաթ՝ բացի Զատկից Հոգեգալուստ ընկած օրերից և Սուրբ Ծննդից հետո ութ օրից։ <Link to="/church/fasting">Ինչ է պահքը →</Link></p> : null}
  </section>;
}

export function CalendarYear({ year, months, periods, today, show }: { year: number; months: CalendarMonth[]; periods: FastPeriod[]; today: string; show: Show }) {
  return <>
    {show === "all" ? null : <ShowList months={months} periods={periods} show={show} />}
    <div className="cal-year">{months.map((month) => <MiniMonth key={month.index} month={month} year={year} today={today} show={show} />)}</div>
  </>;
}

// Ինչ է անում այս ֆայլը. տարվա տեսքը՝ ընտրված բաժնի ցանկը և 12 փոքր ամիս. կանչում է calendar.tsx-ը։
