import { CalendarDays, ChevronLeft, ChevronRight, Circle, DoorOpen, Droplets, Flower2, Leaf, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { AnswerExtras } from "./answer-extras";
import { dayMonth, weekdayName, type todayLine } from "../utils/church-calendar";
import { GUIDE_TAGS, type GuideBlock } from "../utils/guides";
import { findQuote, sentences, stepList } from "../utils/guide-view";

const label = "m-0 text-[12px] font-bold tracking-[1.2px] text-gold uppercase";
const body = "reading-body m-0 text-[15px] leading-[1.7] text-ink";

/** Պիտակ (Կանոն / Ավանդույթ) և «Երբ»՝ փոքր չիպեր։ */
export function BlockChips({ block, draft }: { block: GuideBlock; draft?: boolean }) {
  if (!block.tag && !block.when && !draft) return null;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {block.tag ? <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${GUIDE_TAGS[block.tag].className}`}>{GUIDE_TAGS[block.tag].label}</span> : null}
      {draft ? <span className="rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-[11px] font-bold text-danger">⚑ Ճշտել</span> : null}
      {block.when ? <span className="flex basis-full items-start gap-1.5 text-[12.5px] leading-snug text-muted"><CalendarDays aria-hidden="true" size={13} className="mt-px shrink-0 text-gold" />{block.when}</span> : null}
    </span>
  );
}

/** Նախադասություն, որի մեջ Աստվածաշնչի մեջբերումը մեծ է ու ընդգծված։ */
function QuoteSentence({ text }: { text: string }) {
  const quote = findQuote(text);
  if (!quote) return <p className={body}>{text}</p>;
  return (
    <figure className="m-0 grid gap-1.5">
      {quote.before ? <p className="reading-body m-0 text-[14px] leading-[1.6] text-muted">{quote.before}</p> : null}
      <blockquote className="reading-body m-0 border-l-2 border-gold pl-3.5 font-noto text-[17.5px] leading-[1.6] text-ink">«{quote.quote}»</blockquote>
      <figcaption className="pl-3.5 text-[12.5px] font-semibold text-gold-bright">({quote.ref}){quote.after}</figcaption>
    </figure>
  );
}

/** Սովորական նախադասությունները՝ մեկ պարբերությամբ, մեջբերումով նախադասությունը՝ առանձին։ */
function paragraphs(lines: string[]) {
  const out: string[] = [];
  let plain: string[] = [];
  for (const line of lines) {
    if (findQuote(line)) { if (plain.length) out.push(plain.join(" ")); plain = []; out.push(line); }
    else plain.push(line);
  }
  if (plain.length) out.push(plain.join(" "));
  return out;
}

/** Բլոկի մասերը՝ ըստ իմաստի. ինչ է, ցուցակ, քայլեր, տեքստ, «Ինչու» քարտ։ */
export function BlockParts({ block, skipLead = false, hymns = 0, video }: { block: GuideBlock; skipLead?: boolean; hymns?: number; video?: string }) {
  const text = sentences(block.text);
  const rest = skipLead && !(block as { lead?: string }).lead ? text.slice(1) : text;
  return (
    <div className="grid gap-4">
      {rest.length ? <div className="grid gap-2.5">{paragraphs(rest).map((part, index) => <QuoteSentence key={index} text={part} />)}</div> : null}
      {block.prepare ? (
        <section className="grid gap-2">
          <h3 className={label}>Ինչպես պատրաստվել</h3>
          <ul className="m-0 grid list-none gap-2 p-0">
            {sentences(block.prepare).map((line, index) => (
              <li key={index} className="flex gap-2.5">
                <Circle aria-hidden="true" size={16} strokeWidth={2} className="mt-[5px] shrink-0 text-gold" />
                <span className={body}>{line}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {block.steps ? (
        <section className="grid gap-2">
          <h3 className={label}>Ընթացքը</h3>
          <ol className="m-0 grid list-none p-0">
            {stepList(block.steps).map((line, index, all) => (
              <li key={index} className="relative flex gap-3 pb-3 last:pb-0">
                {index < all.length - 1 ? <span aria-hidden="true" className="absolute top-7 bottom-0 left-[13px] w-px bg-[rgb(176_125_46/30%)]" /> : null}
                <span className="grid size-[27px] shrink-0 place-items-center rounded-full bg-[rgb(176_125_46/16%)] text-[13px] font-bold text-gold-bright">{index + 1}</span>
                <span className={`${body} pt-0.5`}>{line}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {block.prayer ? (
        <section className="grid gap-1.5">
          <h3 className={label}>Տեքստ</h3>
          <p className={`${body} prayer-text whitespace-pre-line`}>{block.prayer}</p>
        </section>
      ) : null}
      {block.why ? (
        <section className="grid gap-2.5 rounded-button bg-[rgb(217_181_111/12%)] px-4 py-3.5">
          <h3 className={label}>Ինչու</h3>
          {paragraphs(sentences(block.why)).map((part, index) => <QuoteSentence key={index} text={part} />)}
        </section>
      ) : null}
      <AnswerExtras links={block.links} video={video} />
      {hymns ? <Link className="w-fit text-[14px] font-semibold text-gold-bright" to={`/church/sharakanner?hour=${block.id}`}>Շարականներ՝ {hymns} →</Link> : null}
    </div>
  );
}

/** «Այսօր» քարտը՝ տոնը կամ պահքը (տոնացույցից)։ */
export function TodayCard({ today, compact = false }: { today: ReturnType<typeof todayLine>; compact?: boolean }) {
  const date = `${dayMonth(today.day)}, ${weekdayName(today.day).toLowerCase()}`;
  const title = today.feasts.join(" · ");
  return (
    <Link className={`paper-card flex items-center gap-3 rounded-card text-inherit no-underline ${compact ? "px-3.5 py-2.5" : "px-4 py-3.5"}`} to={`/church/calendar#${today.day}`}>
      <span className={`grid shrink-0 place-items-center rounded-full bg-[rgb(176_125_46/14%)] text-gold-bright ${compact ? "size-9" : "size-11"}`}><CalendarDays aria-hidden="true" size={compact ? 18 : 21} strokeWidth={1.7} /></span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-[11px] font-bold tracking-[1.2px] text-gold uppercase">Այսօր · {date}</span>
        {title ? <span className={`font-noto leading-snug font-semibold text-ink ${compact ? "text-[15px]" : "text-[17px]"}`}>{title}</span> : null}
        {today.fast ? <span className="flex items-center gap-1.5 text-[13px] text-muted"><Leaf aria-hidden="true" size={13} className="text-success" />{today.fast}</span> : null}
        {!title && !today.fast ? <span className="text-[14px] text-muted">Տոն կամ պահք չկա · տոնացույց</span> : null}
      </span>
      <ChevronRight className="shrink-0 text-faint" aria-hidden="true" size={18} />
    </Link>
  );
}

/** Ամենահաճախ փնտրվողները։ */
export const QUICK_LINKS: Array<{ title: string; to: string; icon: LucideIcon }> = [
  { title: "Առաջին անգամ եկեղեցում", to: "/church/etiquette", icon: DoorOpen },
  { title: "Մկրտություն", to: "/church/sacraments#mkrtutyun", icon: Droplets },
  { title: "Մահ և թաղում", to: "/church/remembrance", icon: Flower2 },
  { title: "Պահք", to: "/church/fasting", icon: Leaf },
];

export type GuideNeighbor = { title: string; path: string } | null;

/** Էջի վերջում՝ «Նախորդը / Հաջորդը» նույն խմբում։ */
export function GuideNav({ prev, next }: { prev: GuideNeighbor; next: GuideNeighbor }) {
  if (!prev && !next) return null;
  const tile = "paper-card grid min-h-[68px] content-center gap-0.5 rounded-card px-3.5 py-3 text-inherit no-underline";
  return (
    <nav className="mt-6 grid grid-cols-2 gap-2" aria-label="Այլ ուղեցույցներ">
      {prev ? <Link className={tile} to={prev.path}><span className="flex items-center gap-1 text-[12px] text-muted"><ChevronLeft aria-hidden="true" size={14} />Նախորդը</span><strong className="text-[14.5px] leading-snug font-semibold text-ink">{prev.title}</strong></Link> : <span />}
      {next ? <Link className={`${tile} text-right`} to={next.path}><span className="flex items-center justify-end gap-1 text-[12px] text-muted">Հաջորդը<ChevronRight aria-hidden="true" size={14} /></span><strong className="text-[14.5px] leading-snug font-semibold text-ink">{next.title}</strong></Link> : null}
    </nav>
  );
}
