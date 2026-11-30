import { env } from "cloudflare:workers";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { ChurchSearchField, ChurchSearchResults } from "../components/church-search";
import type { Route } from "./+types/church";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { card, ChurchIcon, groupTitle } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../data/church";
import { listGuides } from "../data/guides.server";
import { GUIDE_SECTIONS, guidePath, type GuideSection } from "../utils/guides";
import { seoMeta } from "../utils/seo";
import { Ornament, QUICK_LINKS, RuleTitle, ringIcon, TodayCard, TodayPlate } from "../components/guide-parts";
import divider2 from "../assets/divider2.webp";
import { listOverrides } from "../data/calendar.server";
import { remember } from "../data/memory-cache.server";
import { todayLine } from "../utils/church-calendar";
import { yerevanDay } from "../utils/liturgy";

export function meta({}: Route.MetaArgs) {
  return seoMeta({ title: `${CHURCH_TITLE} — Apostolic.am`, description: `${CHURCH_SUBTITLE}՝ պարզ և կարճ։`, path: "/church" });
}

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await getOptionalTelegramAdmin(request, env.DB).catch(() => null);
  const day = yerevanDay();
  const [guides, overrides] = await Promise.all([
    listGuides(env.DB),
    remember(env.DB, `calendar-${day.slice(0, 4)}`, 600_000, () => listOverrides(env.DB, Number(day.slice(0, 4)))).catch(() => []),
  ]);
  const editor = can(admin, "guides");
  return {
    editor,
    today: todayLine(day, overrides),
    sections: guides.map(({ slug, title, description, icon, kind, link, section }) => ({ slug, title, description, icon, path: guidePath({ slug, kind, link }), section })),
  };
}

const row = "flex min-h-[64px] items-center gap-3.5 px-4 py-3 text-inherit no-underline";
const divider = "border-t border-[rgb(150_110_50/14%)]";

