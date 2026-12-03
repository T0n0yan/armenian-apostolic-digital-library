import { ChevronDown } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/church-when";
import { SITUATION_ICONS } from "../components/church-hub";
import { useChurchSearchSheet } from "../components/church-search";
import { ringIcon } from "../components/guide-parts";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_TITLE } from "../data/church";
import { SITUATIONS, type Situation } from "../data/situations";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";

const TITLE = "Ի՞նչ անել, երբ…";

export function meta({}: Route.MetaArgs) {
  return seoMeta({
    title: `${TITLE} — ${CHURCH_TITLE} — Apostolic.am`,
    description: "Երեխա է ծնվել, ամուսնություն, մահ, խոստովանություն, տնօրհնեք, առաջին անգամ եկեղեցում՝ ինչ անել քայլ առ քայլ։",
    path: "/church/when",
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: TITLE, path: "/church/when" }])],
  });
}

const h3 = "m-0 text-sm font-semibold text-muted";

/** Մեկ իրավիճակ՝ միասնական ձևանմուշով։ */
function SituationBlock({ item }: { item: Situation }) {
  const Icon = SITUATION_ICONS[item.icon];
  return (
    <article id={item.id} className="paper-card grid scroll-mt-24 gap-4 rounded-card px-4 py-4 min-[560px]:px-5" aria-labelledby={`${item.id}-title`}>
      <header className="flex items-center gap-3">
        <span className={`${ringIcon} size-11`} aria-hidden="true"><Icon size={21} strokeWidth={1.7} /></span>
        <h2 className="m-0 font-noto text-xl leading-tight font-semibold text-ink" id={`${item.id}-title`}>{item.title}</h2>
      </header>
      <p className="reading-body m-0 text-base leading-[1.65] text-ink">{item.short}</p>

      <section className="grid gap-1.5">
        <h3 className={h3}>Քայլեր</h3>
        <ol className="reading-body m-0 grid list-decimal gap-1.5 pl-6 text-base leading-[1.6] text-ink marker:font-semibold marker:text-gold">
          {item.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>

      <section className="grid gap-1.5">
        <h3 className={h3}>Ինչ նախապատրաստել</h3>
        <ul className="reading-body m-0 grid list-disc gap-1 pl-6 text-base leading-[1.6] text-ink marker:text-gold">
          {item.prepare.map((thing) => <li key={thing}>{thing}</li>)}
        </ul>
      </section>

      <section className="grid gap-1.5">
        <h3 className={h3}>Ում դիմել</h3>
        <p className="reading-body m-0 text-base leading-[1.6] text-ink">{item.whom}</p>
      </section>

      {item.faq.length ? (
        <section className="grid gap-1.5">
          <h3 className={h3}>Հաճախ տրվող հարցեր</h3>
          <ul className="m-0 list-none rounded-control border border-edge p-0">
            {item.faq.map((faq, index) => (
              <li key={faq.q} className={index ? "border-t border-edge" : ""}>
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1 text-base leading-snug font-semibold text-ink">{faq.q}</span>
                    <ChevronDown className="shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" size={17} />
                  </summary>
                  <p className="reading-body m-0 px-3 pb-3 text-base leading-[1.6] text-ink">{faq.a}</p>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-1">
        <h3 className={h3}>Կապված էջեր</h3>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 p-0">
          {item.related.map((link) => <li key={link.url}><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to={link.url}>{link.title} →</Link></li>)}
        </ul>
      </section>
    </article>
  );
}

/** «Ի՞նչ անել, երբ…»՝ կյանքի իրավիճակներ (տվյալները՝ app/data/situations.ts)։ */
export default function ChurchWhen() {
  const search = useChurchSearchSheet();
  // Հասցեի #id-ով եկածը՝ ուղիղ այդ իրավիճակին
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" onSearch={search.open} />
      {search.sheet}
      <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
        <h1 className="m-0 font-noto text-[1.875rem] leading-tight font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[2.25rem]">{TITLE}</h1>
        <p className="m-0 max-w-[480px] text-base leading-[1.6] text-muted">Կյանքի կարևոր պահեր՝ ինչ անել քայլ առ քայլ և ում դիմել</p>
      </header>
      <nav className="mt-5" aria-label="Իրավիճակներ">
        <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">
          {SITUATIONS.map((item) => <li key={item.id}><a className="search-field inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-gold-bright no-underline" href={`#${item.id}`}>{item.title}</a></li>)}
        </ul>
      </nav>
      <div className="mt-6 grid gap-4">
        {SITUATIONS.map((item) => <SituationBlock key={item.id} item={item} />)}
      </div>
      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-sm leading-relaxed text-muted">
        Բովանդակությունը ստուգվում է հոգևորականի կողմից։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
      </p>
    </PageShell>
  );
}
