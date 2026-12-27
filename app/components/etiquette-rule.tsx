// «Վարք եկեղեցում» թեմայի էջի կանոնի մասերը. աղոթք, «Ավելին», բացվող կանոն։
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { tidyTitle } from "../utils/guide-more";
import { onSummaryClick } from "../utils/smooth-details";
import type { EtiquetteRule } from "../data/etiquette";

/** Աղոթքը՝ ինչպես կայքի աղոթքների էջում. թռչնատառ և գրքի տառատեսակ։ */
export function PrayerText({ text }: { text: string }) {
  const body = text.replace(/^«/, "").replace(/»։?$/, "");
  return (
    <div className="prayer-layout reading-body">
      <p className="layout-paragraph layout-font-book m-0 whitespace-pre-line text-base leading-[1.85] text-ink">
        <span className="ornate-initial">{body.charAt(0)}</span>{body.slice(1)}
      </p>
    </div>
  );
}

export const divider = "border-t border-[rgb(150_110_50/14%)]";
export const kindText: Record<string, string> = { canon: "text-success", tradition: "text-gold-bright", advice: "text-muted", superstition: "text-danger" };

/** «Ավելին»՝ կանոնի խորը բացատրությունը, փակ է, մինչև ընթերցողը չբացի։ */
export function RuleMore({ rule }: { rule: EtiquetteRule }) {
  if (!rule.more?.length) return null;
  return (
    <details className="border-t border-[rgb(150_110_50/18%)]">
      <summary onClick={onSummaryClick} className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-semibold text-gold-bright [&::-webkit-details-marker]:hidden">
        Ավելին՝ ծագումը, խորհուրդը, հարցեր
        <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
      </summary>
      <div className="grid gap-4 pt-1 pb-2">
        {rule.more.map((part) => (
          <section key={part.title} className="grid gap-1.5">
            <h3 className="v3-sub m-0!">{tidyTitle(part.title)}</h3>
            <p className="reading-body m-0 whitespace-pre-line text-ink">{part.text}</p>
          </section>
        ))}
      </div>
    </details>
  );
}

/** Մեկ կանոն՝ բացվող տող. վերնագիրը միշտ երևում է, պատասխանը՝ սեղմելով։ */
export function RuleItem({ rule, first, open, icon, children }: { rule: EtiquetteRule; first: boolean; open: boolean; icon: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!open || !ref.current) return;
    ref.current.open = true;
    ref.current.scrollIntoView({ block: "center" });
  }, [open]);
  return (
    <details ref={ref} id={rule.id} className={`v3-rule group scroll-mt-24 ${first ? "" : divider}`}>
      <summary onClick={onSummaryClick} className="paper-row flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        {icon}
        <span className="flex-1 text-body-sm leading-snug font-semibold text-ink">{rule.title}</span>
        <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
      </summary>
      <div className="grid gap-2.5 px-4 pb-4">{children}</div>
    </details>
  );
}

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում» թեմայի կանոնի մասերը (աղոթք, «Ավելին», բացվող կանոն). կանչում է church-v3/topics.tsx-ը։
