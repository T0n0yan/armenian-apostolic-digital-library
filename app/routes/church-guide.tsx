import { env } from "cloudflare:workers";
import { useFindFlash } from "../utils/find-flash";
import { ArrowDown, ChevronDown, Pencil } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import type { Route } from "./+types/church-guide";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { card, SourceNote } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_TITLE } from "../data/church";
import { getGuide, listGuides } from "../data/guides.server";
import { BlockChips, BlockParts, GuideNav, Ornament, type GuideNeighbor } from "../components/guide-parts";
import { countBadge, sectionHeader, sectionTitle } from "../components/ui-styles";
import divider2 from "../assets/divider2.webp";
import { ShareButton } from "../components/share-button";
import { blockLead } from "../utils/guide-view";
import { onSummaryClick } from "../utils/smooth-details";
import { hymnCountsByHour } from "../data/hymns.server";
import { listChurchAudio } from "../data/liturgy-text.server";
import { guidePath, isGuideSlug, type Guide } from "../utils/guides";
import { breadcrumbJsonLd, NOINDEX, seoMeta } from "../utils/seo";
import { VesselsGallery } from "../vessels3d/gallery";

export async function loader({ request, params }: Route.LoaderArgs) {
  const guide = isGuideSlug(params.section) ? await getGuide(env.DB, params.section) : null;
  if (!guide || guide.kind !== "guide") throw new Response("Not Found", { status: 404 });
  const admin = await getOptionalTelegramAdmin(request, env.DB).catch(() => null);
  const editor = can(admin, "guides");
  // Սևագիրը տեսնում է միայն խմբագիրը։
  if (guide.status === "draft" && !editor) throw new Response("Not Found", { status: 404 });
  // Ժամերգություններ. ամեն ժամի տակ՝ նրա շարականների հղումը։
  const hymns = guide.slug === "hours" ? await hymnCountsByHour(env.DB).catch(() => ({})) : {};
  const media = await listChurchAudio(env.DB, `gvideo-${guide.slug}--`).catch(() => new Map<string, { url: string }>());
  const videos = Object.fromEntries([...media].map(([id, file]) => [id.slice(`gvideo-${guide.slug}--`.length), file.url]));
  // Նախորդը / Հաջորդը՝ նույն ենթավերնագրի մեջ
  const group = (await listGuides(env.DB).catch(() => [] as Guide[])).filter((item) => item.section === guide.section);
  const at = group.findIndex((item) => item.slug === guide.slug);
  const near = (item?: Guide): GuideNeighbor => item ? { title: item.title, path: guidePath(item) } : null;
  return { guide, editor, hymns: hymns as Record<string, number>, videos, prev: at > 0 ? near(group[at - 1]) : null, next: at >= 0 ? near(group[at + 1]) : null };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const guide = loaderData?.guide;
  if (!guide) return [{ title: `${CHURCH_TITLE} — Apostolic.am` }];
  const path = `/church/${guide.slug}`;
  const tags = seoMeta({
    title: `${guide.title}. ${CHURCH_TITLE} — Apostolic.am`,
    description: guide.summary || guide.description,
    path,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: guide.title, path }])],
  });
  return guide.status === "draft" ? [...tags, ...NOINDEX] : tags;
}

const divider = "border-t border-[rgb(150_110_50/14%)]";
const share = "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-gold-bright hover:bg-[rgb(217_181_111/12%)]";

