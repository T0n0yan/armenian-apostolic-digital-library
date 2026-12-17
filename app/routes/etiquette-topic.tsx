import { env } from "cloudflare:workers";
import { useFindFlash } from "../utils/find-flash";
import { onSummaryClick } from "../utils/smooth-details";
import { Check, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Link, useLocation, useNavigate, useRouteLoaderData } from "react-router";
import type { Route } from "./+types/etiquette-topic";
import { card, groupTitle, SourceNote } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { RULE_KINDS, etiquetteTopic, readyEtiquetteTopics, type EtiquetteRule } from "../data/etiquette";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";
import { CHURCH_TITLE } from "../data/church";
import { listEtiquetteLinks, type EtiquetteLink } from "../data/etiquette-links.server";
import { divider, kindText, PrayerText, RuleItem, RuleLinks, RuleMore } from "../components/etiquette-rule";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdit } from "../utils/content-edits";
import { EditTextLink } from "../components/edit-text-link";

export async function loader({ params }: Route.LoaderArgs) {
  const topic = etiquetteTopic(params.topic);
  if (!topic || topic.status === "soon") throw new Response("Not Found", { status: 404 });
  // Ադմինի կցած հղումները (տեսանյութ, հոդված)։ Բազայի սխալը էջը չի կոտրում։
  const links = await listEtiquetteLinks(env.DB, topic.slug).catch(() => [] as EtiquetteLink[]);
  const key = `etiquette:${topic.slug}`;
  return { slug: topic.slug, links, edit: (await loadTextEdits(env.DB, key))[key] };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const topic = loaderData ? applyTextEdit(etiquetteTopic(loaderData.slug), loaderData.edit) : null;
  if (!topic) return [{ title: "Վարք եկեղեցում — Apostolic.am" }];
  const path = `/church/etiquette/${topic.slug}`;
  return seoMeta({
    title: `${topic.title}. վարք եկեղեցում — Apostolic.am`,
    description: topic.summary ?? topic.description,
    path,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: "Վարք եկեղեցում", path: "/church/etiquette" }, { name: topic.title, path }]),
      // Հարց ու պատասխանը՝ որոնողական համակարգերի համար (օր.՝ «գունավոր մոմեր»)
      ...(topic.faq?.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: topic.faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) }] : [])],
  });
}

