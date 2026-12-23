import { Baby, ChevronRight, DoorOpen, Droplets, Flower2, HandHeart, HeartHandshake, Home, Leaf, MessageCircleQuestion, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { situationHref, type Situation } from "../data/situations";
import { dayMonth, plainDayLabel, weekdayName, type TodayAndNext } from "../utils/church-calendar";
import { ringIcon } from "./guide-parts";
import "./church/church.css";

export const SITUATION_ICONS: Record<Situation["icon"], LucideIcon> = {
  baby: Baby, droplets: Droplets, rings: HeartHandshake, candle: Flower2, heart: HandHeart, home: Home, door: DoorOpen,
};

/**
 * «Ի՞նչ անել, երբ…»՝ իրավիճակների քարտեր + վերջում «Ուզում եմ պահք պահել» (→ /church/fasting) և «Հաճախ տրվող հարցեր» (6 + 2 = 8, որ ցանցը լցված լինի).
 * մեկ ցուցակ. հեռախոսում՝ տողեր իրար տակ, լայն էկրանին՝ 2 սյունակ։
 */
export type SituationItem = Pick<Situation, "id" | "title" | "icon" | "home">;
export type SituationTile = { key: string; to: string; title: string; Icon: LucideIcon; all: boolean };

/** 8 կետերը (քարտերի և մագաղաթի համար նույնը)։ */
export function situationTiles(items: SituationItem[]): SituationTile[] {
  return [
    ...items.map((item) => ({ key: item.id, to: situationHref(item), title: item.title, Icon: SITUATION_ICONS[item.icon], all: false })),
    { key: "fasting", to: "/church/fasting", title: "Ուզում եմ պահք պահել", Icon: Leaf, all: false },
    { key: "questions", to: "/church/questions", title: "Հաճախ տրվող հարցեր", Icon: MessageCircleQuestion, all: true },
  ];
}

export function SituationCards({ items }: { items: SituationItem[] }) {
  const tiles = situationTiles(items);
  return (
    // Մեկ ցուցակ (2026-12-22). հեռախոսում՝ տողեր իրար տակ, որ անունները չկտրվեն, լայն էկրանին՝ 2 սյունակ
    <div className="@container">
      <ul className="paper-card m-0 grid list-none grid-cols-1 rounded-card p-0 @min-[36rem]:grid-cols-2 [&>li]:border-edge [&>li+li]:border-t @min-[36rem]:[&>li:nth-child(2)]:border-t-0 @min-[36rem]:[&>li:nth-child(odd)]:border-r">
        {tiles.map(({ key, to, title, Icon, all }) => (
          <li key={key} className="grid">
            <Link className="paper-row flex min-h-14 items-center gap-3 px-4 py-2.5 text-inherit no-underline" to={to}>
              <span className={`${ringIcon} size-9`} aria-hidden="true"><Icon size={17} strokeWidth={1.7} /></span>
              <span className={`min-w-0 flex-1 font-noto text-base leading-snug font-semibold ${all ? "text-gold-bright" : "text-ink"}`}>{title}</span>
              <ChevronRight className="row-arrow shrink-0 text-gold" aria-hidden="true" size={17} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const whenLabel = (days: number) => (days === 0 ? "այսօր" : days === 1 ? "վաղը" : `${days} օրից`);
const fastLabel = (fast: string) => (fast === "Չորեքշաբթի" || fast === "Ուրբաթ" ? "Պահքի օր" : fast);

/**
 * «Այսօր» քարտը երեք մասով. ամսաթիվ + այսօրվա տոնը/պահքը, հաջորդ տոնը, կոճակներ («Ինչ չենք ուտում», «Տոնացույց»)։
 * Լայն էկրանին՝ երեք սյունակ, բարակ բաժանարարով (կոճակները՝ իրար տակ), հեռախոսում՝ իրար տակ։ Օրացույցի միակ մուտքը «Կարգեր և վարքեր» էջում։
 */
export function TodayCard({ today }: { today: TodayAndNext }) {
  const title = today.feasts.join(" · ");
  return (
    <div className="@container">
    <section className="paper-card accent-card grid gap-3 rounded-card p-4 @min-[44rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] @min-[44rem]:items-center @min-[44rem]:gap-x-5 @min-[44rem]:px-5" aria-labelledby="today-title">
      <div className="grid justify-items-start gap-1.5">
        <h2 className="m-0 font-noto text-lg leading-snug font-semibold text-ink" id="today-title">
          <span className="block text-sm font-normal text-muted">Այսօր</span>
          {dayMonth(today.day)}, {weekdayName(today.day).toLocaleLowerCase("hy")}
        </h2>
        {title || today.fast ? (
          <Link className="hit-44 inline-flex items-center gap-1.5 rounded-full bg-[rgb(217_181_111/12%)] px-3 py-1 text-sm leading-snug font-semibold text-gold-bright no-underline" to={`/church/calendar#${today.day}`}>
            {today.fast ? <Leaf aria-hidden="true" size={14} className="shrink-0 text-success" /> : null}
            <span>{[title, today.fast ? fastLabel(today.fast) : ""].filter(Boolean).join(" · ")}</span>
          </Link>
        ) : <span className="text-sm text-muted">{plainDayLabel(today.day)}</span>}
      </div>
      {today.next ? (
        <div className="border-t border-edge pt-2 @min-[44rem]:grid @min-[44rem]:self-stretch @min-[44rem]:content-center @min-[44rem]:border-t-0 @min-[44rem]:border-l @min-[44rem]:pt-0 @min-[44rem]:pl-3">
        <Link className="paper-row -mx-2 flex min-h-11 items-center gap-2 rounded-button px-2 py-1.5 text-inherit no-underline" to={`/church/calendar#${today.next.day}`}>
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-sm text-muted">Հաջորդ տոնը՝ {dayMonth(today.next.day)} ({whenLabel(today.next.inDays)})</span>
            <span className="font-noto text-base leading-snug font-semibold text-ink">{today.next.title}</span>
          </span>
          <ChevronRight aria-hidden="true" size={17} className="row-arrow shrink-0 text-gold" />
        </Link>
        </div>
      ) : <span aria-hidden="true" />}
      <div className="flex flex-wrap gap-2 @min-[44rem]:flex-col @min-[44rem]:items-stretch">
        {today.fast ? <Link className="pill-link justify-center" to="/church/fasting#what">Ինչ չենք ուտում</Link> : null}
        <Link className="pill-link justify-center" to="/church/calendar">Տոնացույց</Link>
      </div>
    </section>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. /church էջի «Ի՞նչ անել, երբ…» քարտերը և «Այսօր» քարտը. կանչում են church-v3/list.tsx-ը և church-home.tsx-ը։
