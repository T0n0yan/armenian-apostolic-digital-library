import { Baby, ChevronRight, DoorOpen, Droplets, Flower2, HandHeart, HeartHandshake, Home, Leaf, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import type { Situation } from "../data/situations";
import { dayMonth, weekdayName, type TodayAndNext } from "../utils/church-calendar";
import { ringIcon } from "./guide-parts";

export const SITUATION_ICONS: Record<Situation["icon"], LucideIcon> = {
  baby: Baby, droplets: Droplets, rings: HeartHandshake, candle: Flower2, heart: HandHeart, home: Home, door: DoorOpen,
};

/** «Ի՞նչ է պատահել»՝ իրավիճակների քարտեր (2 սյունակ հեռախոսում, 3–4՝ լայն էկրանին), նույն բարձրությամբ։ */
export function SituationCards({ items }: { items: Array<Pick<Situation, "id" | "title" | "icon">> }) {
  return (
    <ul className="m-0 grid list-none auto-rows-fr grid-cols-2 gap-2 p-0 min-[720px]:grid-cols-3 min-[1024px]:grid-cols-4">
      {items.map((item) => {
        const Icon = SITUATION_ICONS[item.icon];
        return (
          <li key={item.id} className="grid">
            <Link className="paper-card flex min-h-[76px] flex-col items-start gap-2 rounded-card px-3.5 py-3 text-inherit no-underline min-[720px]:flex-row min-[720px]:items-center min-[720px]:gap-3" to={`/church/when#${item.id}`}>
              <span className={`${ringIcon} size-10`} aria-hidden="true"><Icon size={19} strokeWidth={1.7} /></span>
              <span className="min-w-0 text-left font-noto text-base leading-snug font-semibold text-ink [overflow-wrap:anywhere] min-[720px]:flex-1">{item.title}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const whenLabel = (days: number) => (days === 0 ? "այսօր" : days === 1 ? "վաղը" : `${days} օրից`);

/**
 * «Այսօր» քարտը. ամսաթիվը, այսօրվա տոնը կամ պահքը (կամ «Սովորական օր») և հաջորդ տոնը։
 * Օրացույցի միակ մուտքը «Կարգեր և վարքեր» էջում։
 */
export function TodayCard({ today }: { today: TodayAndNext }) {
  const title = today.feasts.join(" · ");
  return (
    <section className="paper-card grid gap-2 rounded-card px-4 py-3.5" aria-labelledby="today-title">
      <h2 className="m-0 text-base font-semibold text-ink" id="today-title">Այսօր՝ {dayMonth(today.day)}, {weekdayName(today.day).toLocaleLowerCase("hy")}</h2>
      <p className="m-0 text-base leading-snug text-ink">
        {title || today.fast ? (
          <Link className="font-semibold text-gold-bright" to={`/church/calendar#${today.day}`}>
            {title}
            {today.fast ? <span className="inline-flex items-center gap-1 whitespace-nowrap">{title ? " · " : ""}<Leaf aria-hidden="true" size={14} className="text-success" />{today.fast === "Չորեքշաբթի" || today.fast === "Ուրբաթ" ? "Պահքի օր" : today.fast}</span> : null}
          </Link>
        ) : <span className="text-muted">Սովորական օր</span>}
      </p>
      {today.next ? (
        <Link className="flex min-h-11 items-center gap-2 text-base leading-snug text-ink no-underline" to={`/church/calendar#${today.next.day}`}>
          <span className="min-w-0 flex-1"><span className="text-muted">Հաջորդը՝ </span>{today.next.title} · {dayMonth(today.next.day)} ({whenLabel(today.next.inDays)})</span>
          <ChevronRight aria-hidden="true" size={17} className="shrink-0 text-gold" />
        </Link>
      ) : null}
      <div className="flex flex-wrap gap-x-4">
        {today.fast ? <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright" to="/church/fasting#what">Ինչ չենք ուտում →</Link> : null}
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright" to="/church/calendar">Տոնացույց →</Link>
      </div>
    </section>
  );
}