export default function EtiquetteTopic({ loaderData }: Route.ComponentProps) {
  const topic = applyTextEdit(etiquetteTopic(loaderData.slug)!, loaderData.edit);
  const rootData = useRouteLoaderData("root") as { adminPermissions?: string[] } | undefined;
  const canEdit = Boolean(rootData?.adminPermissions?.includes("layout"));
  const linksFor = (ruleId: string) => loaderData.links.filter((link) => link.ruleId === ruleId);
  const navigate = useNavigate();
  const rules = topic.rules.filter((rule) => rule.kind !== "superstition");
  const myths = topic.rules.filter((rule) => rule.kind === "superstition");
  const ready = readyEtiquetteTopics();
  const at = ready.findIndex((item) => item.slug === topic.slug);
  const prev = ready[at - 1];
  const next = ready[at + 1];
  // Հղումով եկած կանոնը (#headscarf) բաց է։
  const location = useLocation();
  const hash = decodeURIComponent(location.hash.slice(1));
  // Որոնումից եկած՝ գտնված բառը մի պահ վառվում է և մարում (utils/find-flash.ts)
  useFindFlash(location.pathname, "main");

  return (
    <PageShell>
      <SiteNav />
      {/* Որոնումը փնտրում է բոլոր բաժիններում (/etiquette?q=), ոչ միայն այս էջում։ */}
      <PageHeader backTo="/church/etiquette" backLabel="Վարք եկեղեցում" title="" onSearch={() => navigate("/church/etiquette?q=")} />

      <header className="mt-2 grid gap-2 px-1">
        <h1 className="m-0 font-noto text-[28px] leading-[36px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[34px] min-[560px]:leading-[42px]">{topic.title}</h1>
        {topic.summary ? <p className="reading-body m-0 text-[15px] leading-[1.7] text-muted">{topic.summary}</p> : null}
        <EditTextLink editKey={`etiquette:${topic.slug}`} />
      </header>

      {rules.length ? (
        <section className="mt-6 grid gap-2" aria-labelledby="etq-do">
          <h2 className={groupTitle} id="etq-do">Ինչ անել · սեղմեք՝ կարդալու համար</h2>
          <div className={`${card} overflow-hidden`}>
            {rules.map((rule, index) => (
              <RuleItem key={rule.id} rule={rule} first={index === 0} open={hash === rule.id}
                icon={<span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgb(61_118_80/15%)] text-success" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>}>
                {rule.style === "prayer" ? <PrayerText text={rule.what} /> : <p className="reading-body m-0 whitespace-pre-line text-[15px] leading-[1.7] text-ink">{rule.what}</p>}
                {rule.why ? <p className="reading-body m-0 whitespace-pre-line rounded-button bg-[rgb(217_181_111/12%)] px-3.5 py-2.5 text-[14px] leading-[1.65] text-ink"><span className="font-semibold text-gold-bright">Ինչու. </span>{rule.why}</p> : null}
                <RuleMore rule={rule} />
                <RuleLinks topic={topic.slug} ruleId={rule.id} links={linksFor(rule.id)} canEdit={canEdit} />
                <span className={`text-[12px] font-semibold ${kindText[rule.kind]}`}>{RULE_KINDS[rule.kind].label}՝ {RULE_KINDS[rule.kind].hint}</span>
              </RuleItem>
            ))}
          </div>
        </section>
      ) : null}

      {myths.length ? (
        <section className="mt-6 grid gap-2" aria-labelledby="etq-myths">
          <h2 className={groupTitle} id="etq-myths">Ճիշտ չէ, թեև ասում են</h2>
          <div className={`${card} overflow-hidden`}>
            {myths.map((rule, index) => (
              <RuleItem key={rule.id} rule={rule} first={index === 0} open={hash === rule.id}
                icon={<span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgb(178_72_63/13%)] text-danger" aria-hidden="true"><X size={12} strokeWidth={3} /></span>}>
                <p className="reading-body m-0 whitespace-pre-line text-[15px] leading-[1.7] text-ink"><span className="font-semibold text-success">Իրականում. </span>{rule.what}</p>
                <RuleLinks topic={topic.slug} ruleId={rule.id} links={linksFor(rule.id)} canEdit={canEdit} />
              </RuleItem>
            ))}
          </div>
        </section>
      ) : null}

      {topic.faq?.length ? (
        <section className="mt-6 grid gap-2" aria-labelledby="etq-faq">
          <h2 className={groupTitle} id="etq-faq">Հաճախ հարցնում են</h2>
          <div className={`${card} overflow-hidden px-1`}>
            {topic.faq.map((item, index) => (
              <details key={item.q} id={`faq-${index}`} className={`group scroll-mt-24 ${index ? divider : ""}`}>
                <summary onClick={onSummaryClick} className="paper-row flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
                </summary>
                <p className="reading-body m-0 px-3 pb-3 text-[14.5px] leading-[1.65] text-ink">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <nav className="mt-6 grid grid-cols-2 gap-2.5" aria-label="Այլ բաժիններ">
        {prev ? (
          <Link className={`${card} flex min-h-[64px] items-center gap-2 px-3.5 py-2 text-inherit no-underline`} to={`/church/etiquette/${prev.slug}`}>
            <ChevronLeft className="shrink-0 text-gold" aria-hidden="true" size={20} />
            <span className="grid min-w-0"><span className="text-[11.5px] text-muted">Նախորդը</span><strong className="text-[14px] leading-snug font-semibold text-ink">{prev.title}</strong></span>
          </Link>
        ) : <Link className={`${card} flex min-h-[64px] items-center gap-2 px-3.5 py-2 text-[14px] font-semibold text-gold-bright no-underline`} to="/church/etiquette"><ChevronLeft aria-hidden="true" size={20} />Բոլոր բաժինները</Link>}
        {next ? (
          <Link className={`${card} flex min-h-[64px] items-center justify-end gap-2 px-3.5 py-2 text-right text-inherit no-underline`} to={`/church/etiquette/${next.slug}`}>
            <span className="grid min-w-0"><span className="text-[11.5px] text-muted">Հաջորդը</span><strong className="text-[14px] leading-snug font-semibold text-ink">{next.title}</strong></span>
            <ChevronRight className="shrink-0 text-gold" aria-hidden="true" size={20} />
          </Link>
        ) : <Link className={`${card} flex min-h-[64px] items-center justify-end gap-2 px-3.5 py-2 text-[14px] font-semibold text-gold-bright no-underline`} to="/church/etiquette">Բոլոր բաժինները<ChevronRight aria-hidden="true" size={20} /></Link>}
      </nav>

      <SourceNote sources={topic.sources} reviewing={topic.status === "review"} />
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում»-ի մեկ թեմայի էջը (/church/etiquette/<թեմա>)՝ կանոններ, աղբյուրներ, ՀՏՀ։
