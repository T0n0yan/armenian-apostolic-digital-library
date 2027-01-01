import { CalendarDays, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { clearRecentSearches, readRecentSearches } from "../../utils/recent-searches";
import { SECTIONS } from "../../utils/sections";
import { CategoryIcon } from "../category-icon";
import { EtiquetteIcon } from "../topic-icons";
import { pageTitled } from "./use-site-find";

// Վերնագրերը կայքում եղած էջերինն են։ Էջը չկա կամ տվյալները դեռ չեն բեռնվել՝ նույն բառերով որոնում է։
const COMMON = [
  { icon: <CategoryIcon categoryId="category_prayers" size={22} />, section: SECTIONS.category_prayers.title, title: "Երեկոյան աղոթք" },
  { icon: <CategoryIcon categoryId="category_prayers" size={22} />, section: SECTIONS.category_prayers.title, title: "Ննջեցյալների համար" },
  { icon: <EtiquetteIcon size={22} />, section: "Ի՞նչ անել, երբ…", title: "Ուզում եմ մկրտվել" },
  { icon: <CalendarDays size={22} strokeWidth={1.7} />, section: "Տոնացույց", title: "Ե՞րբ է Սուրբ Զատիկը" },
];
const PLACES = [
  ...(["category_prayers", "category_psalms", "category_gospel_teachings", "category_saints_lives"] as const).map((id) => ({ to: `/${SECTIONS[id].slug}`, title: SECTIONS[id].title })),
  { to: "/church", title: "Կարգեր և վարքեր" }, { to: "/places", title: "Սրբավայրեր" },
];
const heading = "m-0 px-1 text-sm font-semibold text-gold";

/** Դատարկ դաշտի տակ՝ վերջին որոնումները, հաճախ պետք եղածը և բաժինները։ */
export function SearchStart({ onPick, onLeave }: { onPick: (query: string) => void; onLeave: () => void }) {
  const [recent, setRecent] = useState(() => (typeof window === "undefined" ? [] : readRecentSearches()));
  const navigate = useNavigate();
  const open = (title: string) => {
    const page = pageTitled(title);
    if (!page) { onPick(title); return; }
    onLeave();
    void navigate(page);
  };
  return (
    <div className="mt-5 grid gap-6">
      {recent.length ? (
        <section className="grid gap-2.5" aria-labelledby="search-recent">
          <div className="flex items-center justify-between gap-3">
            <h2 className={heading} id="search-recent">Վերջին որոնումներս</h2>
            <button type="button" className="min-h-9 cursor-pointer border-0 bg-transparent px-1 text-[0.8125rem] font-semibold text-muted hover:text-ink" onClick={() => { clearRecentSearches(); setRecent([]); }}>Մաքրել</button>
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {recent.map((query) => <li key={query} className="max-w-full"><button type="button" className="search-chip max-w-full" onClick={() => onPick(query)}><span className="truncate">{query}</span></button></li>)}
          </ul>
        </section>
      ) : null}
      <section className="grid gap-2.5" aria-labelledby="search-common">
        <h2 className={heading} id="search-common">Հաճախ պետք է լինում</h2>
        <ul className="search-list paper-card">
          {COMMON.map(({ icon, section, title }) => (
            <li key={title}>
              <button type="button" className="paper-row flex min-h-[64px] w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-3.5 py-2.5 text-left text-inherit" onClick={() => open(title)}>
                <span className="grid size-11 shrink-0 place-items-center rounded-control bg-[rgb(217_181_111/16%)] text-gold-bright" aria-hidden="true">{icon}</span>
                <span className="grid min-w-0 flex-1 gap-0.5"><span className="text-[0.75rem] font-semibold text-gold">{section}</span><strong className="font-noto text-[0.9688rem] leading-snug font-semibold text-ink">{title}</strong></span>
                <ChevronRight className="row-arrow shrink-0 text-faint" aria-hidden="true" size={17} />
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-2.5" aria-labelledby="search-sections">
        <h2 className={heading} id="search-sections">Բաժիններ</h2>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {PLACES.map(({ to, title }) => <li key={to}><Link className="search-chip" to={to} onClick={onLeave}>{title}</Link></li>)}
        </ul>
      </section>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. որոնման սկզբի տեսքը՝ մինչև մարդը որևէ բան գրի. կանչում է search-body.tsx-ը։
