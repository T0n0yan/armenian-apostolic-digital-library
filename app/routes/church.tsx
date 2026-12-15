import { env } from "cloudflare:workers";
import { Link } from "react-router";
import type { Route } from "./+types/church";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { SituationCards, TodayCard } from "../components/church-hub";
import { PriestNote, SectionRows, sectionH2 } from "../components/church/section-parts";
import { usePreloadChurchIndex, useChurchSearchSheet } from "../components/church-search";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../data/church";
import { CHURCH_SECTIONS, churchSectionPath } from "../data/church-sections";
import { listOverrides } from "../data/calendar.server";
import { remember } from "../data/memory-cache.server";
import { SITUATIONS } from "../data/situations";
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
  return {
    editor: can(admin, "guides"),
    today: getTodayAndNext(day, overrides),
    sections: CHURCH_SECTIONS.map(({ key, title, intro, icon }) => ({ key, title, text: intro, icon, to: churchSectionPath(key) })),
  };
}

/** «Կարգեր և վարքեր»՝ «Ի՞նչ անել, երբ…», «Այսօր», 6 բաժինը և «Բոլոր հարցերը»։ Ամբողջական պատասխաններ այստեղ չկան։ */
export default function Church({ loaderData }: Route.ComponentProps) {
  const { editor, sections, today } = loaderData;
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
        <h2 className={sectionH2} id="church-what">Ի՞նչ անել, երբ…</h2>
        {/* Խոստովանությունը այստեղ չէ (տիրոջ որոշում, 2026-12-15). դրա քայլերը Ապաշխարության էջում են։ */}
        <SituationCards items={SITUATIONS.filter((item) => item.id !== "confession")} />
      </section>

      <div className="mt-6"><TodayCard today={today} /></div>

      <section className="mt-8 grid gap-3" id="sections" aria-labelledby="church-all">
        <h2 className={sectionH2} id="church-all">Բաժիններ</h2>
        <SectionRows rows={sections} />
        <Link className="inline-flex min-h-11 w-fit items-center px-1 text-base font-semibold text-gold-bright" to="/church/questions">Բոլոր հարցերը →</Link>
      </section>

      {editor ? <p className="mt-5 mb-0 text-center text-sm"><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/admin/guides">Խմբագրել ուղեցույցները</Link></p> : null}
      <PriestNote />
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի գլխավոր էջը (/church)՝ «Ի՞նչ անել, երբ…», «Այսօր», 6 բաժինը (app/data/church-sections.ts)։
