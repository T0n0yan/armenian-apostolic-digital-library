import { ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "react-router";
import { ChurchIcon } from "../etiquette-ui";
import { ringIcon } from "../guide-parts";
import { TextWithLists } from "../text-with-lists";
import { onSummaryClick } from "../../utils/smooth-details";

export type SectionRow = { key: string; title: string; text: string; to: string; icon?: string };
export type ShortQuestion = { id: number; question: string; answer: string };

export const sectionH2 = "m-0 px-1 font-noto text-xl leading-tight font-semibold text-ink";

/** Մեծ տողերի ցուցակ (բաժիններ կամ ենթաթեմաներ)՝ վերնագիր + մեկ տող բացատրություն, լայն էկրանին 2 սյունակ։ */
export function SectionRows({ rows }: { rows: SectionRow[] }) {
  return (
    <div className="@container">
      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 @min-[40rem]:auto-rows-fr @min-[40rem]:grid-cols-2 @min-[40rem]:gap-3">
        {rows.map((row) => (
          <li key={row.key} className="grid">
            <Link className="paper-card flex min-h-[72px] items-center gap-3 rounded-card px-4 py-3.5 text-inherit no-underline" to={row.to}>
              {row.icon ? <span className={`${ringIcon} size-10`} aria-hidden="true"><ChurchIcon icon={row.icon} size={19} /></span> : null}
              <span className="grid min-w-0 flex-1 gap-0.5">
                <strong className="font-noto text-base leading-snug font-semibold text-ink">{row.title}</strong>
                <span className="text-sm leading-snug text-muted">{row.text}</span>
              </span>
              <ArrowRight className="row-arrow shrink-0 text-gold" aria-hidden="true" size={17} strokeWidth={1.8} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Բացվող հարցեր (ստանդարտը՝ DESIGN.md). պատասխանը նույնն է, ինչ /church/questions-ում (մեկ աղբյուր՝ guide_questions)։ */
export function QuestionRows({ items }: { items: ShortQuestion[] }) {
  return (
    <ul className="paper-card m-0 list-none overflow-hidden rounded-card p-0">
      {items.map((item, index) => (
        <li key={item.id} className={index ? "border-t border-edge" : ""}>
          <details>
            <summary onClick={onSummaryClick} className="paper-row flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1 font-noto text-base leading-snug font-semibold text-ink">{item.question}</span>
              <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
            </summary>
            <div className="grid gap-2 px-4 pb-4">
              <TextWithLists className="reading-body text-base leading-[1.65] text-ink" text={item.answer} />
              <Link className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-gold-bright" to={`/church/questions#q-${item.id}`}>Ավելին →</Link>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

/** Էջի վերջի տողը՝ մեկ անգամ (ոչ թե ամեն պատասխանի տակ)։ */
export function PriestNote() {
  return (
    <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-sm leading-relaxed text-muted">
      Այս բաժինը հիմնված է Հայ Առաքելական Եկեղեցու հոգևորականների գրքերի վրա։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
    </p>
  );
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի ընդհանուր մասերը՝ բաժինների մեծ տողեր, բացվող հարցեր, վերջի նշում.
// օգտագործում են /church (church.tsx) և բաժնի էջը (church-section.tsx)։
