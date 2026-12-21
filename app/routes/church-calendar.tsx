import { env } from "cloudflare:workers";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/church-calendar";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { card, groupTitle } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { listOverrides } from "../data/calendar.server";
import { CHURCH_TITLE } from "../data/church";
import { CALENDAR_KINDS, dayMonth, fastPeriods, MONTHS, plainDayLabel, todayLine, weekdayName, weekdayShort, yearFeasts, type CalendarEntry } from "../utils/church-calendar";
import { yerevanDay } from "../utils/liturgy";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";
import { onSummaryClick } from "../utils/smooth-details";

const TITLE = "Տոնացույց և պահքի օրեր";

export function meta({ loaderData }: Route.MetaArgs) {
  const year = loaderData?.year;
  return seoMeta({
    title: `${TITLE}${year ? ` ${year}` : ""} — Apostolic.am`,
    description: "Հայ Առաքելական Եկեղեցու տոները և պահքի օրերը՝ ամիս առ ամիս, Զատկից հաշվարկված։",
    path: "/church/calendar",
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: TITLE, path: "/church/calendar" }])],
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const today = yerevanDay();
  const asked = Number(new URL(request.url).searchParams.get("year"));
  const year = Number.isInteger(asked) && asked >= 2000 && asked <= 2100 ? asked : Number(today.slice(0, 4));
  const [overrides, admin] = await Promise.all([listOverrides(env.DB, year), getOptionalTelegramAdmin(request, env.DB).catch(() => null)]);
  const feasts = yearFeasts(year, overrides);
  // Տարվա վերջում (դեկտեմբեր կամ այլևս տոն չկա)՝ հաջորդ տարվա հունվարն ու փետրվարը էլ
  // (նույն yearFeasts-ն ու ուղղումներն են «Այսօր» քարտի «Հաջորդը»-ի հետևում)
  const current = today.startsWith(`${year}-`);
  const nextStart = current && (today.slice(5, 7) === "12" || !feasts.some((entry) => entry.day > today))
    ? yearFeasts(year + 1, await listOverrides(env.DB, year + 1).catch(() => [])).filter((entry) => entry.day.slice(5, 7) <= "02")
    : [];
  return { year, today: todayLine(today, current ? overrides : []), feasts, nextStart, periods: fastPeriods(year), editor: can(admin, "guides") };
}

const divider = "border-t border-[rgb(150_110_50/14%)]";
const dateLabel = (day: string) => `${dayMonth(day)}, ${weekdayName(day).toLocaleLowerCase("hy")}`;

type Row = CalendarEntry & { today?: boolean };

