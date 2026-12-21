import { env } from "cloudflare:workers";
import { Link, redirect } from "react-router";
import type { Route } from "./+types/church-section";
import { SourceNote } from "../components/etiquette-ui";
import { QuestionRows, SectionRows, sectionH2 } from "../components/church/section-parts";
import { useChurchSearchSheet } from "../components/church-search";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import divider2 from "../assets/divider2.webp";
import { CHURCH_TITLE } from "../data/church";
import { churchSection } from "../data/church-sections";
import { remember } from "../data/memory-cache.server";
import { listQuestions } from "../data/questions.server";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";

const clean = (text: string) => text.replace(/\s*⚑\s*Ճշտել\.?/g, "").trim();

export async function loader({ params }: Route.LoaderArgs) {
  const section = churchSection(params.key);
  if (!section) throw new Response("Not Found", { status: 404 });
  // Բաժինը, որ ունի իր ուղեցույցի էջը (7 խորհուրդներ, Ծիսակարգեր, Վարք եկեղեցում)՝ մեկ էջ, ոչ երկու
  if (section.home) throw redirect(section.home, 301);
  const all = section.topics.length ? await remember(env.DB, "church-questions", 60_000, () => listQuestions(env.DB)).catch(() => []) : [];
  // Հերթականությունը՝ ըստ բաժնի topics-ի (օր. մկրտություն → Հաղորդություն → պսակ), ոչ այբբենական
  const questions = section.topics.flatMap((topic) => all.filter((item) => item.topic === topic));
  return { section, questions: questions.map((item) => ({ id: item.id, question: item.question, answer: clean(item.answer) })) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const section = loaderData?.section;
  if (!section) return [{ title: `${CHURCH_TITLE} — Apostolic.am` }];
  const path = `/church/section/${section.key}`;
  return seoMeta({
    title: `${section.title}. ${CHURCH_TITLE} — Apostolic.am`,
    description: section.intro,
    path,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: section.title, path }])],
  });
}

/** Բաժնի էջը. վերնագիր, մեկ տող բացատրություն, ենթաթեմաները մեծ տողերով, հետո այդ բաժնի հարցերը։ */
export default function ChurchSectionPage({ loaderData }: Route.ComponentProps) {
  const { section, questions } = loaderData;
  const search = useChurchSearchSheet();
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" onSearch={search.open} />
      {search.sheet}
      <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
        <h1 className="m-0 font-noto text-[1.875rem] leading-tight font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[2.25rem]">{section.title}</h1>
        <img src={divider2} alt="" width={1200} height={126} decoding="async" className="h-5 w-full object-contain" />
        <p className="m-0 max-w-[480px] text-base leading-[1.6] text-muted">{section.intro}</p>
      </header>

      <div className="mt-6">
        <SectionRows rows={section.items.map((item) => ({ key: item.to, ...item }))} />
      </div>

      {questions.length ? (
        <section className="mt-8 grid gap-2.5" aria-labelledby="section-faq">
          <h2 className={sectionH2} id="section-faq">Հաճախ տրվող հարցեր</h2>
          <QuestionRows items={questions} />
          <Link className="inline-flex min-h-11 w-fit items-center px-1 text-base font-semibold text-gold-bright" to="/church/questions#all">Բոլոր հարցերը →</Link>
        </section>
      ) : null}

      <SourceNote />
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի մեկ բաժնի էջը (/church/section/:key)՝ ենթաթեմաներ և հարցեր.
// բաժինները՝ app/data/church-sections.ts, հարցերը՝ guide_questions աղյուսակից։