/** «Կարգեր և վարքեր»՝ ենթաբաժինների ցուցակ (ուղեցույցները՝ բազայից)։ */
export default function Church({ loaderData }: Route.ComponentProps) {
  const { editor, sections, today } = loaderData;
  // Սևագրերը այստեղ չեն երևում (ոչ ոքի). խմբագիրը դրանք գտնում է /admin/guides-ում։
  const groups = (Object.keys(GUIDE_SECTIONS) as GuideSection[]).map((key) => ({ key, title: GUIDE_SECTIONS[key], items: sections.filter((section) => section.section === key) })).filter((group) => group.items.length);
  const input = useRef<HTMLInputElement>(null);
  const [params] = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  // Դիզայնի փորձ. ?v=a (սալիկների ցանց) և ?v=b (խմբերի կոճակներ)։
  const variant = params.get("v");
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/" backLabel="Գրադարան" title="" onSearch={() => input.current?.focus()} />
      {variant === "c" ? (
        <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
          <h1 className="m-0 font-noto text-[30px] leading-[38px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[36px] min-[560px]:leading-[44px]">{CHURCH_TITLE}</h1>
          <img src={divider2} alt="" width={1200} height={126} decoding="async" className="h-[40px] w-full object-contain" />
          <p className="m-0 max-w-[420px] text-[14px] leading-[1.6] text-muted">{CHURCH_SUBTITLE}</p>
        </header>
      ) : (
      <header className="mt-2 grid gap-1.5 px-1">
        <h1 className="m-0 font-noto text-[30px] leading-[38px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[36px] min-[560px]:leading-[44px]">{CHURCH_TITLE}</h1>
        <p className="m-0 text-[14.5px] leading-[1.6] text-muted">{CHURCH_SUBTITLE}</p>
      </header>
      )}
      <ChurchSearchField ref={input} />

      {query ? <ChurchSearchResults query={query} /> : variant === "a" ? <HubGrid today={today} groups={groups} /> : variant === "b" ? <HubTabs today={today} groups={groups} /> : variant === "c" ? <HubOrnate today={today} groups={groups} /> : (<>
      {groups.map((group) => (
        <section key={group.key} className="mt-6 grid gap-2" aria-labelledby={`church-${group.key}`}>
          <h2 className={groupTitle} id={`church-${group.key}`}>{group.title}</h2>
          <ul className={`${card} m-0 list-none p-0`}>
            {group.items.map((section, index) => (
              <li key={section.slug} className={index ? divider : ""}>
                <Link className={row} to={section.path}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-control bg-[rgb(176_125_46/14%)] text-gold-bright"><ChurchIcon icon={section.icon} /></span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <strong className="text-[16px] leading-snug font-semibold text-ink">{section.title}</strong>
                    <span className="text-[13px] leading-snug text-muted">{section.description}</span>
                  </span>
                  <ChevronRight className="shrink-0 text-faint" aria-hidden="true" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      </>)}

      {editor ? <p className="mt-5 mb-0 text-center text-[13px]"><Link className="font-semibold text-gold-bright" to="/admin/guides">Խմբագրել ուղեցույցները</Link></p> : null}
      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-[12.5px] leading-relaxed text-muted">
        Այս բաժինը հիմնված է Հայ Առաքելական Եկեղեցու հոգևորականների գրքերի վրա։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
      </p>
    </PageShell>
  );
}

type HubGroup = { key: GuideSection; title: string; items: Array<{ slug: string; title: string; description: string; icon: string; path: string }> };

/** Տարբերակ Ա. «Այսօր», 4 մեծ սալիկ, խմբերը՝ 2 սյունակով քարտեր։ */
function HubGrid({ today, groups }: { today: Parameters<typeof TodayCard>[0]["today"]; groups: HubGroup[] }) {
  return (
    <>
      <div className="mt-5"><TodayCard today={today} /></div>
      <ul className="m-0 mt-3 grid list-none grid-cols-2 gap-2 p-0">
        {QUICK_LINKS.map(({ title, to, icon: Icon }) => (
          <li key={to} className="grid">
            <Link className="paper-card grid min-h-[92px] content-between gap-2 rounded-card p-3.5 text-inherit no-underline" to={to}>
              <span className="grid size-9 place-items-center rounded-full bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[#2a1708]"><Icon aria-hidden="true" size={18} strokeWidth={1.9} /></span>
              <strong className="text-[15px] leading-snug font-semibold text-ink">{title}</strong>
            </Link>
          </li>
        ))}
      </ul>
      {groups.map((group) => (
        <section key={group.key} className="mt-7 grid gap-2.5" aria-labelledby={`church-${group.key}`}>
          <h2 className={groupTitle} id={`church-${group.key}`}>{group.title}</h2>
          <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
            {group.items.map((section, index) => (
              <li key={section.slug} className={`grid ${index === group.items.length - 1 && index % 2 === 0 ? "col-span-2" : ""}`}>
                <Link className="paper-card grid content-start gap-2 rounded-card p-3.5 text-inherit no-underline" to={section.path}>
                  <span className="grid size-9 place-items-center rounded-control bg-[rgb(176_125_46/14%)] text-gold-bright"><ChurchIcon icon={section.icon} size={18} /></span>
                  <strong className="text-[14.5px] leading-snug font-semibold [overflow-wrap:anywhere] text-ink">{section.title}</strong>
                  <span className="line-clamp-2 text-[12.5px] leading-snug text-muted">{section.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** Տարբերակ Բ. «Այսօր» (փոքր), 4 կլոր կոճակ, վերևում խմբերի կոճակներ, ցանկը՝ մեկ տողանի նկարագրությամբ։ */
function HubTabs({ today, groups }: { today: Parameters<typeof TodayCard>[0]["today"]; groups: HubGroup[] }) {
  return (
    <>
      <div className="mt-5"><TodayCard today={today} compact /></div>
      <ul className="paper-panel m-0 mt-3 grid list-none grid-cols-4 gap-1 rounded-card p-1.5">
        {QUICK_LINKS.map(({ title, to, icon: Icon }) => (
          <li key={to} className="grid">
            <Link className="grid content-start justify-items-center gap-1.5 rounded-button px-1 py-2.5 text-center text-inherit no-underline hover:bg-[rgb(217_181_111/10%)]" to={to}>
              <span className="grid size-11 place-items-center rounded-full bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[#2a1708]"><Icon aria-hidden="true" size={20} strokeWidth={1.9} /></span>
              <span className="text-[12px] leading-tight font-semibold text-ink">{title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <nav className="no-scrollbar sticky top-0 z-10 -mx-4 mt-5 flex gap-1.5 overflow-x-auto px-4 py-2" aria-label="Խմբեր">
        {groups.map((group) => <a key={group.key} className="paper-sheet shrink-0 rounded-full border border-edge px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap text-ink no-underline" href={`#church-${group.key}`}>{group.title}</a>)}
      </nav>
      {groups.map((group) => (
        <section key={group.key} className="mt-4 grid scroll-mt-16 gap-2" id={`church-${group.key}`} aria-label={group.title}>
          <h2 className={groupTitle}>{group.title}</h2>
          <ul className={`${card} m-0 list-none p-0`}>
            {group.items.map((section, index) => (
              <li key={section.slug} className={index ? divider : ""}>
                <Link className="flex min-h-[56px] items-center gap-3 px-3.5 py-2.5 text-inherit no-underline" to={section.path}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-control bg-[rgb(176_125_46/14%)] text-gold-bright"><ChurchIcon icon={section.icon} size={18} /></span>
                  <span className="grid min-w-0 flex-1">
                    <strong className="text-[15.5px] leading-snug font-semibold text-ink">{section.title}</strong>
                    <span className="truncate text-[12.5px] leading-snug text-muted">{section.description}</span>
                  </span>
                  <ChevronRight className="shrink-0 text-faint" aria-hidden="true" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** Տարբերակ Գ. համաչափ, կենտրոնացված, զարդանախշ բաժանարարներով։ */
function HubOrnate({ today, groups }: { today: Parameters<typeof TodayCard>[0]["today"]; groups: HubGroup[] }) {
  return (
    <>
      <div className="mt-5"><TodayPlate today={today} /></div>
      <ul className="m-0 mt-3 grid list-none grid-cols-2 gap-2.5 p-0">
        {QUICK_LINKS.map(({ title, to, icon: Icon }) => (
          <li key={to} className="grid">
            <Link className="paper-card grid min-h-[118px] content-center justify-items-center gap-2.5 rounded-card px-3 py-4 text-center text-inherit no-underline" to={to}>
              <span className={`${ringIcon} size-12`}><Icon aria-hidden="true" size={22} strokeWidth={1.7} /></span>
              <strong className="font-noto text-[15px] leading-snug font-semibold text-balance text-ink">{title}</strong>
            </Link>
          </li>
        ))}
      </ul>
      <Ornament className="mt-7" />
      <nav className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Խմբեր">
        {groups.map((group) => <a key={group.key} className="paper-card rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-ink no-underline" href={`#church-${group.key}`}>{group.title}</a>)}
      </nav>
      {groups.map((group) => (
        <section key={group.key} className="mt-8 grid scroll-mt-6 gap-3" id={`church-${group.key}`} aria-label={group.title}>
          <RuleTitle>{group.title}</RuleTitle>
          <ul className="m-0 grid list-none gap-2.5 p-0">
            {group.items.map((section) => (
              <li key={section.slug}>
                <Link className="paper-card flex min-h-[76px] items-center gap-3.5 px-3.5 py-3 text-inherit no-underline" to={section.path}>
                  <span className={`${ringIcon} size-[42px]`}><ChurchIcon icon={section.icon} size={21} /></span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <strong className="font-noto text-[16px] leading-[22px] font-semibold text-ink">{section.title}</strong>
                    <span className="line-clamp-2 text-[12.5px] leading-snug text-faint">{section.description}</span>
                  </span>
                  <ArrowRight className="mr-1 shrink-0 text-gold" aria-hidden="true" size={18} strokeWidth={1.8} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Ornament className="mt-8" />
    </>
  );
}
