// «Վարք եկեղեցում» թեմայի էջի կանոնի մասերը. աղոթք, հղումներ, «Ավելին», բացվող կանոն։
import { ChevronDown, ExternalLink, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRevalidator } from "react-router";
import { onSummaryClick } from "../utils/smooth-details";
import { SourceText } from "./etiquette-ui";
import { fieldControl, primaryButton } from "./ui-styles";
import type { EtiquetteRule } from "../data/etiquette";
import type { EtiquetteLink } from "../data/etiquette-links.server";

/** Աղոթքը՝ ինչպես կայքի աղոթքների էջում. թռչնատառ և գրքի տառատեսակ։ */
export function PrayerText({ text }: { text: string }) {
  const body = text.replace(/^«/, "").replace(/»։?$/, "");
  return (
    <div className="prayer-layout reading-body">
      <p className="layout-paragraph layout-font-book m-0 whitespace-pre-line text-[16.5px] leading-[1.85] text-ink">
        <span className="ornate-initial">{body.charAt(0)}</span>{body.slice(1)}
      </p>
    </div>
  );
}

/** Կանոնին կցված հղումները և ադմինի համար՝ ավելացնել/ջնջել։ */
export function RuleLinks({ topic, ruleId, links, canEdit }: { topic: string; ruleId: string; links: EtiquetteLink[]; canEdit: boolean }) {
  const revalidator = useRevalidator();
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(body: object) {
    setBusy(true); setError("");
    const response = await fetch("/api/etiquette-links", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const result = await response?.json().catch(() => null) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (!result?.ok) { setError(result?.error === "bad-url" ? "Հասցեն սխալ է (պետք է սկսվի https://-ով)։" : "Չստացվեց, փորձեք նորից։"); return false; }
    revalidator.revalidate();
    return true;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (await send({ action: "add", topic, ruleId, url: form.get("url"), title: form.get("title") })) setAdding(false);
  }
  if (!links.length && !canEdit) return null;
  return (
    <div className="grid min-w-0 gap-1.5">
      {links.length ? <span className="text-[12px] font-semibold text-muted">Տես նաև</span> : null}
      {links.map((link) => (
        <span key={link.id} className="flex min-w-0 items-center gap-2">
          <a className="inline-flex min-w-0 items-center gap-1.5 text-[14px] text-gold-bright underline-offset-2 hover:underline" href={link.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" size={14} className="shrink-0" /><span className="truncate">{link.title}</span>
          </a>
          {canEdit ? <button type="button" className="grid size-7 shrink-0 place-items-center rounded-full text-muted hover:text-danger" aria-label={`Ջնջել «${link.title}» հղումը`} disabled={busy}
            onClick={() => { if (window.confirm("Ջնջե՞լ այս հղումը")) void send({ action: "delete", id: link.id }); }}><X aria-hidden="true" size={14} /></button> : null}
        </span>
      ))}
      {canEdit && !adding ? (
        <button type="button" className="inline-flex w-fit items-center gap-1 text-[12.5px] font-semibold text-muted hover:text-gold-bright" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" size={14} />Ավելացնել հղում
        </button>
      ) : null}
      {canEdit && adding ? (
        <form className="grid gap-2" onSubmit={submit}>
          <input className={fieldControl} name="url" type="url" inputMode="url" required placeholder="https://…" aria-label="Հղման հասցեն" />
          <input className={fieldControl} name="title" maxLength={120} placeholder="Անուն (օր.՝ տեսանյութ Հաղորդության մասին)" aria-label="Հղման անունը" />
          <span className="flex gap-2">
            <button type="submit" className={primaryButton} disabled={busy}>Պահել</button>
            <button type="button" className="rounded-button px-3.5 py-2 text-[13.5px] text-muted" onClick={() => { setAdding(false); setError(""); }}>Չեղարկել</button>
          </span>
        </form>
      ) : null}
      {error ? <span className="text-[12.5px] text-danger" role="alert">{error}</span> : null}
    </div>
  );
}

export const divider = "border-t border-[rgb(150_110_50/14%)]";
export const kindText: Record<string, string> = { canon: "text-success", tradition: "text-gold-bright", advice: "text-muted", superstition: "text-danger" };

/** «Ավելին»՝ կանոնի խորը բացատրությունը, փակ է, մինչև ընթերցողը չբացի։ */
export function RuleMore({ rule }: { rule: EtiquetteRule }) {
  if (!rule.more?.length) return null;
  return (
    <details className="group/more rounded-button border border-[rgb(150_110_50/18%)]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2 text-[14px] font-semibold text-gold-bright [&::-webkit-details-marker]:hidden">
        Ավելին՝ ծագումը, խորհուրդը, հարցեր
        <ChevronDown className="shrink-0 transition-transform group-open/more:rotate-180" aria-hidden="true" size={16} />
      </summary>
      <div className="grid gap-4 px-3.5 pt-1 pb-3.5">
        {rule.more.map((part) => (
          <section key={part.title} className="grid gap-1.5">
            <h3 className="m-0 text-[14.5px] font-semibold text-ink">{part.title}</h3>
            <p className="reading-body m-0 whitespace-pre-line text-[14.5px] leading-[1.7] text-ink">{part.text}</p>
          </section>
        ))}
        {rule.sources?.length ? (
          <div className="grid gap-1 border-t border-[rgb(150_110_50/14%)] pt-2.5 text-[12.5px] leading-relaxed text-muted">
            <span className="font-semibold">Աղբյուրներ</span>
            {rule.sources.map((source) => <span key={source}><SourceText text={source} /></span>)}
          </div>
        ) : null}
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
    <details ref={ref} id={rule.id} className={`group scroll-mt-24 ${first ? "" : divider}`}>
      <summary onClick={onSummaryClick} className="paper-row flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        {icon}
        <span className="flex-1 text-[15.5px] leading-snug font-semibold text-ink">{rule.title}</span>
        <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
      </summary>
      <div className="grid gap-2.5 px-4 pb-4 pl-[50px]">{children}</div>
    </details>
  );
}

/** Վարքի մեկ բաժին. ինչ անել (✓), սխալ կարծիքներ (✕), հարցեր, այլ բաժիններ։ */

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում» թեմայի կանոնի մասերը (աղոթք, հղումներ, «Ավելին», բացվող կանոն). կանչում է etiquette-topic.tsx-ը։
