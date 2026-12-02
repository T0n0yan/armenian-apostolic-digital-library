import { env } from "cloudflare:workers";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useRef } from "react";
import { Link, useSearchParams, type ShouldRevalidateFunctionArgs } from "react-router";
import { ChurchSearchField, ChurchSearchResults } from "../components/church-search";
import type { Route } from "./+types/church";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { ChurchIcon } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../data/church";
import { listGuides } from "../data/guides.server";
import { GUIDE_SECTIONS, guidePath, type GuideSection } from "../utils/guides";
import { seoMeta } from "../utils/seo";
import { Ornament, QUICK_LINKS, RuleTitle, ringIcon, TodayPlate } from "../components/guide-parts";
import { onSummaryClick } from "../utils/smooth-details";
import divider2 from "../assets/divider2.webp";
import { listOverrides } from "../data/calendar.server";
import { remember } from "../data/memory-cache.server";
import { todayLine } from "../utils/church-calendar";
import { yerevanDay } from "../utils/liturgy";

export function meta({}: Route.MetaArgs) {
  return seoMeta({ title: `${CHURCH_TITLE} — Apostolic.am`, description: `${CHURCH_SUBTITLE}՝ պարզ և կարճ։`, path: "/church" });
}

/** Որոնման ?q= փոխվելիս էջի տվյալները նորից չբերել (որոնումը առանձին API է)։ */
export function shouldRevalidate({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  if (!formMethod && currentUrl.pathname === nextUrl.pathname) {
    const strip = (url: URL) => { const params = new URLSearchParams(url.search); params.delete("q"); return params.toString(); };
    if (strip(currentUrl) === strip(nextUrl)) return false;
  }
  return defaultShouldRevalidate;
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

/** «Կարգեր և վարքեր»՝ «Այսօր» տող, «Սկսել այստեղից» (3 մուտք) և բացվող խմբեր (տիրոջ ընտրած Բ տարբերակ)։ */
export default function Church({ loaderData }: Route.ComponentProps) {
  const { editor, sections, today } = loaderData;
  // Սևագրերը այստեղ չեն երևում (ոչ ոքի). խմբագիրը դրանք գտնում է /admin/guides-ում։
  // «Սկսել այստեղից»-ի ուղեցույցները խմբերում չեն կրկնվում (դատարկ խումբը, օր.՝ «Վարք», չի երևում)։
  const quick = new Set(QUICK_LINKS.map((link) => link.slug));
  const groups = (Object.keys(GUIDE_SECTIONS) as GuideSection[]).map((key) => ({ key, title: GUIDE_SECTIONS[key], items: sections.filter((section) => section.section === key && !quick.has(section.slug)) })).filter((group) => group.items.length);
  const input = useRef<HTMLInputElement>(null);
  const query = (useSearchParams()[0].get("q") ?? "").trim();
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/" backLabel="Գրադարան" title="" onSearch={() => input.current?.focus()} />
      <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
        <h1 className="m-0 font-noto text-[30px] leading-[38px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[36px] min-[560px]:leading-[44px]">{CHURCH_TITLE}</h1>
        <img src={divider2} alt="" width={1200} height={126} decoding="async" className="h-[40px] w-full object-contain" />
        <p className="m-0 max-w-[420px] text-[14px] leading-[1.6] text-muted">{CHURCH_SUBTITLE}</p>
      </header>
      <ChurchSearchField ref={input} />

      {query ? <ChurchSearchResults query={query} /> : (
        <>
          <div className="mt-5"><TodayPlate today={today} /></div>
          <div className="mt-6"><RuleTitle>Սկսել այստեղից</RuleTitle></div>
          <ul className="m-0 mt-3 grid list-none grid-cols-3 gap-2 p-0">
            {QUICK_LINKS.map(({ title, slug, to, icon: Icon }) => (
              <li key={slug} className="grid">
                <Link className="paper-card grid min-h-[104px] content-center justify-items-center gap-2 rounded-card px-1.5 py-3 text-center text-inherit no-underline" to={sections.find((section) => section.slug === slug)?.path ?? to}>
                  <span className={`${ringIcon} size-10`}><Icon aria-hidden="true" size={19} strokeWidth={1.7} /></span>
                  {/* Վերնագրի տեղը միշտ 2 տող է, որ մեկ տողանոցի պատկերակը ցածր չիջնի (3 քարտերը մի գծով) */}
                  <strong className="grid min-h-[2.75em] place-items-center font-noto text-[13.5px] leading-snug font-semibold text-balance text-ink">{title}</strong>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-7"><RuleTitle>Բոլոր բաժինները</RuleTitle></div>
          <div className="mt-3 grid gap-2.5">
            {groups.map((group, index) => group.items.length === 1 ? (
              // Մեկ ուղեցույցով խումբը (Հարց ու պատասխան)՝ ուղղակի հղում, բացվելու կարիք չունի։
              <Link key={group.key} className="paper-card flex min-h-[76px] items-center gap-3.5 px-3.5 py-3 text-inherit no-underline" to={group.items[0].path}>
                <span className={`${ringIcon} size-[42px]`}><ChurchIcon icon={group.items[0].icon} size={21} /></span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <strong className="font-noto text-[16px] leading-[22px] font-semibold text-ink">{group.title}</strong>
                  <span className="line-clamp-2 text-[12.5px] leading-snug text-faint">{group.items[0].description}</span>
                </span>
                <ArrowRight className="mr-1 shrink-0 text-gold" aria-hidden="true" size={18} strokeWidth={1.8} />
              </Link>
            ) : (
              <details key={group.key} className="paper-card group overflow-hidden rounded-card" id={`church-${group.key}`} open={index === 0}>
                <summary className="flex min-h-[76px] cursor-pointer list-none items-center gap-3.5 px-3.5 py-3" onClick={onSummaryClick}>
                  <span className={`${ringIcon} size-[42px]`}><ChurchIcon icon={group.items[0].icon} size={21} /></span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <strong className="font-noto text-[16px] leading-[22px] font-semibold text-ink">{group.title}</strong>
                    <span className="line-clamp-2 text-[12.5px] leading-snug text-faint">{group.items.map((item) => item.title).join(" · ")}</span>
                  </span>
                  <ChevronDown className="mr-1 shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" size={18} strokeWidth={1.8} />
                </summary>
                <ul className="m-0 list-none p-0">
                  {group.items.map((section) => (
                    <li key={section.slug} className="border-t border-edge">
                      <Link className="flex min-h-[64px] items-center gap-3 py-3 pr-3.5 pl-[70px] text-inherit no-underline" to={section.path}>
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <strong className="font-noto text-[15px] leading-[21px] font-semibold text-ink">{section.title}</strong>
                          <span className="line-clamp-2 text-[12.5px] leading-snug text-faint">{section.description}</span>
                        </span>
                        <ArrowRight className="mr-1 shrink-0 text-gold" aria-hidden="true" size={17} strokeWidth={1.8} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
          <Ornament className="mt-8" />
        </>
      )}

      {editor ? <p className="mt-5 mb-0 text-center text-[13px]"><Link className="font-semibold text-gold-bright" to="/admin/guides">Խմբագրել ուղեցույցները</Link></p> : null}
      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-[12.5px] leading-relaxed text-muted">
        Այս բաժինը հիմնված է Հայ Առաքելական Եկեղեցու հոգևորականների գրքերի վրա։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
      </p>
    </PageShell>
  );
}
