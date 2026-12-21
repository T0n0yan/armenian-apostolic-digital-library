import type { Situation } from "../../data/situations";
import { SITUATION_ICONS } from "../church-hub";
import { ringIcon } from "../guide-parts";
import { EditTextLink } from "../edit-text-link";

const h3 = "m-0 text-sm font-semibold text-muted";

/**
 * «Ի՞նչ անել»՝ իրավիճակի քայլերը, ինչ նախապատրաստել և ում դիմել (տվյալները՝ app/data/situations.ts, մեկ տեղում).
 * Ցույց է տրվում թեմայի էջում (օր. «Երեխա է ծնվել»՝ Մկրտության էջում) և իրավիճակի առանձին էջում։
 */
export function SituationSteps({ item, level = 2 }: { item: Situation; level?: 1 | 2 }) {
  const Icon = SITUATION_ICONS[item.icon];
  const Title = level === 1 ? "h1" : "h2";
  // Ենթավերնագրերը՝ մեկ մակարդակ ներքև (h1-ի տակ՝ h2), որ էկրանի ընթերցիչը ճիշտ կարդա կառուցվածքը
  const Sub = level === 1 ? "h2" : "h3";
  return (
    <article data-find-group className="paper-card grid gap-4 rounded-card px-4 py-4 min-[560px]:px-5" id={`when-${item.id}`} aria-labelledby={`${item.id}-title`}>
      <header className="flex items-center gap-3">
        <span className={`${ringIcon} size-11`} aria-hidden="true"><Icon size={21} strokeWidth={1.7} /></span>
        <Title className={`m-0 font-noto leading-tight font-semibold text-ink ${level === 1 ? "text-[1.625rem] min-[560px]:text-[1.875rem]" : "text-xl"}`} id={`${item.id}-title`}>
          {level === 1 ? item.title : `Ի՞նչ անել, երբ ${item.title.charAt(0).toLocaleLowerCase("hy")}${item.title.slice(1)}`}
        </Title>
      </header>
      <p className="reading-body m-0 text-base leading-[1.65] text-ink">{item.short}</p>

      <section className="grid gap-1.5">
        <Sub className={h3}>Քայլեր</Sub>
        <ol className="reading-body m-0 grid list-decimal gap-1.5 pl-6 text-base leading-[1.6] text-ink marker:font-semibold marker:text-gold">
          {item.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>

      <section className="grid gap-1.5">
        <Sub className={h3}>Ի՞նչ նախապատրաստել</Sub>
        <ul className="reading-body m-0 grid list-disc gap-1 pl-6 text-base leading-[1.6] text-ink marker:text-gold">
          {item.prepare.map((thing) => <li key={thing}>{thing}</li>)}
        </ul>
      </section>

      <section className="grid gap-1.5">
        <Sub className={h3}>Ո՞ւմ դիմել</Sub>
        <p className="reading-body m-0 text-base leading-[1.6] text-ink">{item.whom}</p>
      </section>
      <EditTextLink editKey={`situation:${item.id}`} />
    </article>
  );
}

// Ինչ է անում այս ֆայլը. իրավիճակի «Ի՞նչ անել» քարտը (քայլեր, նախապատրաստել, ում դիմել).
// Տիրոջ համար՝ «Խմբագրել տեքստը» հղում։ Կանչում են խորհրդի մանրամասն էջը, ուղեցույցի էջերը (Թաղում, Ծիսակարգեր) և «Վարք եկեղեցում» էջը։
