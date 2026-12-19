import { env } from "cloudflare:workers";
import { Link } from "react-router";
import type { Route } from "./+types/church";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { TodayCard } from "../components/church-hub";
import { ParchmentSituations } from "../components/church/parchment-situations";
import { PriestNote, SectionRows, sectionH2 } from "../components/church/section-parts";
import { usePreloadChurchIndex, useChurchSearchSheet } from "../components/church-search";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../data/church";
import { CHURCH_SECTIONS, churchSectionPath } from "../data/church-sections";
import { listOverrides } from "../data/calendar.server";
import { remember } from "../data/memory-cache.server";
import { inSituationList, SITUATIONS } from "../data/situations";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdits } from "../utils/content-edits";
import divider2 from "../assets/divider2.webp";
import { getTodayAndNext } from "../utils/church-calendar";
import { yerevanDay } from "../utils/liturgy";
import { seoMeta } from "../utils/seo";

export function meta({}: Route.MetaArgs) {
  return seoMeta({ title: `${CHURCH_TITLE} — Apostolic.am`, description: `${CHURCH_SUBTITLE}՝ պարզ և կարճ։`, path: "/church" });
}

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await getOptionalTelegramAdmin(request, env.DB).catch(() => null);
  const day = yerevanDay();
  const overrides = await Promise.all([0, 1].map((shift) => {
    // Այս և հաջորդ տարվա ուղղումները՝ նույնը, ինչ օրացույցն է ցույց տալիս («Հաջորդը»-ն էլ համընկնում է)
    const year = Number(day.slice(0, 4)) + shift;
    return remember(env.DB, `calendar-${year}`, 600_000, () => listOverrides(env.DB, year)).catch(() => []);
  })).then((lists) => lists.flat());
  const textEdits = await loadTextEdits(env.DB, "section:", "situation:");
  return {
    textEdits,
    editor: can(admin, "guides"),
    today: getTodayAndNext(day, overrides),
    sections: applyTextEdits(CHURCH_SECTIONS, textEdits, "section:", (item) => item.key).map(({ key, title, intro, icon }) => ({ key, title, text: intro, icon, to: churchSectionPath(key) })),
  };
}

/** «Կարգեր և վարքեր»՝ «Ի՞նչ անել, երբ…», «Այսօր», 6 բաժինը և «Բոլոր հարցերը»։ Ամբողջական պատասխաններ այստեղ չկան։ */
export default function Church({ loaderData }: Route.ComponentProps) {
  const { editor, sections, today, textEdits } = loaderData;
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

      {/* «Այսօր» քարտը՝ էջի սկզբում (տիրոջ որոշում, 2026-12-16) */}
      <div className="mt-6"><TodayCard today={today} /></div>

      <section className="mt-8 grid gap-3" aria-labelledby="church-what">
        <h2 className={sectionH2} id="church-what">Ի՞նչ անել, երբ…</h2>
        {/* Խոստովանությունը (Ապաշխարության էջում) և երեխայի մկրտությունը («Երեխա է ծնվել» էջից) այստեղ չեն */}
        <ParchmentSituations items={applyTextEdits(SITUATIONS, textEdits, "situation:", (item) => item.id).filter(inSituationList)} />
      </section>

      <section className="mt-8 grid gap-3" id="sections" aria-labelledby="church-all">
        <h2 className={sectionH2} id="church-all">Բաժիններ</h2>
        <SectionRows rows={sections} />
      </section>

      {editor ? <p className="mt-5 mb-0 text-center text-sm"><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/admin/guides">Խմբագրել ուղեցույցները</Link>{" · "}<Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/admin/texts">Մյուս տեքստերը</Link></p> : null}
      <PriestNote />
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի գլխավոր էջը (/church)՝ «Այսօր», «Ի՞նչ անել, երբ…», 6 բաժինը (app/data/church-sections.ts)։
