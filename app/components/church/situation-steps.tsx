import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import type { OpenSituation } from "../../church-v3/types";
import { hashId } from "../../utils/hash-id";
import { onSummaryClick } from "../../utils/smooth-details";
import { SITUATION_ICONS } from "../church-hub";
import { ringIcon } from "../guide-parts";
import { EditTextLink } from "../edit-text-link";

const sub = "m-0 text-sm font-semibold text-gold";
const text = "reading-body m-0 text-base leading-relaxed text-ink";

/** Քայլեր, ինչ նախապատրաստել, ում դիմել և (թեմայի էջում) հարցերը (մեկ տեղում՝ app/data/situations.ts)։ */
function StepsBody({ item, Sub, withFaq = false }: { item: OpenSituation; Sub: "h2" | "h3"; withFaq?: boolean }) {
  return (
    <div className="grid gap-4">
      <section className="grid gap-1.5">
        <Sub className={sub}>Քայլեր</Sub>
        <ol className={`${text} grid list-decimal gap-1.5 pl-6 marker:font-semibold marker:text-gold`}>
          {item.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>
      <section className="grid gap-1.5">
        <Sub className={sub}>Ի՞նչ նախապատրաստել</Sub>
        <ul className={`${text} grid list-disc gap-1 pl-6 marker:text-gold`}>
          {item.prepare.map((thing) => <li key={thing}>{thing}</li>)}
        </ul>
      </section>
      <section className="grid gap-1.5">
        <Sub className={sub}>Ո՞ւմ դիմել</Sub>
        <p className={text}>{item.whom}</p>
      </section>
      {/* Թեմայի էջում հարցերը քարտի ներսում են (առանձին էջում՝ ներքևում, բացվող ցուցակով) */}
      {withFaq && item.faq?.length ? (
        <section className="grid gap-2">
          <Sub className={sub}>Հարցեր</Sub>
          {item.faq.map((faq) => (
            <div key={faq.q} className="grid gap-0.5">
              <p className="m-0 font-noto text-base leading-snug font-semibold text-ink">{faq.q}</p>
              <p className={text}>{faq.a}</p>
            </div>
          ))}
        </section>
      ) : null}
      <EditTextLink editKey={`situation:${item.id}`} />
    </div>
  );
}

/**
 * «Ի՞նչ անել, երբ…»։ Թեմայի էջում (Մկրտություն, Թաղում…)՝ ծալված քարտ. երևում է կարճ պատասխանը,
 * քայլերը բացվում են սեղմելիս (2026-12-22, որ էջի բուն բովանդակությունը վերևում լինի)։
 * #when-<id> հասցեով եկածը միանգամից բաց է։ Իրավիճակի առանձին էջում (`standalone`)՝ միշտ բաց։
 */
export function SituationSteps({ item, standalone = false }: { item: OpenSituation; standalone?: boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const id = `when-${item.id}`;
  useEffect(() => {
    if (ref.current && hashId(window.location.hash) === id) ref.current.open = true;
  }, [id]);
  if (standalone) {
    return <article data-find-group className="paper-card rounded-card p-4 min-[560px]:px-5" id={id}><StepsBody item={item} Sub="h2" /></article>;
  }
  const Icon = SITUATION_ICONS[item.icon];
  return (
    <details ref={ref} data-find-group className="paper-card group scroll-mt-4 rounded-card" id={id}>
      {/* Վերևի տողում՝ պատկերակ, վերնագիր, սլաք, տակը՝ կարճ պատասխանը ամբողջ լայնությամբ */}
      <summary onClick={onSummaryClick} className="grid cursor-pointer list-none gap-2 px-4 py-4 min-[560px]:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-3">
          <span className={`${ringIcon} size-11`} aria-hidden="true"><Icon size={21} strokeWidth={1.7} /></span>
          <h2 className="m-0 min-w-0 flex-1 font-noto text-lg leading-snug font-semibold text-ink">
            {`Ի՞նչ անել, երբ ${item.title.charAt(0).toLocaleLowerCase("hy")}${item.title.slice(1)}`}
          </h2>
          <ChevronDown className="disclosure-chevron" aria-hidden="true" size={19} />
        </span>
        <span className={text}>{item.short}</span>
        <span className="text-sm font-semibold text-gold-bright group-open:hidden">Քայլ առ քայլ ({item.steps.length})</span>
      </summary>
      <div className="px-4 pb-4 min-[560px]:px-5"><StepsBody item={item} Sub="h3" withFaq /></div>
    </details>
  );
}

// Ինչ է անում այս ֆայլը. «Ի՞նչ անել, երբ…» քարտը (քայլեր, նախապատրաստել, ում դիմել), տիրոջ համար՝ «Խմբագրել տեքստը»։
// Ծալված ձևով կանչում են խորհրդի մանրամասն էջը, ուղեցույցի էջերը (Թաղում, Ծիսակարգեր) և «Վարք եկեղեցում»-ը, բաց ձևով՝ /church/when/:id։
