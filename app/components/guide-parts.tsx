import { CalendarDays, ChevronLeft, ChevronRight, Compass, DoorOpen, Leaf, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { AnswerExtras } from "./answer-extras";
import { dayMonth, type todayLine } from "../utils/church-calendar";
import { GUIDE_TAGS, type GuideBlock } from "../utils/guides";
import { findQuote, sentences, stepList } from "../utils/guide-view";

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

/** Նախադասություն, որի մեջ Աստվածաշնչի մեջբերումը մեծ է, մեջտեղում, տակը՝ գրքի հղումը։ */
function QuoteSentence({ text }: { text: string }) {
  const quote = findQuote(text);
  if (!quote) return <p className={body}>{text}</p>;
  return (
    <figure className="m-0 grid gap-2">
      {quote.before ? <p className={body}>{quote.before}</p> : null}
      <blockquote className="reading-body m-0 grid justify-items-center gap-1.5 px-2 py-1 text-center">
        <span className="font-noto text-[18px] leading-[1.6] text-balance text-ink">«{quote.quote}»</span>
        <figcaption className="text-[12.5px] font-semibold text-gold-bright">{quote.ref}{quote.after.replace(/^։$/u, "")}</figcaption>
      </blockquote>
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

/** Փոքր ոսկե շեղանկյուն՝ ցուցակի կետ։ */
const diamond = <span aria-hidden="true" className="mt-[10px] size-[6px] shrink-0 rotate-45 rounded-[1px] bg-gold" />;

/** «⚑ Ճշտել» նշանը տեքստում՝ կետ չէ, այլ փոքր պիտակ ցուցակի տակ։ */
const FLAG = /\s*⚑\s*Ճշտել\.?\s*/gu;
const hasFlag = (text: string) => /⚑\s*Ճշտել/u.test(text);
const listItems = (text: string) => sentences(text.replace(FLAG, " ")).filter(Boolean);
function Flag() {
  return <span className="w-fit rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-[11px] font-bold text-danger">⚑ Ճշտել</span>;
}

/** Ոսկե բարակ շրջանակ, վերնագիրը՝ շրջանակի գծի վրա (legend)։ */
function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 mt-1 grid min-w-0 gap-2.5 rounded-button border border-[rgb(176_125_46/42%)] px-4 pt-1 pb-4">
      <legend className="mx-auto px-2.5 text-[12px] font-bold tracking-[1.6px] text-gold uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}

/** «Ինչ է» տեքստը. պարբերություններ, իսկ «- »-ով սկսվող տողերը՝ ցուցակ։ */
function TextParts({ text }: { text: string }) {
  const groups: Array<{ list: boolean; lines: string[] }> = [];
  for (const line of text.split(/\n+/u).map((item) => item.trim()).filter(Boolean)) {
    const list = /^[-–•]\s+/u.test(line);
    const value = line.replace(/^[-–•]\s+/u, "");
    const last = groups[groups.length - 1];
    if (last && last.list === list) last.lines.push(value); else groups.push({ list, lines: [value] });
  }
  return (
    <div className="grid gap-2.5">
      {groups.map((group, index) => group.list
        ? <ul key={index} className="m-0 grid list-none gap-2 p-0">{group.lines.map((line, row) => <li key={row} className="flex gap-3">{diamond}<span className={body}>{line}</span></li>)}</ul>
        : paragraphs(group.lines.flatMap(sentences)).map((part, row) => <QuoteSentence key={`${index}-${row}`} text={part} />))}
    </div>
  );
}

/** Բլոկի մասերը՝ ըստ իմաստի. ինչ է, ցուցակ, քայլեր, տեքստ, «Ինչու» շրջանակ։ */
export function BlockParts({ block, hymns = 0, video }: { block: GuideBlock; hymns?: number; video?: string }) {
  const steps = block.steps ? stepList(block.steps) : [];
  return (
    <div className="grid gap-4">
      {block.text ? <TextParts text={block.text} /> : null}
      {block.prepare ? (
        <section className="grid gap-2.5">
          <RuleTitle as="h3">Ինչպես պատրաստվել</RuleTitle>
          <ul className="m-0 grid list-none gap-2 p-0">
            {listItems(block.prepare).map((line, index) => <li key={index} className="flex gap-3">{diamond}<span className={body}>{line}</span></li>)}
          </ul>
          {hasFlag(block.prepare) ? <Flag /> : null}
        </section>
      ) : null}
      {steps.length ? (
        <section className="grid gap-2.5">
          <RuleTitle as="h3">Ընթացքը</RuleTitle>
          {/* Մեկ քայլը՝ առանց թվի, պարզ տեքստով */}
          {steps.length === 1 ? <p className={body}>{steps[0]}</p> : (
            <ol className="m-0 grid list-none p-0">
              {steps.map((line, index) => (
                <li key={index} className="relative flex gap-3 pb-3 last:pb-0">
                  {index < steps.length - 1 ? <span aria-hidden="true" className="absolute top-7 bottom-0 left-[13px] w-px bg-[rgb(176_125_46/30%)]" /> : null}
                  <span className="grid size-[27px] shrink-0 place-items-center rounded-full bg-[rgb(176_125_46/16%)] text-[13px] font-bold text-gold-bright">{index + 1}</span>
                  <span className={`${body} pt-0.5`}>{line}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}
      {block.prayer ? (
        <section className="grid gap-2.5">
          <RuleTitle as="h3">Տեքստ</RuleTitle>
          <p className={`${body} prayer-text whitespace-pre-line`}>{block.prayer}</p>
        </section>
      ) : null}
      {block.why ? <Frame title="Ինչու">{paragraphs(sentences(block.why)).map((part, index) => <QuoteSentence key={index} text={part} />)}</Frame> : null}
      {block.address ? <Frame title="Ինչպես դիմել">{paragraphs(sentences(block.address)).map((part, index) => <QuoteSentence key={index} text={part} />)}</Frame> : null}
      <AnswerExtras links={block.links} video={video} />
      {hymns ? <Link className="w-fit text-[14px] font-semibold text-gold-bright" to={`/church/sharakanner?hour=${block.id}`}>Շարականներ՝ {hymns} →</Link> : null}
    </div>
  );
}

/** Ամենահաճախ փնտրվողները։ */
/** «Սկսել այստեղից»՝ 3 արագ մուտք (տիրոջ ընտրած Բ տարբերակ, 2026-12-01)։ Այս ուղեցույցները ներքևի խմբերում չեն կրկնվում։ */
export const QUICK_LINKS: Array<{ title: string; slug: string; to: string; icon: LucideIcon }> = [
  { title: "Առաջին անգամ եկեղեցում", slug: "etiquette", to: "/church/etiquette", icon: DoorOpen },
  { title: "Ի՞նչ անել, երբ…", slug: "when", to: "/church/when", icon: Compass },
  { title: "Տոնացույց և պահքեր", slug: "calendar", to: "/church/calendar", icon: CalendarDays },
];

export type GuideNeighbor = { title: string; path: string } | null;

/** Էջի վերջում՝ «Նախորդը / Հաջորդը» նույն խմբում։ */
export function GuideNav({ prev, next }: { prev: GuideNeighbor; next: GuideNeighbor }) {
  if (!prev && !next) return null;
  // Երկուսն էլ կան՝ պիտակները («Նախորդը», «Հաջորդը») նույն գծին են, որ քարտերը սիմետրիկ երևան
  // (առաջ ամեն քարտ իր տեքստը կենտրոնացնում էր առանձին, և երկար վերնագրի դեպքում պիտակները շեղվում էին)։
  const tile = `paper-card grid min-h-[68px] gap-0.5 rounded-card px-3.5 py-3 text-inherit no-underline ${prev && next ? "content-start" : "content-center justify-items-center text-center"}`;
  return (
    <nav className={`mt-6 grid gap-2 ${prev && next ? "grid-cols-2" : "mx-auto w-full max-w-[260px]"}`} aria-label="Այլ ուղեցույցներ">
      {prev ? <Link className={tile} to={prev.path}><span className="flex items-center gap-1 text-[12px] text-muted"><ChevronLeft aria-hidden="true" size={14} />Նախորդը</span><strong className="text-[14.5px] leading-snug font-semibold text-ink">{prev.title}</strong></Link> : null}
      {next ? <Link className={`${tile} ${prev ? "text-right" : ""}`} to={next.path}><span className={`flex items-center gap-1 ${prev ? "justify-end" : "justify-center"} text-[12px] text-muted`}>Հաջորդը<ChevronRight aria-hidden="true" size={14} /></span><strong className="text-[14.5px] leading-snug font-semibold text-ink">{next.title}</strong></Link> : null}
    </nav>
  );
}

/** Ոսկե խաչ երկու մարող գծերի միջև (ինչպես բաժինների ներածություններում)։ */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center justify-center gap-2.5 text-gold ${className}`} aria-hidden="true">
      <span className="h-px w-16 bg-[linear-gradient(90deg,transparent,currentColor)]" />
      <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M5.2 0h1.6v4.4H11V6H6.8v6H5.2V6H1V4.4h4.2Z" /></svg>
      <span className="h-px w-16 bg-[linear-gradient(90deg,currentColor,transparent)]" />
    </span>
  );
}

/** Կենտրոնացված փոքր վերնագիր՝ երկու կողմից մարող գծերով։ */
export function RuleTitle({ children, id, as: Tag = "h2" }: { children: ReactNode; id?: string; as?: "h2" | "h3" }) {
  return (
    <Tag id={id} className="m-0 flex items-center gap-3 text-center text-[12px] font-bold tracking-[1.6px] text-gold uppercase">
      <span aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(90deg,transparent,rgb(176_125_46/55%))]" />
      <span className="max-w-[75%]">{children}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(90deg,rgb(176_125_46/55%),transparent)]" />
    </Tag>
  );
}

/** Պատկերակ՝ բարակ ոսկե օղակով (գլխավոր էջի քարտերի նման)։ */
export const ringIcon = "grid shrink-0 place-items-center rounded-full border border-[rgb(217_181_111/38%)] bg-[radial-gradient(circle_at_35%_30%,rgb(255_255_255/18%),transparent_65%)] text-gold-bright shadow-[inset_0_1px_0_rgb(255_255_255/18%)]";

/** «Այսօր»՝ մեկ բարակ տող. տոնը և պահքը, սեղմելով՝ տոնացույց։ */
export function TodayPlate({ today }: { today: ReturnType<typeof todayLine> }) {
  const title = today.feasts.join(" · ");
  return (
    <Link className="paper-card flex min-h-12 items-center gap-2.5 rounded-card px-4 py-2.5 text-inherit no-underline" to={`/church/calendar#${today.day}`}>
      <span className="shrink-0 text-[11px] font-bold tracking-[1.6px] text-gold uppercase">Այսօր</span>
      <span className="shrink-0 text-[12.5px] text-muted">{dayMonth(today.day)}</span>
      <span className="min-w-0 flex-1 text-[14px] leading-snug text-ink">
        {title || (today.fast ? "" : "Տոն կամ պահք չկա")}
        {today.fast ? <span className="inline-flex items-center gap-1 whitespace-nowrap">{title ? " · " : ""}<Leaf aria-hidden="true" size={13} className="text-success" />{today.fast}</span> : null}
      </span>
      <ChevronRight className="shrink-0 text-gold" aria-hidden="true" size={17} />
    </Link>
  );
}
