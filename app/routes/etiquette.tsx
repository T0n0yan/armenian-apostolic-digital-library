import { env } from "cloudflare:workers";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { ChurchHero } from "../components/church/church-hero";
import type { Route } from "./+types/etiquette";
import { card, groupTitle, SourceNote, TopicIcon } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { ETIQUETTE_INTRO, ETIQUETTE_TOPICS, POPULAR_QUESTIONS } from "../data/etiquette";
import { useChurchSearchSheet } from "../components/church-search";
import { CHURCH_TITLE } from "../data/church";
import { situation } from "../data/situations";
import { SituationSteps } from "../components/church/situation-steps";
import { seoMeta } from "../utils/seo";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdit, applyTextEdits } from "../utils/content-edits";

export async function loader() {
  return { textEdits: await loadTextEdits(env.DB, "etiquette:", "situation:first-visit") };
}

export function meta({}: Route.MetaArgs) {
  return seoMeta({
    title: "Վարք եկեղեցում — Apostolic.am",
    description: "Ինչպես վարվել եկեղեցում. խաչակնքում, մոմավառություն, գլխաշոր, Պատարագի ժամանակ, հոգևորականի հետ։ Ամեն կանոնի կողքին՝ ինչու է այդպես։",
    path: "/church/etiquette",
  });
}

const row = "flex min-h-15 items-center gap-3.5 px-4 py-2.5 text-inherit no-underline";
const divider = "border-t border-[rgb(150_110_50/14%)]";

/** «Վարք եկեղեցում»՝ հաճախ տրվող հարցեր, բաժիններ, շուտով ավելացողները։ */
export default function Etiquette({ loaderData }: Route.ComponentProps) {
  const search = useChurchSearchSheet();
  const topics = applyTextEdits(ETIQUETTE_TOPICS, loaderData.textEdits, "etiquette:", (topic) => topic.slug);
  const ready = topics.filter((topic) => topic.status !== "soon");
  const soon = topics.filter((topic) => topic.status === "soon");
  const firstVisit = applyTextEdit(situation("first-visit"), loaderData.textEdits["situation:first-visit"]);

  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" onSearch={search.open} />
      {search.sheet}

      <ChurchHero title="Վարք եկեղեցում" intro={ETIQUETTE_INTRO} />

      <>
          {/* «Առաջին անգամ եկեղեցում»՝ էջի վերևում (տիրոջ որոշում 2026-12-16), տակը՝ թեմաները */}
          {firstVisit ? <div className="mt-5"><SituationSteps item={firstVisit} /></div> : null}

          <section className="mt-6 grid gap-2" aria-labelledby="etq-topics">
            <h2 className={groupTitle} id="etq-topics">Բաժիններ</h2>
            <ul className={`${card} m-0 list-none p-0`}>
              {ready.map((topic, index) => (
                <li key={topic.slug} className={index ? divider : ""}>
                  <Link className={row} to={`/church/etiquette/${topic.slug}`}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-control bg-[rgb(176_125_46/14%)] text-gold-bright"><TopicIcon slug={topic.slug} size={19} /></span>
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <strong className="text-body-sm leading-snug font-semibold text-ink">{topic.title}</strong>
                      <span className="text-sm leading-snug text-muted">{topic.description} <span className="whitespace-nowrap text-faint">· {topic.rules.length} կանոն</span></span>
                    </span>
                                        <ChevronRight className="shrink-0 text-faint" aria-hidden="true" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-6 grid gap-2" aria-labelledby="etq-popular">
            <h2 className={groupTitle} id="etq-popular">Հաճախ հարցնում են</h2>
            <ul className={`${card} m-0 list-none p-0`}>
              {POPULAR_QUESTIONS.map(([question, slug, id], index) => (
                <li key={question} className={index ? divider : ""}>
                  <Link className={`${row} min-h-13`} to={`/church/etiquette/${slug}#${id}`}>
                    <span className="flex-1 text-body-sm font-medium text-ink">{question}</span>
                    <ChevronRight className="shrink-0 text-faint" aria-hidden="true" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {soon.length ? (
            <section className="mt-6 grid gap-2" aria-labelledby="etq-soon">
              <h2 className={groupTitle} id="etq-soon">Շուտով կավելանան</h2>
              <ul className={`${card} m-0 list-none p-0 opacity-75`}>
                {soon.map((topic, index) => (
                  <li key={topic.slug} className={`flex min-h-14 items-center gap-3.5 px-4 py-2.5 ${index ? divider : ""}`}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-control bg-subtle text-faint"><TopicIcon slug={topic.slug} size={19} /></span>
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="text-body-sm font-semibold text-muted">{topic.title}</span>
                      <span className="text-sm leading-snug text-faint">{topic.description}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

      </>

      <SourceNote />
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում» գլխավոր էջը (/church/etiquette)՝ վերևում «Առաջին անգամ եկեղեցում» քարտը, ապա թեմաների ցանկը։
