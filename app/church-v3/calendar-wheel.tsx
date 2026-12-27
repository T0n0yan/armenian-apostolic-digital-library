// Եկեղեցական տարվա անիվը. ամիսները՝ շրջանով, պահքերը՝ կանաչ աղեղներ, տաղավար տոները՝ ոսկե կետեր, սլաքը՝ այսօրը։
import { Link } from "react-router";
import { yearShare, type CalendarMonth } from "../utils/calendar-days";
import { dayMonth, MONTHS, weekdayName, type FastPeriod, type TodayAndNext } from "../utils/church-calendar";
import { calendarLink } from "./calendar";
import type { CalendarTopic } from "./types";

const SHORT = ["Հնվ", "Փտր", "Մրտ", "Ապր", "Մյս", "Հնս", "Հլս", "Օգս", "Սեպ", "Հոկ", "Նոյ", "Դեկ"];
const round = (value: number) => Math.round(value * 100) / 100;
/** Տարվա մասը (0-1) → կետ շրջանի վրա. տարին սկսվում է վերևից և գնում ժամացույցի ուղղությամբ։ */
const spot = (share: number, radius: number) => {
  const angle = share * Math.PI * 2 - Math.PI / 2;
  return [round(200 + Math.cos(angle) * radius), round(200 + Math.sin(angle) * radius)];
};
const arc = (from: number, to: number, radius: number) => `M${spot(from, radius)} A${radius} ${radius} 0 ${to - from > 0.5 ? 1 : 0} 1 ${spot(to, radius)}`;
/** Օղակի կտոր՝ մեկ ամիս։ */
const slice = (from: number, to: number, inner: number, outer: number) =>
  `${arc(from, to, outer)} L${spot(to, inner)} A${inner} ${inner} 0 0 0 ${spot(from, inner)} Z`;

export function CalendarWheel({ year, months, periods, today, next, open }: {
  year: number; months: CalendarMonth[]; periods: FastPeriod[]; today: CalendarTopic["today"]; next: TodayAndNext["next"]; open: number | null;
}) {
  const current = today.day.startsWith(`${year}-`);
  const start = months.map((month) => yearShare(month.days[0].day));
  const now = yearShare(today.day);
  const great = months.flatMap((month) => month.days.filter((day) => day.mark === "taghavar"));
  const [tipX, tipY] = spot(now, 186), [leftX, leftY] = spot(now - 0.006, 197), [rightX, rightY] = spot(now + 0.006, 197);
  const day = months.flatMap((month) => month.days).find((item) => item.day === today.day);
  return <div className="cal-wheel">
    <svg viewBox="0 0 400 400" role="group" aria-label={`Եկեղեցական տարին՝ ${year}`}>
      {months.map(({ index }) => {
        const to = start[index + 1] ?? 1, [x, y] = spot((start[index] + to) / 2, 149.5);
        return <Link key={index} to={calendarLink(year, index)} preventScrollReset viewTransition aria-label={MONTHS[index]} data-open={open === index || undefined}>
          <path d={slice(start[index] + 0.002, to - 0.002, 128, 171)} /><text x={x} y={y}>{SHORT[index]}</text>
        </Link>;
      })}
      {periods.map((period) => <path key={period.from} className="cal-wheel-fast" d={arc(yearShare(period.from), Math.min(0.9999, yearShare(period.to) + 1 / 365), 179)}><title>{period.title}</title></path>)}
      {great.map((item) => { const [x, y] = spot(yearShare(item.day) + 0.5 / 365, 179); return <circle key={item.day} className="cal-wheel-feast" cx={x} cy={y} r="6.5"><title>{item.feasts[0].title}</title></circle>; })}
      {current ? <path className="cal-wheel-now" d={`M${tipX} ${tipY} L${leftX} ${leftY} L${rightX} ${rightY} Z`} /> : null}
    </svg>
    <div className="cal-hub">
      {current && day ? <><small>Այսօր</small><strong>{dayMonth(today.day)}</strong><span>{weekdayName(today.day)}</span>
        <em>{day.feasts[0]?.title ?? (today.fast ? "Պահքի օր" : "")}</em></> : <strong>{year}</strong>}
    </div>
    {current && next ? <p className="cal-next"><small>Հաջորդ տոնը՝ {next.inDays === 1 ? "վաղը" : `${next.inDays} օրից`}</small>
      <Link to={calendarLink(Number(next.day.slice(0, 4)), Number(next.day.slice(5, 7)) - 1)} preventScrollReset viewTransition><b>{next.title}</b><span>{dayMonth(next.day)}</span></Link></p> : null}
  </div>;
}

// Ինչ է անում այս ֆայլը. տարվա անիվը, այսօրը և հաջորդ տոնը Տոնացույցում. կանչում է calendar.tsx-ը։
