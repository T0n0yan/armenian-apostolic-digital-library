import { env } from "cloudflare:workers";
import { CalendarDays, ChevronDown, Clock, Pencil } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import type { Route } from "./+types/church-guide";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { card, groupTitle, SourceNote } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_TITLE } from "../data/church";
import { getGuide, listGuides } from "../data/guides.server";
import { BlockChips, BlockParts, GuideNav, Ornament, RuleTitle, ringIcon, type GuideNeighbor } from "../components/guide-parts";
import divider2 from "../assets/divider2.webp";
import { ShareButton } from "../components/share-button";
import { blockLead, readingMinutes } from "../utils/guide-view";
import { hymnCountsByHour } from "../data/hymns.server";
import { listChurchAudio } from "../data/liturgy-text.server";
import { AnswerExtras } from "../components/answer-extras";
import { BLOCK_PARTS, GUIDE_STATUSES, GUIDE_TAGS, guidePath, isGuideSlug, type Guide, type GuideBlock } from "../utils/guides";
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
const flag = "w-fit rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-[11.5px] font-bold text-danger";

/** Մեկ բլոկ՝ բացվող տող. վերնագիր և «երբ», սեղմելով՝ ձևանմուշի մասերը։ */
function BlockItem({ block, first, open, draft, hymns = 0, video }: { block: GuideBlock; first: boolean; open: boolean; draft: boolean; hymns?: number; video?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!open || !ref.current) return;
    ref.current.open = true;
    ref.current.scrollIntoView({ block: "center" });
  }, [open]);
  return (
    <details ref={ref} id={block.id} className={`group scroll-mt-24 ${first ? "" : divider}`}>
      <summary className="flex min-h-[60px] cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-[rgb(217_181_111/8%)] [&::-webkit-details-marker]:hidden">
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-[16px] leading-snug font-semibold text-ink">{block.title}</span>
          {block.when ? <span className="flex items-center gap-1.5 text-[12.5px] text-muted"><CalendarDays aria-hidden="true" size={13} className="shrink-0 text-gold" />{block.when}</span> : null}
        </span>
        <ChevronDown className="shrink-0 text-faint transition-transform group-open:rotate-180" aria-hidden="true" size={18} />
      </summary>
      <div className="grid gap-2.5 px-4 pb-4">
        <div className="flex flex-wrap gap-1.5">
          {block.tag ? <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${GUIDE_TAGS[block.tag].className}`}>{GUIDE_TAGS[block.tag].label}</span> : null}
          {draft ? <span className={flag}>⚑ Ճշտել</span> : null}
        </div>
        {block.text ? <p className="reading-body m-0 whitespace-pre-line text-[15px] leading-[1.7] text-ink">{block.text}</p> : null}
        {BLOCK_PARTS.map(([key, label]) => block[key] ? (
          key === "why"
            ? <p key={key} className="reading-body m-0 whitespace-pre-line rounded-button bg-[rgb(217_181_111/12%)] px-3.5 py-2.5 text-[14px] leading-[1.65] text-ink"><span className="font-semibold text-gold-bright">Ինչու. </span>{block.why}</p>
            : <div key={key} className="grid gap-1">
                <h3 className="m-0 text-[12px] font-bold tracking-[1.2px] text-gold uppercase">{label}</h3>
                <p className={`reading-body m-0 whitespace-pre-line text-[15px] leading-[1.7] text-ink ${key === "prayer" ? "prayer-text" : ""}`}>{block[key]}</p>
              </div>
        ) : null)}
        <AnswerExtras links={block.links} video={video} />
        {hymns ? <Link className="w-fit text-[14px] font-semibold text-gold-bright" to={`/church/sharakanner?hour=${block.id}`}>Շարականներ՝ {hymns} →</Link> : null}
      </div>
    </details>
  );
}

/** «Կարգեր և վարքեր»-ի ուղեցույցի էջ (Յոթ խորհուրդներ, Հիշատակության օրեր և այլն)։ */
export default function ChurchGuide({ loaderData }: Route.ComponentProps) {
  const { guide, editor, hymns, videos } = loaderData;
  const hash = decodeURIComponent(useLocation().hash.slice(1));
  const checked = guide.status === "published";
  // Դիզայնի փորձ. ?v=a (առանձին քարտեր) և ?v=b (բաց ընթերցանություն)։
  const variant = useSearchParams()[0].get("v");
  if (variant === "a" || variant === "b") return <GuideNew data={loaderData} hash={hash} variant={variant} />;
  if (variant === "c") return <GuideOrnate data={loaderData} hash={hash} />;
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" />
      <header className="mt-2 grid gap-2 px-1">
        <h1 className="m-0 font-noto text-[28px] leading-[36px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[34px] min-[560px]:leading-[42px]">{guide.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`w-fit rounded-chip px-2 py-0.5 text-[11.5px] font-bold ${checked ? "bg-[rgb(61_118_80/16%)] text-success" : "bg-[rgb(217_181_111/20%)] text-gold-bright"}`}>
            {GUIDE_STATUSES[guide.status]}{checked && guide.verifiedBy ? ` · ${guide.verifiedBy}` : ""}
          </span>
          {editor ? <Link className="inline-flex items-center gap-1 text-[13px] font-semibold text-gold-bright" to={`/admin/guides/${guide.slug}`}><Pencil aria-hidden="true" size={13} />Խմբագրել</Link> : null}
        </div>
        {guide.summary ? <p className="reading-body m-0 text-[15px] leading-[1.7] text-muted">{guide.summary}</p> : null}
      </header>

      {/* Եկեղեցական սպասք՝ 3D (առայժմ միայն staging-ում) */}
      {guide.slug === "symbols" ? <VesselsGallery /> : null}

      {guide.body.blocks.length ? (
        <section className="mt-6 grid gap-2" aria-labelledby="guide-blocks">
          <h2 className={groupTitle} id="guide-blocks">Սեղմեք՝ կարդալու համար</h2>
          <div className={`${card} overflow-hidden`}>
            {guide.body.blocks.map((block, index) => <BlockItem key={block.id} block={block} first={index === 0} open={hash === block.id} draft={!checked} hymns={hymns[block.id]} video={videos[block.id]} />)}
          </div>
        </section>
      ) : null}

      {guide.body.faq.length ? (
        <section className="mt-6 grid gap-2" aria-labelledby="guide-faq">
          <h2 className={groupTitle} id="guide-faq">Հաճախ հարցնում են</h2>
          <div className={`${card} px-1`}>
            {guide.body.faq.map((item, index) => (
              <details key={item.q} id={`faq-${index}`} className={`group scroll-mt-24 ${index ? divider : ""}`}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="shrink-0 text-faint transition-transform group-open:rotate-180" aria-hidden="true" size={18} />
                </summary>
                <p className="reading-body m-0 px-3 pb-3 text-[14.5px] leading-[1.65] text-ink">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <SourceNote sources={guide.sources} reviewing={!checked} />
    </PageShell>
  );
}

const share = "grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-[rgb(217_181_111/12%)] hover:text-gold-bright";

/** Բացում է բլոկը և սահում դեպի այն (հասցեում՝ #id)։ */
function jump(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  if (target instanceof HTMLDetailsElement) target.open = true;
  target.querySelector<HTMLDetailsElement>("details")?.setAttribute("open", "");
  history.replaceState(history.state, "", `#${id}`);
  target.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Նոր տեսքը (երկու տարբերակ)։ */
function GuideNew({ data, hash, variant }: { data: Route.ComponentProps["loaderData"]; hash: string; variant: "a" | "b" }) {
  const { guide, editor, hymns, videos, prev, next } = data;
  const checked = guide.status === "published";
  const blocks = guide.body.blocks;
  const path = `/church/${guide.slug}`;
  useEffect(() => { if (hash) jump(hash); }, [hash]);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" />
      <header className="mt-2 grid gap-2.5 px-1">
        <h1 className="m-0 font-noto text-[28px] leading-[36px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[34px] min-[560px]:leading-[42px]">{guide.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
          <span className="inline-flex items-center gap-1"><Clock aria-hidden="true" size={13} className="text-gold" />{readingMinutes(guide.body, guide.summary)} րոպե</span>
          {blocks.length ? <span>· {blocks.length} մաս</span> : null}
          <span className={`rounded-chip px-2 py-0.5 text-[11px] font-bold ${checked ? "bg-[rgb(61_118_80/16%)] text-success" : "bg-[rgb(217_181_111/20%)] text-gold-bright"}`}>{GUIDE_STATUSES[guide.status]}{checked && guide.verifiedBy ? ` · ${guide.verifiedBy}` : ""}</span>
          {editor ? <Link className="inline-flex items-center gap-1 font-semibold text-gold-bright" to={`/admin/guides/${guide.slug}`}><Pencil aria-hidden="true" size={13} />Խմբագրել</Link> : null}
        </div>
        {guide.summary ? <p className="reading-body m-0 text-[15.5px] leading-[1.7] text-ink">{guide.summary}</p> : null}
      </header>

      {blocks.length > 1 ? (variant === "a" ? (
        <nav className="mt-5 grid gap-2" aria-label="Բովանդակություն">
          <h2 className={groupTitle}>Բովանդակություն</h2>
          <ol className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
            {blocks.map((block, index) => (
              <li key={block.id} className={`grid ${index === blocks.length - 1 && index % 2 === 0 ? "col-span-2" : ""}`}>
                <a className="paper-card flex min-h-12 items-center gap-2.5 rounded-button px-3 py-2 text-inherit no-underline" href={`#${block.id}`} onClick={(event) => { event.preventDefault(); jump(block.id); }}>
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[rgb(176_125_46/16%)] text-[12px] font-bold text-gold-bright">{index + 1}</span>
                  <span className="min-w-0 text-[13.5px] leading-tight font-semibold [overflow-wrap:anywhere] text-ink">{block.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : (
        <nav className="no-scrollbar sticky top-0 z-10 -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 py-2" aria-label="Բովանդակություն">
          {blocks.map((block) => <a key={block.id} className="paper-sheet shrink-0 rounded-full border border-edge px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap text-ink no-underline" href={`#${block.id}`} onClick={(event) => { event.preventDefault(); jump(block.id); }}>{block.title}</a>)}
        </nav>
      )) : null}

      <div className={variant === "a" ? "mt-6 grid gap-2.5" : "mt-4 grid gap-3"}>
        {blocks.map((block, index) => variant === "a" ? (
          <details key={block.id} id={block.id} className={`${card} group scroll-mt-4`}>
            <summary className="flex cursor-pointer list-none gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[rgb(176_125_46/16%)] text-[13px] font-bold text-gold-bright">{index + 1}</span>
              <span className="grid min-w-0 flex-1 gap-1.5">
                <span className="font-noto text-[18px] leading-snug font-semibold text-ink">{block.title}</span>
                <BlockChips block={block} draft={!checked} />
                <span className="reading-body line-clamp-2 text-[14px] leading-[1.55] text-muted group-open:hidden">{blockLead(block)}</span>
              </span>
              <ChevronDown className="mt-1 shrink-0 text-faint transition-transform group-open:rotate-180" aria-hidden="true" size={18} />
            </summary>
            <div className="grid gap-3 px-4 pb-4">
              <BlockParts block={block} hymns={hymns[block.id]} video={videos[block.id]} />
              <div className="flex justify-end border-t border-[rgb(150_110_50/14%)] pt-2"><ShareButton className={share} pageUrl={`${path}#${block.id}`} /></div>
            </div>
          </details>
        ) : (
          <article key={block.id} id={block.id} className={`${card} grid scroll-mt-16 gap-2.5 px-4 py-4`}>
            <header className="flex items-start gap-2">
              <span className="grid min-w-0 flex-1 gap-1.5">
                <h2 className="m-0 font-noto text-[20px] leading-snug font-semibold text-ink">{block.title}</h2>
                <BlockChips block={block} draft={!checked} />
              </span>
              <ShareButton className={share} pageUrl={`${path}#${block.id}`} />
            </header>
            <p className="reading-body m-0 text-[16px] leading-[1.65] font-medium text-ink">{blockLead(block)}</p>
            <details className="group">
              <summary className="flex w-fit cursor-pointer list-none items-center gap-1 rounded-full bg-[rgb(217_181_111/14%)] px-3.5 py-1.5 text-[13.5px] font-semibold text-gold-bright [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Մանրամասն</span><span className="hidden group-open:inline">Փակել</span>
                <ChevronDown className="transition-transform group-open:rotate-180" aria-hidden="true" size={15} />
              </summary>
              <div className="mt-3"><BlockParts block={block} skipLead hymns={hymns[block.id]} video={videos[block.id]} /></div>
            </details>
          </article>
        ))}
      </div>

      {guide.body.faq.length ? (
        <section className="mt-7 grid gap-2" aria-labelledby="guide-faq">
          <h2 className={groupTitle} id="guide-faq">Հաճախ հարցնում են</h2>
          <div className={`${card} px-1`}>
            {guide.body.faq.map((item, index) => (
              <details key={item.q} id={`faq-${index}`} className={`group scroll-mt-24 ${index ? divider : ""}`}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="shrink-0 text-faint transition-transform group-open:rotate-180" aria-hidden="true" size={18} />
                </summary>
                <div className="flex items-start gap-2 px-3 pb-3">
                  <p className="reading-body m-0 flex-1 text-[14.5px] leading-[1.65] text-ink">{item.a}</p>
                  <ShareButton className={share} pageUrl={`${path}#faq-${index}`} />
                </div>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <GuideNav prev={prev} next={next} />
      <SourceNote sources={guide.sources} reviewing={!checked} />
    </PageShell>
  );
}

/** Հայերեն տառերով համարներ (Ա, Բ, Գ…), ինչպես «Վարք եկեղեցում»-ում։ */
const LETTERS = "ԱԲԳԴԵԶԷԸԹԺԻԼԽԾԿՀՁՂՃՄ";
const letter = (index: number) => LETTERS[index] ?? String(index + 1);

/** Տարբերակ Գ. համաչափ, կենտրոնացված, զարդանախշ բաժանարարներով։ */
function GuideOrnate({ data, hash }: { data: Route.ComponentProps["loaderData"]; hash: string }) {
  const { guide, editor, hymns, videos, prev, next } = data;
  const checked = guide.status === "published";
  const blocks = guide.body.blocks;
  const path = `/church/${guide.slug}`;
  useEffect(() => { if (hash) jump(hash); }, [hash]);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" />
      <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
        <h1 className="m-0 font-noto text-[30px] leading-[38px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[36px] min-[560px]:leading-[44px]">{guide.title}</h1>
        <img src={divider2} alt="" width={1200} height={126} decoding="async" className="h-[40px] w-full object-contain" />
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
          <span className="inline-flex items-center gap-1"><Clock aria-hidden="true" size={13} className="text-gold" />{readingMinutes(guide.body, guide.summary)} րոպե</span>
          {blocks.length ? <span>· {blocks.length} մաս ·</span> : null}
          <span className={`rounded-chip px-2 py-0.5 text-[11px] font-bold ${checked ? "bg-[rgb(61_118_80/16%)] text-success" : "bg-[rgb(217_181_111/20%)] text-gold-bright"}`}>{GUIDE_STATUSES[guide.status]}{checked && guide.verifiedBy ? ` · ${guide.verifiedBy}` : ""}</span>
        </div>
        {editor ? <Link className="inline-flex items-center gap-1 text-[13px] font-semibold text-gold-bright" to={`/admin/guides/${guide.slug}`}><Pencil aria-hidden="true" size={13} />Խմբագրել</Link> : null}
        {guide.summary ? <p className="reading-body m-0 mt-1 max-w-[520px] text-[15px] leading-[1.75] text-ink">{guide.summary}</p> : null}
      </header>

      {blocks.length > 1 ? (
        <nav className="mt-7 grid gap-3" aria-labelledby="guide-toc">
          <RuleTitle id="guide-toc">Բովանդակություն</RuleTitle>
          <ol className={`${card} m-0 grid list-none p-1.5`}>
            {blocks.map((block, index) => (
              <li key={block.id} className={index ? divider : ""}>
                <a className="flex min-h-12 items-center gap-3 rounded-button px-2.5 py-2 text-inherit no-underline hover:bg-[rgb(217_181_111/10%)]" href={`#${block.id}`} onClick={(event) => { event.preventDefault(); jump(block.id); }}>
                  <span className={`${ringIcon} size-8 font-noto text-[14px] font-semibold`}>{letter(index)}</span>
                  <span className="min-w-0 flex-1 text-[15px] leading-snug font-medium text-ink">{block.title}</span>
                  <ChevronDown className="shrink-0 text-faint" aria-hidden="true" size={16} />
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <Ornament className="mt-8" />

      <div className="mt-6 grid gap-3">
        {blocks.map((block, index) => (
          <details key={block.id} id={block.id} className={`${card} group scroll-mt-4`}>
            <summary className="flex cursor-pointer list-none items-start gap-3.5 px-4 py-4 [&::-webkit-details-marker]:hidden">
              <span className={`${ringIcon} size-11 font-noto text-[18px] font-semibold`}>{letter(index)}</span>
              <span className="grid min-w-0 flex-1 gap-1.5 pt-0.5">
                <span className="font-noto text-[19px] leading-snug font-semibold text-ink">{block.title}</span>
                <BlockChips block={block} draft={!checked} />
                <span className="reading-body line-clamp-2 text-[14px] leading-[1.55] text-muted group-open:hidden">{blockLead(block)}</span>
              </span>
              <ChevronDown className="mt-2.5 shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" size={18} />
            </summary>
            <div className="grid gap-4 px-4 pb-4">
              <span aria-hidden="true" className="h-px bg-[linear-gradient(90deg,transparent,rgb(176_125_46/40%),transparent)]" />
              <BlockParts block={block} hymns={hymns[block.id]} video={videos[block.id]} ornate />
              <div className="flex justify-center"><ShareButton className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-gold-bright hover:bg-[rgb(217_181_111/12%)] [&>span]:leading-none" pageUrl={`${path}#${block.id}`} label /></div>
            </div>
          </details>
        ))}
      </div>

      {guide.body.faq.length ? (
        <section className="mt-9 grid gap-3" aria-labelledby="guide-faq">
          <RuleTitle id="guide-faq">Հաճախ հարցնում են</RuleTitle>
          <div className={`${card} px-1`}>
            {guide.body.faq.map((item, index) => (
              <details key={item.q} id={`faq-${index}`} className={`group scroll-mt-24 ${index ? divider : ""}`}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" size={18} />
                </summary>
                <div className="grid gap-2 px-3 pb-3">
                  <p className="reading-body m-0 text-[14.5px] leading-[1.65] text-ink">{item.a}</p>
                  <ShareButton className="inline-flex w-fit items-center gap-1.5 justify-self-end rounded-full px-3 py-1 text-[12.5px] font-semibold text-gold-bright hover:bg-[rgb(217_181_111/12%)]" pageUrl={`${path}#faq-${index}`} label />
                </div>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <GuideNav prev={prev} next={next} />
      <Ornament className="mt-8" />
      <SourceNote sources={guide.sources} reviewing={!checked} />
    </PageShell>
  );
}
