// Տոնացույցը՝ ընթերցման էջի ներսում. ամիս առ ամիս, անցածը ծալված, տարիները՝ սլաքներով։
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { CALENDAR_KINDS, dayMonth, MONTHS, plainDayLabel, weekdayName, weekdayShort, type CalendarEntry } from "../utils/church-calendar";
import { onSummaryClick } from "../utils/smooth-details";
import { Columns, SectionCard, type Section } from "./columns";
import { EditLink } from "./topics";
import type { CalendarTopic } from "./types";

const divider = "border-t border-[rgb(150_110_50/14%)]";
const plain = "m-0 list-none p-0";
const dateLabel = (day: string) => `${dayMonth(day)}, ${weekdayName(day).toLocaleLowerCase("hy")}`;

type Row = CalendarEntry & { today?: boolean };

/** Ամսվա ցուցակը. ամեն օրվա առաջին տողը ունի id="YYYY-MM-DD" (հասցեի #օր-ի համար)։ */
function MonthList({ items, today }: { items: Row[]; today: string }) {
  return <ul className={plain}>
      {items.map((entry, index) => <li key={`${entry.day}-${entry.title}`} id={items.findIndex((item) => item.day === entry.day) === index ? entry.day : undefined}
        className={`flex scroll-mt-24 items-center gap-3 px-4 py-2.5 min-[960px]:px-6 ${index ? divider : ""} ${entry.day === today ? "bg-[rgb(217_181_111/14%)]" : ""}`}>
        <span className="grid w-11 shrink-0 justify-items-center leading-none" aria-hidden="true">
          <span className="font-noto text-xl font-semibold tabular-nums text-ink">{Number(entry.day.slice(8, 10))}</span>
          <span className="mt-1 text-sm text-muted">{weekdayShort(entry.day)}</span>
        </span>
        <span className="sr-only">{dateLabel(entry.day)}</span>
        <span className="grid min-w-0 flex-1 gap-1">
          <span className={`text-base leading-snug text-ink ${entry.kind === "taghavar" || entry.today ? "font-semibold" : ""}`}>{entry.title}</span>
          {entry.today ? null : <span className={`w-fit rounded-chip px-2 py-0.5 text-sm font-semibold ${CALENDAR_KINDS[entry.kind].className}`}>{CALENDAR_KINDS[entry.kind].label}</span>}
        </span>
      </li>)}
  </ul>;
}

const inMonth = (items: Row[], index: number) => items.filter((entry) => Number(entry.day.slice(5, 7)) === index + 1);

export function CalendarText({ topic: { year, today, feasts, nextStart, periods } }: { topic: CalendarTopic }) {
  const current = today.day.startsWith(`${year}-`);
  // Այսօրը՝ առանձին տող, եթե այդ օրը տոն չկա
  const rows: Row[] = current && !feasts.some((entry) => entry.day === today.day)
    ? [...feasts, { day: today.day, title: `Այսօր՝ ${today.fast ? `պահքի օր (${today.fast})` : plainDayLabel(today.day, true)}`, kind: "feast", today: true } satisfies Row].sort((left, right) => left.day.localeCompare(right.day))
    : feasts;
  const months = MONTHS.map((name, index) => ({ name, index, items: inMonth(rows, index) })).filter((month) => month.items.length);
  const now = current ? Number(today.day.slice(5, 7)) - 1 : -1;
  const past = months.filter((month) => month.index < now);
  const step = (shift: number) => <Link className="grid size-11 place-items-center rounded-full text-gold-bright" to={`?year=${year + shift}`} replace preventScrollReset aria-label={`${year + shift}`}>{shift < 0 ? <ChevronLeft aria-hidden="true" size={18} /> : <ChevronRight aria-hidden="true" size={18} />}</Link>;
  const section = (name: string, items: Row[], id: string): Section => ({ id, title: name, name, rows: true, body: <MonthList items={items} today={today.day} /> });
  const coming = MONTHS.slice(0, 2).flatMap((name, index) => {
    const items = inMonth(nextStart, index);
    return items.length ? [section(`${name} ${year + 1}`, items, `m-next-${index}`)] : [];
  });
  const fasts: Section = { id: "fasts", title: "Պահքեր", name: "Պահքեր", rows: true, body: <>
    <ul className={plain}>
      {periods.map((period, index) => <li key={`${period.from}-${period.title}`} className={`flex items-center gap-3 px-4 py-2.5 min-[960px]:px-6 ${index ? divider : ""}`}>
        <span className="w-[7.5rem] shrink-0 text-sm text-muted">{dayMonth(period.from)}{period.to !== period.from ? ` – ${dayMonth(period.to)}` : ""}</span>
        <span className="text-body-sm text-ink">{period.title}</span>
      </li>)}
      <li className={`px-4 py-2.5 text-sm leading-relaxed text-ink min-[960px]:px-6 ${divider}`}>Ամեն չորեքշաբթի և ուրբաթ՝ բացի Զատկից Հոգեգալուստ ընկած օրերից և Սուրբ Ծննդից հետո ութ օրից։</li>
    </ul>
    <p className={`m-0 px-4 py-3 text-sm leading-relaxed text-muted min-[960px]:px-6 ${divider}`}>Օրերը հաշվարկված են Զատկից, Վերափոխումից և Խաչվերացից՝ ըստ Մայր Աթոռի տոնացույցի։ Այլ տարիների համար ստուգվում է ամեն տարի։ <Link className="text-gold-bright" to="/church/fasting">Ինչ է պահքը →</Link></p>
  </> };
  const switcher = <div className="v3-year">{step(-1)}<strong aria-live="polite">{year}</strong>{step(1)}</div>;
  return <Columns top={switcher} sections={[...months.filter((month) => month.index >= now).map((month) => section(month.name, month.items, `m-${month.index}`)), ...coming, fasts]}
    before={past.length ? <details className="group v3-past">
      <summary onClick={onSummaryClick} className="pill-link w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Ցույց տալ անցածը ({past.length} ամիս)</span><span className="hidden group-open:inline">Թաքցնել անցածը</span>
      </summary>
      <div className="mt-3 grid gap-3">{past.map((month) => <SectionCard key={month.name} section={section(month.name, month.items, `m-${month.index}`)} />)}</div>
    </details> : null}
    after={<div className="flex flex-wrap items-center gap-4">{current ? <Link className="pill-link w-fit" to={`?year=${year + 1}`} replace>Շարունակությունը՝ {year + 1} →</Link> : null}<EditLink to={`/admin/calendar?year=${year}`} label="Ուղղել" /></div>} />;
}

// Ինչ է անում այս ֆայլը. /church/calendar էջի տոների և պահքերի ցուցակը (տվյալները՝ content.server.ts, calendar)։
