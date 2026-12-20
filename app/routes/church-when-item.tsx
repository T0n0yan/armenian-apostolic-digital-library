import { env } from "cloudflare:workers";
import { ChevronDown } from "lucide-react";
import { Link, redirect } from "react-router";
import type { Route } from "./+types/church-when-item";
import { SituationSteps } from "../components/church/situation-steps";
import { useChurchSearchSheet } from "../components/church-search";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { TextWithLists } from "../components/text-with-lists";
import { CHURCH_TITLE } from "../data/church";
import { SITUATIONS, type Situation } from "../data/situations";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdit } from "../utils/content-edits";
import { onSummaryClick } from "../utils/smooth-details";

/** Առանձին էջ ունեցող իրավիճակները. մյուսները (`home`) ցույց են տրվում իրենց թեմայի էջում։ */
const OWN_PAGE = SITUATIONS.filter((item) => !item.home);

export async function loader({ params }: Route.LoaderArgs) {
  const moved = SITUATIONS.find((item) => item.id === params.id)?.home;
  if (moved) throw redirect(moved, 301);
  const index = OWN_PAGE.findIndex((item) => item.id === params.id);
  if (index < 0) throw new Response("Not Found", { status: 404 });
  const key = `situation:${params.id}`;
  return { index, edit: (await loadTextEdits(env.DB, key))[key] };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const item = loaderData ? OWN_PAGE[loaderData.index] : null;
  if (!item) return [{ title: `${CHURCH_TITLE} — Apostolic.am` }];
  return seoMeta({
    title: `${item.title} — ${CHURCH_TITLE} — Apostolic.am`,
    description: item.short,
    path: `/church/when/${item.id}`,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: item.title, path: `/church/when/${item.id}` }])],
  });
}

const h2 = "m-0 text-sm font-semibold text-muted";

/** Մեկ իրավիճակ՝ քայլերը (SituationSteps), հետո իր հարցերը և կապված էջերը։ */
function SituationBlock({ item }: { item: Situation }) {
  return (
    <div className="grid gap-4">
      <SituationSteps item={item} level={1} />
      {item.faq?.length ? (
        <section className="grid gap-1.5">
          <h2 className={h2}>Հաճախ տրվող հարցեր</h2>
          <ul className="paper-card m-0 list-none overflow-hidden rounded-card p-0">
            {item.faq.map((faq, index) => (
              <li key={faq.q} className={index ? "border-t border-edge" : ""}>
                <details className="group">
                  <summary onClick={onSummaryClick} className="paper-row flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1 text-base leading-snug font-semibold text-ink">{faq.q}</span>
                    <ChevronDown className="disclosure-chevron" aria-hidden="true" size={17} />
                  </summary>
                  <div className="grid gap-2 px-4 pb-3"><TextWithLists className="reading-body text-base leading-[1.6] text-ink" text={faq.a} /></div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {item.related?.length ? (
        <section className="grid gap-1 px-1">
          <h2 className={h2}>Կապված էջեր</h2>
          <ul className="m-0 flex list-none flex-wrap gap-x-4 p-0">
            {item.related.map((link) => <li key={link.url}><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to={link.url}>{link.title} →</Link></li>)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** Իր էջն ունեցող իրավիճակ (/church/when/<id>, օր.՝ «Երեխա է ծնվել»). հետ՝ «Կարգեր և վարքեր»։ */
export default function ChurchWhenItem({ loaderData }: Route.ComponentProps) {
  const item = applyTextEdit(OWN_PAGE[loaderData.index], loaderData.edit);
  const search = useChurchSearchSheet();
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" onSearch={search.open} />
      {search.sheet}
      <div className="mt-3"><SituationBlock item={item} /></div>
      <p className="mx-auto mt-5 mb-0 max-w-[560px] text-center text-sm leading-relaxed text-muted">
        Տեքստը կազմված է Հայ Առաքելական Եկեղեցու գրքերի հիման վրա և դեռ սպասում է հոգևորականի ստուգման։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
      </p>
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. /church/when/:id՝ իր էջն ունեցող իրավիճակը («Երեխա է ծնվել»)՝ քայլեր, հարցեր, կապված էջեր.
// մնացածները (`home`) վերահղվում են իրենց թեմայի էջ։
