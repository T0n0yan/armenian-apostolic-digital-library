import { Baby, ChevronRight, DoorOpen, Droplets, Flower2, HandHeart, HeartHandshake, Home, Leaf, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import type { Situation } from "../data/situations";
import { dayMonth, weekdayName, type TodayAndNext } from "../utils/church-calendar";
import { ringIcon } from "./guide-parts";

export const SITUATION_ICONS: Record<Situation["icon"], LucideIcon> = {
  baby: Baby, droplets: Droplets, rings: HeartHandshake, candle: Flower2, heart: HandHeart, home: Home, door: DoorOpen,
};

/**
 * «Ի՞նչ է պատահել»՝ իրավիճակների կոմպակտ քարտեր (պատկերակը ձախում, տեքստը աջում)։ Հեռախոսում 2 սյունակ (մեծ տառաչափով՝ 1),
 * կենտ վերջինը՝ ամբողջ լայնությամբ. լայն էկրանին 3 կամ 4 սյունակ, վերջին տողը՝ կենտրոնում։
 */
export function SituationCards({ items }: { items: Array<Pick<Situation, "id" | "title" | "icon">> }) {
  return (
    // Container query rem-ով. մեծ տառաչափի դեպքում (16-ից մեծ) հեռախոսում 1 սյունակ, որ բառերը չկտրվեն
    <div className="@container">
    <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 @min-[22rem]:grid-cols-2 @min-[22rem]:[&>li:last-child:nth-child(odd)]:col-span-2 min-[720px]:flex min-[720px]:flex-wrap min-[720px]:justify-center">
      {items.map((item) => {
        const Icon = SITUATION_ICONS[item.icon];
        return (
          <li key={item.id} className="grid min-[720px]:basis-[calc((100%-1rem)/3)] min-[1024px]:basis-[calc((100%-1.5rem)/4)]">
            <Link className="paper-card flex min-h-16 items-center gap-2.5 rounded-card px-3 py-2.5 text-inherit no-underline" to={`/church/when/${item.id}`}>
              <span className={`${ringIcon} size-8`} aria-hidden="true"><Icon size={16} strokeWidth={1.7} /></span>
              <span className="min-w-0 flex-1 text-left font-noto text-body-sm leading-snug font-semibold text-ink [overflow-wrap:break-word]">{item.title}</span>
            </Link>
          </li>
        );
      })}
    </ul>
    </div>
  );
}

const whenLabel = (days: number) => (days === 0 ? "այսօր" : days === 1 ? "վաղը" : `${days} օրից`);

/**
 * «Այսօր» քարտը. ամսաթիվը, այսօրվա տոնը կամ պահքը (կամ «Սովորական օր») և հաջորդ տոնը։
 * Հեռախոսում՝ տողերով, դեսքթոփում՝ մեկ կոմպակտ տող։ Օրացույցի միակ մուտքը «Կարգեր և վարքեր» էջում։
 */
export function TodayCard({ today }: { today: TodayAndNext }) {
  const title = today.feasts.join(" · ");
  const dot = <span className="hidden text-faint min-[1024px]:inline" aria-hidden="true">·</span>;
  return (
    <section className="paper-card grid gap-2 rounded-card px-4 py-3.5 min-[1024px]:flex min-[1024px]:flex-wrap min-[1024px]:items-center min-[1024px]:gap-x-3 min-[1024px]:gap-y-0 min-[1024px]:py-1.5" aria-labelledby="today-title">
      <h2 className="m-0 text-base font-semibold text-ink" id="today-title">Այսօր՝ {dayMonth(today.day)}, {weekdayName(today.day).toLocaleLowerCase("hy")}</h2>
      {dot}
      <p className="m-0 text-base leading-snug text-ink">
        {title || today.fast ? (
          <Link className="hit-44 font-semibold text-gold-bright" to={`/church/calendar#${today.day}`}>
            {title}
            {today.fast ? <span className="inline-flex items-center gap-1 whitespace-nowrap">{title ? " · " : ""}<Leaf aria-hidden="true" size={14} className="text-success" />{today.fast === "Չորեքշաբթի" || today.fast === "Ուրբաթ" ? "Պահքի օր" : today.fast}</span> : null}
          </Link>
        ) : <span className="text-muted">Սովորական օր</span>}
      </p>
      {today.next ? (
        <>
          {dot}
          <Link className="flex min-h-11 items-center gap-2 text-base leading-snug text-ink no-underline min-[1024px]:flex-auto" to={`/church/calendar#${today.next.day}`}>
            <span className="min-w-0 flex-1"><span className="text-muted">Հաջորդը՝ </span>{today.next.title} · {dayMonth(today.next.day)} ({whenLabel(today.next.inDays)})</span>
            <ChevronRight aria-hidden="true" size={17} className="shrink-0 text-gold min-[1024px]:hidden" />
          </Link>
        </>
      ) : null}
      <div className="flex flex-wrap gap-x-4 min-[1024px]:ml-auto">
        {today.fast ? <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright" to="/church/fasting#what">Ինչ չենք ուտում →</Link> : null}
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright" to="/church/calendar">Տոնացույց →</Link>
      </div>
    </section>
  );
}
