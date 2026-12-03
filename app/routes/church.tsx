import { env } from "cloudflare:workers";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/church";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { SituationCards, TodayCard } from "../components/church-hub";
import { usePreloadChurchIndex, useChurchSearchSheet } from "../components/church-search";
import { ChurchIcon } from "../components/etiquette-ui";
import { ringIcon } from "../components/guide-parts";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../data/church";
import { listOverrides } from "../data/calendar.server";
import { listGuides } from "../data/guides.server";
import { remember } from "../data/memory-cache.server";
import { listQuestions } from "../data/questions.server";
import { SITUATIONS } from "../data/situations";
import divider2 from "../assets/divider2.webp";
import { getTodayAndNext } from "../utils/church-calendar";
import { guidePath } from "../utils/guides";
import { yerevanDay } from "../utils/liturgy";
import { seoMeta } from "../utils/seo";
import { TextWithLists } from "../components/text-with-lists";

export function meta({}: Route.MetaArgs) {
  return seoMeta({ title: `${CHURCH_TITLE} — Apostolic.am`, description: `${CHURCH_SUBTITLE}՝ պարզ և կարճ։`, path: "/church" });
}

/**
 * «Բոլոր բաժինները»-ի 3 խումբը։ Օրացույցը այստեղ չկա (միակ մուտքը «Այսօր» քարտն է), «Ի՞նչ անել, երբ…»-ը՝
 * վերևի քարտերն են, «Հաճախ տրվող հարցերը»՝ առանձին բլոկ ներքևում։
 */
const GROUPS = [
  { key: "rites", title: "Խորհուրդներ և կարգեր", sections: ["rites"] },
  { key: "year", title: "Տոներ և պահքեր", sections: ["year"] },
  { key: "church", title: "Եկեղեցին և վարքը", sections: ["church", "conduct"] },
] as const;
const HIDDEN = new Set(["calendar", "when", "questions"]);

/** Էջում ցույց տրվող 5 հարցը (ՀՏՀ-ի id-ները). մնացածը՝ «Բոլոր հարցերը»։ */
const FEATURED_QUESTIONS = [13, 23, 25, 28, 31];

const clean = (text: string) => text.replace(/\s*⚑\s*Ճշտել\.?/g, "").trim();

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await getOptionalTelegramAdmin(request, env.DB).catch(() => null);
  const day = yerevanDay();
  const [guides, overrides, questions] = await Promise.all([
    listGuides(env.DB),
    // Այս և հաջորդ տարվա ուղղումները՝ նույնը, ինչ օրացույցն է ցույց տալիս («Հաջորդը»-ն էլ համընկնում է)
    Promise.all([0, 1].map((shift) => {
      const year = Number(day.slice(0, 4)) + shift;
      return remember(env.DB, `calendar-${year}`, 600_000, () => listOverrides(env.DB, year)).catch(() => []);
    })).then((lists) => lists.flat()),
    remember(env.DB, "church-questions", 60_000, () => listQuestions(env.DB)).catch(() => []),
  ]);
  const featured = FEATURED_QUESTIONS.map((id) => questions.find((item) => item.id === id)).filter((item) => item !== undefined);
  return {
    editor: can(admin, "guides"),
    today: getTodayAndNext(day, overrides),
    sections: guides.filter((guide) => !HIDDEN.has(guide.slug))
      .map(({ slug, title, description, icon, kind, link, section }) => ({ slug, title, description, icon, path: guidePath({ slug, kind, link }), section })),
    questions: (featured.length ? featured : questions.slice(0, 5)).map((item) => ({ id: item.id, question: item.question, answer: clean(item.answer) })),
  };
}

const h2 = "m-0 px-1 font-noto text-xl leading-tight font-semibold text-ink";

