import { useEffect, useRef, useState } from "react";

import type { Route } from "./+types/search";
import { RouteErrorPage } from "../components/error-page";
import { PageHeader, PageShell } from "../components/page-layout";
import SearchBody from "../components/search/search-body";
import { SearchField } from "../components/search/search-field";
import { SiteNav } from "../components/site-nav";
import { searchPage } from "../data/search-page.server";
import { writeUrlQuery } from "../components/church/search-hooks";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Որոնում — Apostolic.am" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export const loader = ({ request }: Route.LoaderArgs) => searchPage(request);

/** Կայքի ներսից բացելիս սերվերի հարցում պետք չէ. հեռախոսն ինքն է որոնում (components/search/use-site-find.ts)։ */
export function clientLoader({ request }: Route.ClientLoaderArgs): Awaited<ReturnType<typeof searchPage>> {
  return { query: (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 120), group: "", server: null };
}

/** Ընտրված կոճակը հիշվում է պատմության քայլում, որ «հետ» գալիս նույնը լինի։ */
const keptGroup = () => (typeof window === "undefined" ? null : (window.history.state as { searchGroup?: string } | null)?.searchGroup ?? null);

export default function Search({ loaderData }: Route.ComponentProps) {
  const [query, setQuery] = useState(loaderData.query);
  const [group, setGroup] = useState(loaderData.group);
  const [submitted, setSubmitted] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  // Նույն էջում ուրիշ հղում բացվեց (նոր ?q=)
  const [from, setFrom] = useState(loaderData);
  if (from !== loaderData) { setFrom(loaderData); setQuery(loaderData.query); setGroup(loaderData.group); }
  useEffect(() => {
    const kept = keptGroup();
    if (kept) setGroup(kept);
  }, [loaderData]);
  useEffect(() => { if (!loaderData.query) input.current?.focus({ preventScroll: true }); }, [loaderData]);
  // Հասցեն՝ գրելուց մի պահ հետո, առանց էջը նորից բեռնելու
  useEffect(() => {
    const timer = setTimeout(() => writeUrlQuery(query), query.trim() ? 300 : 0);
    return () => clearTimeout(timer);
  }, [query]);
  const change = (next: string) => { setQuery(next); if (!next) choose(""); };
  const choose = (next: string) => {
    setGroup(next);
    window.history.replaceState({ ...(window.history.state ?? {}), searchGroup: next }, "");
  };

  return (
    <PageShell>
      <SiteNav />
      <div className="mx-auto w-full max-w-[760px]">
        <PageHeader showSearch={false} backTo="/" backLabel="Գրադարան" title="Որոնում" />
        <div className="mt-2 flex"><SearchField query={query} onQuery={change} onSubmit={() => setSubmitted((now) => now + 1)} inputRef={input} /></div>
        <SearchBody query={query} onQuery={change} group={group} onGroup={choose} submitted={submitted} onLeave={() => writeUrlQuery(query)} server={loaderData.server} />
      </div>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}

// Ինչ է անում այս ֆայլը. /search էջը (ուղիղ հղում, խմբում կիսված որոնում)՝ նույն տեսքով, ինչ որոնման պատուհանը։