/** Ամսվա ցուցակը. ամեն օրվա առաջին տողը ունի id="YYYY-MM-DD" (հասցեի #օր-ի համար)։ */
function MonthList({ name, items, today, id }: { name: string; items: Row[]; today: string; id: string }) {
  return (
    <section className="mt-6 grid gap-2" aria-labelledby={id}>
      <h2 className={groupTitle} id={id}>{name}</h2>
      <ul className={`${card} m-0 list-none p-0`}>
        {items.map((entry, index) => (
          <li key={`${entry.day}-${entry.title}`} id={items.findIndex((item) => item.day === entry.day) === index ? entry.day : undefined} data-day={entry.day}
            className={`flex scroll-mt-24 items-center gap-3 px-4 py-2.5 ${index ? divider : ""} ${entry.day === today ? "bg-[rgb(217_181_111/14%)]" : ""}`}>
            {/* Մեծ թիվ + կրճատ օր (ամիսը արդեն վերնագրում է), էկրանի ընթերցիչին՝ ամբողջական ամսաթիվը */}
            <span className="grid w-11 shrink-0 justify-items-center leading-none" aria-hidden="true">
              <span className="font-noto text-xl font-semibold tabular-nums text-ink">{Number(entry.day.slice(8, 10))}</span>
              <span className="mt-1 text-sm text-muted">{weekdayShort(entry.day)}</span>
            </span>
            <span className="sr-only">{dateLabel(entry.day)}</span>
            <span className="grid min-w-0 flex-1 gap-1">
              <span className={`text-base leading-snug text-ink ${entry.kind === "taghavar" || entry.today ? "font-semibold" : ""}`}>{entry.title}</span>
              {entry.today ? null : <span className={`w-fit rounded-chip px-2 py-0.5 text-sm font-semibold ${CALENDAR_KINDS[entry.kind].className}`}>{CALENDAR_KINDS[entry.kind].label}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Հասցեի #օրը (կամ այսօրը)՝ էկրանի մեջտեղում. եթե այդ օրը տող չունի, ամենամոտ հաջորդը։ Անցած ամիսը բացվում է։
 * Հասցեով եկած տողը 2 վրկ նուրբ ընդգծվում է (անիմացիան՝ app.css, .calendar-flash)։
 */
function useScrollToDay(fallback: string | null) {
  useEffect(() => {
    const asked = /^#\d{4}-\d{2}-\d{2}$/.test(window.location.hash) ? window.location.hash.slice(1) : null;
    const wanted = asked ?? fallback;
    if (!wanted) return;
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-day]"));
    const target = rows.find((row) => (row.dataset.day ?? "") >= wanted);
    if (!target) return;
    const folded = target.closest("details");
    if (folded) folded.open = true;
    target.scrollIntoView({ block: "center" });
    if (!asked) return;
    target.classList.add("calendar-flash");
    const timer = window.setTimeout(() => target.classList.remove("calendar-flash"), 2000);
    return () => window.clearTimeout(timer);
  }, [fallback]);
}

/** Տարվա տոները և պահքերը՝ ամիս առ ամիս. անցած ամիսները ծալված են, էջը բացվում է այսօրվա վրա։ */
export default function ChurchCalendar({ loaderData }: Route.ComponentProps) {
  const { year, today, feasts, nextStart, periods, editor } = loaderData;
  const current = today.day.startsWith(`${year}-`);
  // Այսօրը՝ առանձին տող, եթե այդ օրը տոն չկա (որ #այսօր հասցեն միշտ գտնվի)
  const rows: Row[] = current && !feasts.some((entry) => entry.day === today.day)
    ? [...feasts, { day: today.day, title: `Այսօր՝ ${today.fast ? `պահքի օր (${today.fast})` : plainDayLabel(today.day, true)}`, kind: "feast", today: true } satisfies Row].sort((left, right) => left.day.localeCompare(right.day))
    : feasts;
  const months = MONTHS.map((name, index) => ({ name, index, items: rows.filter((entry) => Number(entry.day.slice(5, 7)) === index + 1) })).filter((month) => month.items.length);
  const thisMonth = current ? Number(today.day.slice(5, 7)) - 1 : -1;
  const past = months.filter((month) => month.index < thisMonth);
  const coming = months.filter((month) => month.index >= thisMonth);
  useScrollToDay(current ? today.day : null);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" showSearch={false} />
      <header className="mt-2 grid gap-1.5 px-1">
        <h1 className="m-0 font-noto text-[1.75rem] leading-tight font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[2.125rem]">{TITLE}</h1>
        <div className="flex items-center gap-2">
          <Link className="grid size-11 place-items-center rounded-full text-gold-bright" to={`?year=${year - 1}`} aria-label={`${year - 1}`}><ChevronLeft aria-hidden="true" size={18} /></Link>
          <strong className="text-lg tabular-nums text-ink">{year}</strong>
          <Link className="grid size-11 place-items-center rounded-full text-gold-bright" to={`?year=${year + 1}`} aria-label={`${year + 1}`}><ChevronRight aria-hidden="true" size={18} /></Link>
          {editor ? <Link className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-gold-bright" to={`/admin/calendar?year=${year}`}><Pencil aria-hidden="true" size={13} />Ուղղել</Link> : null}
        </div>
      </header>

      {past.length ? (
        <details className="group mt-4">
          <summary onClick={onSummaryClick} className="search-field inline-flex min-h-11 cursor-pointer list-none items-center rounded-full px-4 text-base font-semibold text-gold-bright [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Ցույց տալ անցածը ({past.length} ամիս)</span>
            <span className="hidden group-open:inline">Թաքցնել անցածը</span>
          </summary>
          {past.map((month) => <MonthList key={month.name} name={month.name} items={month.items} today={today.day} id={`m-${month.index}`} />)}
        </details>
      ) : null}
      {coming.map((month) => <MonthList key={month.name} name={month.name} items={month.items} today={today.day} id={`m-${month.index}`} />)}
      {MONTHS.slice(0, 2).map((name, index) => {
        const items = nextStart.filter((entry) => Number(entry.day.slice(5, 7)) === index + 1);
        return items.length ? <MonthList key={name} name={`${name} ${year + 1}`} items={items} today={today.day} id={`m-next-${index}`} /> : null;
      })}
      {current ? (
        <p className="mt-4 mb-0 text-center">
          <Link className="search-field inline-flex min-h-11 items-center rounded-full px-5 text-base font-semibold text-gold-bright no-underline" to={`?year=${year + 1}`}>Շարունակությունը՝ {year + 1} →</Link>
        </p>
      ) : null}

      <section className="mt-6 grid gap-2" aria-labelledby="fasts">
        <h2 className={groupTitle} id="fasts">Պահքեր</h2>
        <ul className={`${card} m-0 list-none p-0`}>
          {periods.map((period, index) => (
            <li key={`${period.from}-${period.title}`} className={`flex items-center gap-3 px-4 py-2.5 ${index ? divider : ""}`}>
              <span className="w-[120px] shrink-0 text-[12.5px] text-muted">{dayMonth(period.from)}{period.to !== period.from ? ` – ${dayMonth(period.to)}` : ""}</span>
              <span className="text-[15px] text-ink">{period.title}</span>
            </li>
          ))}
          <li className={`px-4 py-2.5 text-[14px] leading-relaxed text-ink ${divider}`}>Ամեն չորեքշաբթի և ուրբաթ՝ բացի Զատկից Հոգեգալուստ ընկած օրերից և Սուրբ Ծննդից հետո ութ օրից։</li>
        </ul>
      </section>

      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-[12.5px] leading-relaxed text-muted">
        Օրերը հաշվարկված են Զատկից, Վերափոխումից և Խաչվերացից՝ ըստ Մայր Աթոռի տոնացույցի։ Այլ տարիների համար ստուգվում է ամեն տարի։ <Link className="text-gold-bright" to="/church/fasting">Ինչ է պահքը →</Link>
      </p>
    </PageShell>
  );
}