/** Բացում է բլոկը և սահում դեպի այն (հասցեում՝ #id)։ */
function jump(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  if (target instanceof HTMLDetailsElement) target.open = true;
  history.replaceState(history.state, "", `#${id}`);
  target.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** «Կարգեր և վարքեր»-ի ուղեցույցի էջ (Յոթ խորհուրդներ, Հիշատակության օրեր և այլն)։ */
export default function ChurchGuide({ loaderData }: Route.ComponentProps) {
  const { guide, editor, hymns, videos, prev, next } = loaderData;
  const location = useLocation();
  const hash = decodeURIComponent(location.hash.slice(1));
  // Որոնումից եկած՝ գտնված բառը մի պահ վառվում է և մարում (utils/find-flash.ts)
  useFindFlash(location.pathname, "main");
  const checked = guide.status === "published";
  const blocks = guide.body.blocks;
  const faq = guide.body.faq;
  const path = `/church/${guide.slug}`;
  useEffect(() => { if (hash) jump(hash); }, [hash]);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" />
      <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
        <h1 className="m-0 font-noto text-[30px] leading-[38px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[36px] min-[560px]:leading-[44px]">{guide.title}</h1>
        <img src={divider2} alt="" width={1200} height={126} decoding="async" className="h-[40px] w-full object-contain" />
        {guide.summary ? <p className="reading-body m-0 max-w-[520px] text-[15px] leading-[1.75] text-ink">{guide.summary}</p> : null}
      </header>

      {/* Եկեղեցական սպասք՝ 3D (առայժմ միայն staging-ում) */}
      {guide.slug === "symbols" ? <VesselsGallery /> : null}

      {blocks.length > 1 ? (
        <nav className="mt-7 grid gap-[11px]" aria-labelledby="guide-toc">
          <div className={sectionHeader}>
            <h2 className={sectionTitle} id="guide-toc">Բովանդակություն</h2>
            <span className={countBadge}>{blocks.length}</span>
          </div>
          <ol className={`${card} m-0 grid list-none p-1.5`}>
            {blocks.map((block, index) => (
              <li key={block.id} className={index ? divider : ""}>
                <a className="flex min-h-[52px] items-center gap-3 rounded-button px-3 py-2.5 text-inherit no-underline hover:bg-[rgb(217_181_111/10%)]" href={`#${block.id}`} onClick={(event) => { event.preventDefault(); jump(block.id); }}>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="font-noto text-[16px] leading-snug font-semibold text-ink">{block.title}</span>
                    {block.when ? <span className="text-[12.5px] leading-snug text-muted">{block.when}</span> : null}
                  </span>
                  <ArrowDown className="shrink-0 text-gold" aria-hidden="true" size={16} strokeWidth={1.8} />
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <Ornament className="mt-8" />

      <div className="mt-6 grid gap-3">
        {blocks.map((block) => (
          <details key={block.id} id={block.id} className={`${card} guide-card group scroll-mt-4`}>
            <summary onClick={onSummaryClick} className="flex cursor-pointer list-none items-start gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <span className="grid min-w-0 flex-1 gap-1.5">
                <span className="font-noto text-[19px] leading-snug font-semibold text-ink">{block.title}</span>
                <BlockChips block={block} draft={!checked} />
                <span className="reading-body line-clamp-2 text-[14px] leading-[1.55] text-muted group-open:hidden" data-closed-only>{blockLead(block)}</span>
              </span>
              <ChevronDown className="mt-1.5 shrink-0 text-gold transition-transform duration-300 group-open:rotate-180" aria-hidden="true" size={19} />
            </summary>
            <div className="guide-card-body grid gap-4 px-5 pb-4">
              <span aria-hidden="true" className="h-px bg-[linear-gradient(90deg,transparent,rgb(176_125_46/40%),transparent)]" />
              <BlockParts block={block} hymns={hymns[block.id]} video={videos[block.id]} />
              {block.more ? <Link className="w-fit text-[14px] font-semibold text-gold-bright" to={`${path}/${block.id}`}>Մանրամասն →</Link> : null}
              <div className="flex justify-center"><ShareButton className={share} pageUrl={`${path}#${block.id}`} label /></div>
            </div>
          </details>
        ))}
      </div>

      {faq.length ? (
        <section className="mt-9 grid gap-[11px]" aria-labelledby="guide-faq">
          <div className={sectionHeader}>
            <h2 className={sectionTitle} id="guide-faq">Հաճախ հարցնում են</h2>
            <span className={countBadge}>{faq.length}</span>
          </div>
          <div className={`${card} px-1`}>
            {faq.map((item, index) => (
              <details key={item.q} id={`faq-${index}`} className={`guide-card group scroll-mt-24 ${index ? divider : ""}`}>
                <summary onClick={onSummaryClick} className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="shrink-0 text-gold transition-transform duration-300 group-open:rotate-180" aria-hidden="true" size={18} />
                </summary>
                <div className="guide-card-body grid gap-2 px-3 pb-3">
                  <p className="reading-body m-0 text-[14.5px] leading-[1.65] text-ink">{item.a}</p>
                  <ShareButton className={`${share} justify-self-end text-[12.5px]`} pageUrl={`${path}#faq-${index}`} label />
                </div>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <GuideNav prev={prev} next={next} />
      <Ornament className="mt-8" />
      {editor ? <p className="mt-5 mb-0 text-center text-[13px]"><Link className="inline-flex items-center gap-1 font-semibold text-gold-bright" to={`/admin/guides/${guide.slug}`}><Pencil aria-hidden="true" size={13} />Խմբագրել ուղեցույցը</Link></p> : null}
      <SourceNote sources={guide.sources} reviewing={!checked} />
    </PageShell>
  );
}
