// «Կարգեր և վարքեր»-ի գլխավոր էջի մարմինը։ /church-ը ցույց է տալիս սովորական քարտեր, /church/v1-ը՝ մագաղաթ, /church/v2-ը՝ կենաց ծառ։
import { Link } from "react-router";
import type { loader } from "../../routes/church";
import { SituationCards, TodayCard } from "../church-hub";
import { LifeTree } from "./life-tree";
import { ParchmentSituations } from "./parchment-situations";
import { SourceNote } from "../etiquette-ui";
import { SectionRows, sectionH2 } from "./section-parts";
import { useChurchSearchSheet } from "../church-search";
import { usePreloadChurchIndex } from "./search-hooks";
import { PageHeader, PageShell } from "../page-layout";
import { SiteNav } from "../site-nav";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../../data/church";
import { inSituationList, SITUATIONS } from "../../data/situations";
import { applyTextEdits } from "../../utils/content-edits";
import divider2 from "../../assets/divider2.webp";

type Props = { data: Awaited<ReturnType<typeof loader>>; situations: "cards" | "parchment" | "tree" };

/** «Ի՞նչ անել, երբ…», «Այսօր», 6 բաժինը։ Ամբողջական պատասխաններ այստեղ չկան։ */
export function ChurchHome({ data, situations }: Props) {
  const { editor, sections, today, textEdits } = data;
  const search = useChurchSearchSheet();
  usePreloadChurchIndex();
  const items = applyTextEdits(SITUATIONS, textEdits, "situation:", (item) => item.id).filter(inSituationList);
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
        {situations === "parchment" ? <ParchmentSituations items={items} /> : situations === "tree" ? <LifeTree items={items} /> : <SituationCards items={items} />}
      </section>

      <section className="mt-8 grid gap-3" id="sections" aria-labelledby="church-all">
        <h2 className={sectionH2} id="church-all">Բաժիններ</h2>
        <SectionRows rows={sections} />
      </section>

      {editor ? <p className="mt-5 mb-0 text-center text-sm"><Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/admin/guides">Խմբագրել ուղեցույցները</Link>{" · "}<Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/admin/texts">Մյուս տեքստերը</Link></p> : null}
      <SourceNote />
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի գլխավոր էջի մարմինը. կանչում են routes/church.tsx-ը (քարտեր) և routes/church-v1.tsx-ը (մագաղաթ) և routes/church-v2.tsx-ը (կենաց ծառ)։
