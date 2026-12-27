import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { AnswerExtras } from "./answer-extras";
import { GUIDE_TAGS, type GuideBlock } from "../utils/guides";
import { findQuote, sentences, stepList } from "../utils/guide-view";

const body = "reading-body m-0 text-body-sm leading-[1.7] text-ink";

/** Պիտակ (Կանոն / Ավանդույթ) և «Երբ»՝ փոքր չիպեր։ */
export function BlockChips({ block, draft }: { block: GuideBlock; draft?: boolean }) {
  if (!block.tag && !block.when && !draft) return null;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {block.tag ? <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-sm font-bold ${GUIDE_TAGS[block.tag].className}`}>{GUIDE_TAGS[block.tag].label}</span> : null}
      {draft ? <span className="rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-sm font-bold text-danger">⚑ Ճշտել</span> : null}
      {/* Փակ քարտում «Երբ»-ը մեկ տող է, որ փակ քարտերը նույն բարձրության լինեն (բացվելիս՝ ամբողջը) */}
      {block.when ? <span className="flex basis-full items-start gap-1.5 text-sm leading-snug text-muted"><CalendarDays aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-gold" /><span className="line-clamp-1 group-open:line-clamp-none">{block.when}</span></span> : null}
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
        <span className="font-noto text-lg leading-[1.6] text-balance text-ink">«{quote.quote}»</span>
        <figcaption className="text-sm font-semibold text-gold-bright">{quote.ref}{quote.after.replace(/^։$/u, "")}</figcaption>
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
const diamond = <span aria-hidden="true" className="mt-2.5 size-[6px] shrink-0 rotate-45 rounded-[1px] bg-gold" />;

/** «⚑ Ճշտել» նշանը տեքստում՝ կետ չէ, այլ փոքր պիտակ ցուցակի տակ։ */
const FLAG = /\s*⚑\s*Ճշտել\.?\s*/gu;
const hasFlag = (text: string) => /⚑\s*Ճշտել/u.test(text);
const listItems = (text: string) => sentences(text.replace(FLAG, " ")).map((line) => line.replace(/^[-–•]\s+/u, "")).filter(Boolean);
function Flag() {
  return <span className="w-fit rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-sm font-bold text-danger">⚑ Ճշտել</span>;
}

/** «Ինչո՞ւ», «Ինչպե՞ս դիմել»՝ մեղմ ոսկեգույն ֆոնով մաս քարտի ներսում (տիրոջ ընտրած «Ա» տարբերակ, 2026-12-23)։ */
function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid min-w-0 gap-1.5 rounded-button bg-[rgb(217_181_111/16%)] px-4 pt-3 pb-3.5">
      <h3 className="m-0 text-sm font-bold text-gold-bright">{title}</h3>
      {children}
    </section>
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

/** Քայլերը՝ շրջանակի մեջ համարով, իրար կապող բարակ գծով։ */
export function Steps({ lines }: { lines: string[] }) {
  return (
    <ol className="m-0 grid list-none p-0">
      {lines.map((line, index) => (
        <li key={index} className="relative flex gap-3 pb-3 last:pb-0">
          {index < lines.length - 1 ? <span aria-hidden="true" className="absolute top-7 bottom-0 left-[13px] w-px bg-[rgb(176_125_46/30%)]" /> : null}
          <span className="grid size-[27px] shrink-0 place-items-center rounded-full bg-[rgb(176_125_46/16%)] text-sm font-bold text-gold-bright">{index + 1}</span>
          <span className={`${body} pt-0.5`}>{line}</span>
        </li>
      ))}
    </ol>
  );
}

/** Բլոկի մասերը՝ ըստ իմաստի. ինչ է, ցուցակ, քայլեր, տեքստ, «Ինչու» շրջանակ։ */
export function BlockParts({ block, video, bare = false }: { block: GuideBlock; video?: string; /** Մասի վերնագիրն արդեն քարտի վրա է։ */ bare?: boolean }) {
  const steps = block.steps ? stepList(block.steps) : [];
  return (
    <div className="grid gap-4">
      {block.text ? <TextParts text={block.text} /> : null}
      {block.prepare ? (
        <section className="grid gap-2.5">
          {bare ? null : <RuleTitle as="h3">Ինչպե՞ս պատրաստվել</RuleTitle>}
          <ul className="m-0 grid list-none gap-2 p-0">
            {listItems(block.prepare).map((line, index) => <li key={index} className="flex gap-3">{diamond}<span className={body}>{line}</span></li>)}
          </ul>
          {hasFlag(block.prepare) ? <Flag /> : null}
        </section>
      ) : null}
      {steps.length ? (
        <section className="grid gap-2.5">
          {bare ? null : <RuleTitle as="h3">Ընթացքը</RuleTitle>}
          {/* Մեկ քայլը՝ առանց թվի, պարզ տեքստով */}
          {steps.length === 1 ? <p className={body}>{steps[0]}</p> : <Steps lines={steps} />}
        </section>
      ) : null}
      {block.prayer ? (
        <section className="grid gap-2.5">
          {bare ? null : <RuleTitle as="h3">Տեքստ</RuleTitle>}
          <p className={`${body} prayer-text whitespace-pre-line`}>{block.prayer}</p>
        </section>
      ) : null}
      {block.why ? <Frame title="Ինչո՞ւ">{paragraphs(sentences(block.why)).map((part, index) => <QuoteSentence key={index} text={part} />)}</Frame> : null}
      {block.address ? <Frame title="Ինչպե՞ս դիմել">{paragraphs(sentences(block.address)).map((part, index) => <QuoteSentence key={index} text={part} />)}</Frame> : null}
      <AnswerExtras links={block.links} video={video} />
    </div>
  );
}

/** Ամենահաճախ փնտրվողները։ */
/** «Սկսել այստեղից»՝ 3 արագ մուտք (տիրոջ ընտրած Բ տարբերակ, 2026-12-01)։ Այս ուղեցույցները ներքևի խմբերում չեն կրկնվում։ */

export type GuideNeighbor = { title: string; path: string } | null;

/** Էջի վերջում՝ «Նախորդը / Հաջորդը» նույն խմբում։ */
export function GuideNav({ prev, next }: { prev: GuideNeighbor; next: GuideNeighbor }) {
  if (!prev && !next) return null;
  // Երկուսն էլ կան՝ պիտակները («Նախորդը», «Հաջորդը») նույն գծին են, որ քարտերը սիմետրիկ երևան
  // (առաջ ամեն քարտ իր տեքստը կենտրոնացնում էր առանձին, և երկար վերնագրի դեպքում պիտակները շեղվում էին)։
  const tile = `paper-card grid min-h-17 gap-0.5 rounded-card px-3.5 py-3 text-inherit no-underline ${prev && next ? "content-start" : "content-center justify-items-center text-center"}`;
  return (
    <nav className={`mt-6 grid gap-2 ${prev && next ? "grid-cols-2" : "mx-auto w-full max-w-[260px]"}`} aria-label="Այլ ուղեցույցներ">
      {prev ? <Link className={tile} to={prev.path}><span className="flex items-center gap-1 text-sm text-muted"><ChevronLeft aria-hidden="true" size={14} />Նախորդը</span><strong className="text-sm leading-snug font-semibold text-ink">{prev.title}</strong></Link> : null}
      {next ? <Link className={`${tile} ${prev ? "text-right" : ""}`} to={next.path}><span className={`flex items-center gap-1 ${prev ? "justify-end" : "justify-center"} text-sm text-muted`}>Հաջորդը<ChevronRight aria-hidden="true" size={14} /></span><strong className="text-sm leading-snug font-semibold text-ink">{next.title}</strong></Link> : null}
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
    <Tag id={id} className="m-0 flex items-center gap-3 text-center text-sm font-semibold tracking-normal text-gold">
      <span aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(90deg,transparent,rgb(176_125_46/55%))]" />
      <span className="max-w-[75%]">{children}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(90deg,rgb(176_125_46/55%),transparent)]" />
    </Tag>
  );
}

/** Պատկերակ՝ բարակ ոսկե օղակով (գլխավոր էջի քարտերի նման)։ */
export const ringIcon = "grid shrink-0 place-items-center rounded-full border border-[rgb(217_181_111/38%)] bg-[radial-gradient(circle_at_35%_30%,rgb(255_255_255/18%),transparent_65%)] text-gold-bright shadow-[inset_0_1px_0_rgb(255_255_255/18%)]";

// Ինչ է անում այս ֆայլը. ուղեցույցի բլոկի մասերը (պատրաստություն, ընթացք, «Ինչո՞ւ», հղումներ). կանչում են /church/<ուղեցույց> էջերը։
