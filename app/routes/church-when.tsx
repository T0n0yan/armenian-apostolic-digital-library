import { env } from "cloudflare:workers";
import { ChevronRight } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import type { Route } from "./+types/church-when";
import { SITUATION_ICONS } from "../components/church-hub";
import { useChurchSearchSheet } from "../components/church-search";
import { ringIcon } from "../components/guide-parts";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_TITLE } from "../data/church";
import { inSituationList, SITUATIONS, situationHref } from "../data/situations";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdits } from "../utils/content-edits";

export async function loader() {
  return { textEdits: await loadTextEdits(env.DB, "situation:") };
}

const TITLE = "Ի՞նչ անել, երբ…";

export function meta({}: Route.MetaArgs) {
  return seoMeta({
    title: `${TITLE} — ${CHURCH_TITLE} — Apostolic.am`,
    description: "Երեխա է ծնվել, ամուսնություն, մահ, խոստովանություն, տնօրհնեք, առաջին անգամ եկեղեցում՝ ինչ անել քայլ առ քայլ։",
    path: "/church/when",
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: TITLE, path: "/church/when" }])],
  });
}

/** «Ի՞նչ անել, երբ…»՝ իրավիճակների ցուցակ. ամեն մեկը իր թեմայի էջում կամ իր էջում է (տվյալները՝ app/data/situations.ts)։ */
export default function ChurchWhen({ loaderData }: Route.ComponentProps) {
  const search = useChurchSearchSheet();
  const navigate = useNavigate();
  // Հին հասցեները (/church/when#death)՝ նոր էջին. #-ը սերվեր չի հասնում, ուստի տեղափոխումը բրաուզերում է
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const found = SITUATIONS.find((item) => item.id === id);
    if (found) navigate(situationHref(found), { replace: true });
  }, [navigate]);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" onSearch={search.open} />
      {search.sheet}
      <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
        <h1 className="m-0 font-noto text-[1.875rem] leading-tight font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[2.25rem]">{TITLE}</h1>
        <p className="m-0 max-w-[480px] text-base leading-[1.6] text-muted">Կյանքի կարևոր պահեր՝ ինչ անել քայլ առ քայլ և ում դիմել</p>
      </header>
      <ul className="paper-card mt-6 mb-0 list-none overflow-hidden rounded-card p-0">
        {applyTextEdits(SITUATIONS, loaderData.textEdits, "situation:", (item) => item.id).filter(inSituationList).map((item, index) => {
          const Icon = SITUATION_ICONS[item.icon];
          return (
            <li key={item.id} className={index ? "border-t border-edge" : ""}>
              <Link className="flex min-h-[64px] items-center gap-3 px-3.5 py-3 text-inherit no-underline" to={situationHref(item)}>
                <span className={`${ringIcon} size-10`} aria-hidden="true"><Icon size={19} strokeWidth={1.7} /></span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <strong className="font-noto text-base leading-snug font-semibold text-ink">{item.title}</strong>
                  <span className="line-clamp-2 text-sm leading-snug text-muted">{item.short}</span>
                </span>
                <ChevronRight className="shrink-0 text-gold" aria-hidden="true" size={17} />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-sm leading-relaxed text-muted">
        Տեքստը կազմված է Հայ Առաքելական Եկեղեցու գրքերի հիման վրա և դեռ սպասում է հոգևորականի ստուգման։ Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։
      </p>
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. /church/when՝ «Ի՞նչ անել, երբ…» իրավիճակների ցուցակը. ամեն մեկը տանում է իր թեմայի էջ։
