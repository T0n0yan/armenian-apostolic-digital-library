import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/church-when-item";
import { SITUATION_ICONS } from "../components/church-hub";
import { useChurchSearchSheet } from "../components/church-search";
import { ringIcon } from "../components/guide-parts";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { TextWithLists } from "../components/text-with-lists";
import { CHURCH_TITLE } from "../data/church";
import { SITUATIONS, type Situation } from "../data/situations";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";
import { onSummaryClick } from "../utils/smooth-details";

const LIST_TITLE = "Ի՞նչ անել, երբ…";

export function loader({ params }: Route.LoaderArgs) {
  const index = SITUATIONS.findIndex((item) => item.id === params.id);
  if (index < 0) throw new Response("Not Found", { status: 404 });
  return { index };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const item = loaderData ? SITUATIONS[loaderData.index] : null;
  if (!item) return [{ title: `${LIST_TITLE} — Apostolic.am` }];
  return seoMeta({
    title: `${item.title} — ${LIST_TITLE} — Apostolic.am`,
    description: item.short,
    path: `/church/when/${item.id}`,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: LIST_TITLE, path: "/church/when" }, { name: item.title, path: `/church/when/${item.id}` }])],
  });
}

const h2 = "m-0 text-sm font-semibold text-muted";

/** Մեկ իրավիճակ՝ միասնական ձևանմուշով։ */
function SituationBlock({ item }: { item: Situation }) {
  const Icon = SITUATION_ICONS[item.icon];
  return (
    <article className="paper-card grid gap-4 rounded-card px-4 py-4 min-[560px]:px-5" aria-labelledby={`${item.id}-title`}>
      <header className="flex items-center gap-3">
        <span className={`${ringIcon} size-11`} aria-hidden="true"><Icon size={21} strokeWidth={1.7} /></span>
        <h1 className="m-0 font-noto text-[1.625rem] leading-tight font-semibold text-ink min-[560px]:text-[1.875rem]" id={`${item.id}-title`}>{item.title}</h1>
      </header>
      <p className="reading-body m-0 text-base leading-[1.65] text-ink">{item.short}</p>

      <section className="grid gap-1.5">
        <h2 className={h2}>Քայլեր</h2>
        <ol className="reading-body m-0 grid list-decimal gap-1.5 pl-6 text-base leading-[1.6] text-ink marker:font-semibold marker:text-gold">
          {item.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>

      <section className="grid gap-1.5">
        <h2 className={h2}>Ինչ նախապատրաստել</h2>
        <ul className="reading-body m-0 grid list-disc gap-1 pl-6 text-base leading-[1.6] text-ink marker:text-gold">
          {item.prepare.map((thing) => <li key={thing}>{thing}</li>)}
        </ul>
      </section>

      <section className="grid gap-1.5">
        <h2 className={h2}>Ում դիմել</h2>
        <p className="reading-body m-0 text-base leading-[1.6] text-ink">{item.whom}</p>
      </section>

      {item.faq.length ? (
        <section className="grid gap-1.5">
          <h2 className={h2}>Հաճախ տրվող հարցեր</h2>
          <ul className="m-0 list-none rounded-control border border-edge p-0">
            {item.faq.map((faq, index) => (
              <li key={faq.q} className={index ? "border-t border-edge" : ""}>
                <details className="group">
                  <summary onClick={onSummaryClick} className="paper-row flex min-h-11 cursor-pointer list-none items-center gap-3 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1 text-base leading-snug font-semibold text-ink">{faq.q}</span>
                    <ChevronDown className="disclosure-chevron" aria-hidden="true" size={17} />
                  </summary>
                  <div className="grid gap-2 px-3 pb-3"><TextWithLists className="reading-body text-base leading-[1.6] text-ink" text={faq.a} /></div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-1">
        <h2 className={h2}>Կապված էջեր</h2>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 p-0">
          {item.related.map((link) => <li key={link.url}><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to={link.url}>{link.title} →</Link></li>)}
        </ul>
      </section>
    </article>
  );
}

/** Մեկ իրավիճակ՝ առանձին էջում (/church/when/<id>), ներքևում՝ նախորդը/հաջորդը և բոլորը։ */
export default function ChurchWhenItem({ loaderData }: Route.ComponentProps) {
  const item = SITUATIONS[loaderData.index];
  const previous = SITUATIONS[loaderData.index - 1];
  const next = SITUATIONS[loaderData.index + 1];
  const search = useChurchSearchSheet();
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church/when" backLabel={LIST_TITLE} title="" onSearch={search.open} />
      {search.sheet}
      <div className="mt-3"><SituationBlock item={item} /></div>
      <nav className="mt-5 grid gap-2 min-[560px]:grid-cols-2" aria-label="Այլ իրավիճակներ">
        {previous ? (
          <Link className="paper-card flex min-h-14 items-center gap-2 rounded-card px-4 py-2.5 text-inherit no-underline" to={`/church/when/${previous.id}`}>
            <ArrowLeft aria-hidden="true" size={17} className="shrink-0 text-gold" />
            <span className="grid min-w-0"><span className="text-sm text-muted">Նախորդը</span><span className="font-semibold text-ink">{previous.title}</span></span>
          </Link>
        ) : <span className="hidden min-[560px]:block" />}
        {next ? (
          <Link className="paper-card flex min-h-14 items-center justify-end gap-2 rounded-card px-4 py-2.5 text-right text-inherit no-underline" to={`/church/when/${next.id}`}>
            <span className="grid min-w-0"><span className="text-sm text-muted">Հաջորդը</span><span className="font-semibold text-ink">{next.title}</span></span>
            <ArrowRight aria-hidden="true" size={17} className="shrink-0 text-gold" />
          </Link>
        ) : null}
      </nav>
      <p className="mt-4 mb-0 text-center"><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/church/when">Բոլոր իրավիճակները</Link></p>
      <p className="mx-auto mt-5 mb-0 max-w-[560px] text-center text-sm leading-relaxed text-muted">
        Բովանդակությունը ստուգվում է հոգևորականի կողմից։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
      </p>
    </PageShell>
  );
}