/** «Կարգեր և վարքեր»՝ «Ի՞նչ է պատահել», «Այսօր», բոլոր բաժինները (միշտ բաց) և հաճախ տրվող հարցերը։ */
export default function Church({ loaderData }: Route.ComponentProps) {
  const { editor, sections, today, questions } = loaderData;
  // Սևագրերը այստեղ չեն երևում (ոչ ոքի). խմբագիրը դրանք գտնում է /admin/guides-ում։
  const groups = GROUPS.map((group) => ({ ...group, items: sections.filter((section) => (group.sections as readonly string[]).includes(section.section)) })).filter((group) => group.items.length);
  const search = useChurchSearchSheet();
  usePreloadChurchIndex();
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/" backLabel="Գրադարան" title="" onSearch={search.open} />
      {search.sheet}
      <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
        <h1 className="m-0 font-noto text-[1.875rem] leading-tight font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[2.25rem]">{CHURCH_TITLE}</h1>
        <img src={divider2} alt="" width={1200} height={126} decoding="async" className="h-5 w-full object-contain" />
        <p className="m-0 max-w-[420px] text-base leading-[1.6] text-muted">{CHURCH_SUBTITLE}</p>
      </header>

      <section className="mt-6 grid gap-3" aria-labelledby="church-what">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={h2} id="church-what">Ի՞նչ է պատահել</h2>
          <Link className="inline-flex min-h-11 items-center px-1 text-sm font-semibold text-gold-bright" to="/church/when">Բոլորը →</Link>
        </div>
        <SituationCards items={SITUATIONS} />
      </section>

      <div className="mt-6"><TodayCard today={today} /></div>

      <section className="mt-8 grid gap-3" id="sections" aria-labelledby="church-all">
        <h2 className="sr-only" id="church-all">Բոլոր բաժինները</h2>
        {/* Դեսքթոփում՝ CSS սյունակներ. խմբերը չեն կտրվում, սյունակները հավասարակշռվում են առանց անցքերի */}
        <div className="grid gap-6 min-[1024px]:block min-[1024px]:columns-2 min-[1024px]:gap-x-5">
          {groups.map((group) => (
            <section key={group.key} className="grid content-start gap-2.5 break-inside-avoid min-[1024px]:mb-6" aria-labelledby={`church-${group.key}`}>
              <h3 className={h2} id={`church-${group.key}`}>{group.title}</h3>
              <ul className="paper-card m-0 list-none overflow-hidden rounded-card p-0">
                {group.items.map((section, index) => (
                  <li key={section.slug} className={index ? "border-t border-edge" : ""}>
                    <Link className="flex min-h-[64px] items-center gap-3 px-3.5 py-3 text-inherit no-underline" to={section.path}>
                      <span className={`${ringIcon} size-10`} aria-hidden="true"><ChurchIcon icon={section.icon} size={19} /></span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <strong className="font-noto text-base leading-snug font-semibold text-ink">{section.title}</strong>
                        <span className="line-clamp-2 text-sm leading-snug text-muted">{section.description}</span>
                      </span>
                      <ArrowRight className="shrink-0 text-gold" aria-hidden="true" size={17} strokeWidth={1.8} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      {questions.length ? (
        <section className="mt-8 grid gap-2.5" aria-labelledby="church-faq">
          <h2 className={h2} id="church-faq">Հաճախ տրվող հարցեր</h2>
          <ul className="paper-card m-0 list-none overflow-hidden rounded-card p-0">
            {questions.map((item, index) => (
              <li key={item.id} className={index ? "border-t border-edge" : ""}>
                <details className="group">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1 font-noto text-base leading-snug font-semibold text-ink">{item.question}</span>
                    <ChevronDown className="shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" size={18} />
                  </summary>
                  <div className="grid gap-2 px-4 pb-4">
                    <TextWithLists className="reading-body text-base leading-[1.65] text-ink" text={item.answer} />
                    <Link className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-gold-bright" to={`/church/questions#q-${item.id}`}>Ավելին →</Link>
                  </div>
                </details>
              </li>
            ))}
          </ul>
          <Link className="inline-flex min-h-11 w-fit items-center px-1 text-base font-semibold text-gold-bright" to="/church/questions">Բոլոր հարցերը →</Link>
        </section>
      ) : null}

      {editor ? <p className="mt-5 mb-0 text-center text-sm"><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/admin/guides">Խմբագրել ուղեցույցները</Link></p> : null}
      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-sm leading-relaxed text-muted">
        Այս բաժինը հիմնված է Հայ Առաքելական Եկեղեցու հոգևորականների գրքերի վրա։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
      </p>
    </PageShell>
  );
}
