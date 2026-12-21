import { env } from "cloudflare:workers";
import { CalendarDays, ChevronDown, Pencil } from "lucide-react";
import { Link, redirect, useLocation } from "react-router";
import { onSummaryClick } from "../utils/smooth-details";
import { useFindFlash } from "../utils/find-flash";
import type { Route } from "./+types/church-guide-detail";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { card, groupTitle, SourceNote } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_TITLE } from "../data/church";
import { getGuide } from "../data/guides.server";
import { newGuideBlockId } from "../utils/guide-old-ids";
import { GUIDE_TAGS, isGuideSlug } from "../utils/guides";
import { parseGuideMore } from "../utils/guide-more";
import { breadcrumbJsonLd, NOINDEX, seoMeta } from "../utils/seo";
import { TextWithLists } from "../components/text-with-lists";
import { SituationSteps } from "../components/church/situation-steps";
import { SITUATIONS } from "../data/situations";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdits } from "../utils/content-edits";

// Ուղեցույցի մեկ բլոկի մանրամասն էջը (օր.՝ /church/sacraments/baptism)։ Տեքստը՝ բլոկի «more» դաշտից։
export async function loader({ request, params }: Route.LoaderArgs) {
  // Հին լատինատառ id-ն (օր.՝ mkrtutyun) տանում է նոր անգլերեն հասցեին։
  const renamed = newGuideBlockId(params.section, params.block);
  if (renamed) throw redirect(`/church/${params.section}/${renamed}`, 301);
  const guide = isGuideSlug(params.section) ? await getGuide(env.DB, params.section) : null;
  const block = guide?.kind === "guide" ? guide.body.blocks.find((item) => item.id === params.block) : undefined;
  if (!guide || !block?.more) throw new Response("Not Found", { status: 404 });
  const admin = await getOptionalTelegramAdmin(request, env.DB).catch(() => null);
  const editor = can(admin, "guides");
  if (guide.status === "draft" && !editor) throw new Response("Not Found", { status: 404 });
  return {
    guide: { slug: guide.slug, title: guide.title, status: guide.status },
    block: { id: block.id, title: block.title, when: block.when, tag: block.tag, text: block.text },
    more: parseGuideMore(block.more),
    editor,
    textEdits: await loadTextEdits(env.DB, "situation:"),
  };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `${CHURCH_TITLE} — Apostolic.am` }];
  const { guide, block } = loaderData;
  const path = `/church/${guide.slug}/${block.id}`;
  const tags = seoMeta({
    title: `${block.title}. ${guide.title} — Apostolic.am`,
    description: block.text.split("\n")[0].slice(0, 200),
    path,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: guide.title, path: `/church/${guide.slug}` }, { name: block.title, path }])],
  });
  return guide.status === "draft" ? [...tags, ...NOINDEX] : tags;
}

const divider = "border-t border-[rgb(150_110_50/14%)]";

export default function ChurchGuideDetail({ loaderData }: Route.ComponentProps) {
  // Որոնումից եկած՝ գտնված բառը մի պահ վառվում է և մարում (utils/find-flash.ts)
  useFindFlash(useLocation().pathname, "main");
  const { guide, block, more, editor, textEdits } = loaderData;
  const back = `/church/${guide.slug}`;
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo={`${back}#${block.id}`} backLabel={guide.title} title="" />
      <article className="grid gap-6" data-section-name={guide.title}>
        <header className="mt-2 grid gap-2 px-1">
          <h1 className="m-0 font-noto text-[28px] leading-[36px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[34px] min-[560px]:leading-[42px]">{block.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {block.when ? <span className="flex items-center gap-1.5 text-[13px] text-muted"><CalendarDays aria-hidden="true" size={14} className="shrink-0 text-gold" />{block.when}</span> : null}
            {block.tag ? <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${GUIDE_TAGS[block.tag].className}`}>{GUIDE_TAGS[block.tag].label}</span> : null}
            {editor ? <Link className="inline-flex items-center gap-1 text-[13px] font-semibold text-gold-bright" to={`/admin/guides/${guide.slug}`}><Pencil aria-hidden="true" size={13} />Խմբագրել</Link> : null}
          </div>
        </header>

        {/* «Ի՞նչ անել, երբ…»՝ այս խորհրդի իրավիճակները (օր. «Երեխա է ծնվել»՝ Մկրտության էջում) */}
        {applyTextEdits(SITUATIONS, textEdits, "situation:", (item) => item.id).filter((item) => item.home?.startsWith(`${back}/${block.id}#`)).map((item) => <SituationSteps key={item.id} item={item} />)}

        {more.sections.map((section, index) => (
          <section key={index} className={`${card} grid gap-2 px-4 py-4`}>
            {section.title ? <h2 className="m-0 text-[17px] font-semibold text-gold-bright">{section.title}</h2> : null}
            <TextWithLists className="reading-body text-[15px] leading-[1.75] text-ink" text={section.text} />
          </section>
        ))}

        {more.faq.length ? (
          <section className="grid gap-2" aria-labelledby="detail-faq">
            <h2 className={groupTitle} id="detail-faq">Հարցեր և առարկություններ</h2>
            <div className={`${card} overflow-hidden px-1`}>
              {more.faq.map((item, index) => (
                <details key={item.q} data-find-group className={`group ${index ? divider : ""}`}>
                  <summary onClick={onSummaryClick} className="paper-row flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
                  </summary>
                  <div className="grid gap-2 px-3 pb-3"><TextWithLists className="reading-body text-[14.5px] leading-[1.7] text-ink" text={item.a} /></div>
                </details>
              ))}
            </div>
          </section>
        ) : null}
      </article>

      <Link className="mt-6 w-fit px-1 text-[14px] font-semibold text-gold-bright" to={back}>← {guide.title}</Link>
      <SourceNote sources={guide.slug === "sacraments" ? more.sources : []} />
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. /church/:section/:block՝ ուղեցույցի բլոկի մանրամասն էջը (օր. Մկրտություն). վերևում՝ «Ի՞նչ անել» քայլերը, հետո մանրամասն տեքստը և հարցերը։
