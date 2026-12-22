import { env } from "cloudflare:workers";
import mapCss from "maplibre-gl/dist/maplibre-gl.css?url";
import { Plus, Search, Send, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";

import type { Route } from "./+types/places";
import { PageHeader, PageShell } from "../components/page-layout";
import { PlacesMap, type MapPlace, type PlacesShown } from "../components/places-map";
import { MAP_ATTRIBUTION } from "../utils/map-style";
import { SiteNav } from "../components/site-nav";
import { listPublicPlaceSummaries } from "../data/places.server";
import { nearbyPlaces, PLACE_KINDS, placeMatches } from "../utils/places";
import { useSignInGuard } from "../components/sign-in-sheet";
import { usePlaceVisits } from "../utils/place-visits";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";
import { FilterBar } from "../components/places/filter-bar";
import { NearbyList, NearControls } from "../components/places/nearby";
import { byProvince, OTHER, ProvinceList, ProvincePlaces } from "../components/places/province-list";
import { useNear } from "../components/places/use-near";

export const links: Route.LinksFunction = () => [{ rel: "stylesheet", href: mapCss }];

export function meta({ loaderData }: Route.MetaArgs) {
  return seoMeta({
    origin: loaderData?.origin,
    title: "Սրբավայրեր — Հայաստանի վանքեր և եկեղեցիներ | Apostolic.am",
    description: "Հայաստանի վանքերը, եկեղեցիները, մատուռներն ու սրբավայրերը քարտեզի վրա՝ նկարներով, պատմությամբ և ճանապարհով։",
    path: "/places",
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: "Սրբավայրեր", path: "/places" }])],
  });
}

/** The popup's few lines: the story cut at a word. */
function summary(text: string) {
  const flat = text.replace(/\s+/gu, " ").trim();
  return flat.length <= 160 ? flat : `${flat.slice(0, 160).replace(/\s+\S*$/u, "")}…`;
}

export async function loader({ request }: Route.LoaderArgs) {
  const places = await listPublicPlaceSummaries(env.DB);
  return {
    origin: new URL(request.url).origin,
    places: places.map((place): MapPlace => ({
      id: place.id, name: place.name, kind: place.kind, latitude: place.latitude, longitude: place.longitude, region: place.region,
      summary: summary(place.description),
      icon: place.icon, cover: place.cover, verified: place.verified,
    })),
  };
}
/** The map of sacred places, and the same places as a list under it. */
export default function Places({ loaderData }: Route.ComponentProps) {
  const { places } = loaderData;
  const { visited, toggle, signedIn } = usePlaceVisits();
  // Չգրանցվածին՝ միայն քարտեզ և ճանապարհ. մնացածի համար՝ մուտքի պատուհան։
  const [signInSheet, guard] = useSignInGuard(signedIn);
  const navigate = useNavigate();
  const [show, setShow] = useState<PlacesShown>("all");
  const [provinces, setProvinces] = useState<Set<string>>(() => new Set());
  const [kinds, setKinds] = useState<Set<string>>(() => new Set());
  const provinceOf = (place: MapPlace) => place.region.split(", ")[0] || OTHER;
  const allProvinces = useMemo(() => byProvince(places).map(([name]) => name), [places]);
  const allKinds = useMemo(() => Object.keys(PLACE_KINDS).filter((kind) => places.some((place) => place.kind === kind)) as Array<keyof typeof PLACE_KINDS>, [places]);
  const nearState = useNear();
  const { nearView } = nearState;
  // The header's search filters the map and the list right here, in Armenian or Latin letters.
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const openSearch = () => { setSearchOpen(true); window.requestAnimationFrame(() => searchInput.current?.focus()); };
  const closeSearch = () => { setSearchOpen(false); setQuery(""); };
  const searching = query.trim().length > 0;
  // Arriving from the search page («Սրբավայրեր», or «Բոլորը քարտեզում»): the search is already typed.
  useEffect(() => {
    const typed = new URLSearchParams(window.location.search).get("q")?.trim();
    if (typed) { setQuery(typed.slice(0, 120)); setSearchOpen(true); }
  }, []);
  const byFilters = places.filter((place) => placeMatches(place, query) && (!provinces.size || provinces.has(provinceOf(place))) && (!kinds.size || kinds.has(place.kind)));
  const nearby = nearView ? nearbyPlaces(byFilters, nearView, nearView.radiusKm) : [];
  const filtered = nearView ? nearby.map(({ place }) => place) : byFilters;
  const shown = filtered.filter((place) => show === "all" || visited.has(place.id) === (show === "visited"));
  // A new Set only when what is shown changes, so the map redraws its markers only then.
  const shownKey = shown.length === places.length ? "" : shown.map((place) => place.id).join(",");
  const only = useMemo(() => (shownKey ? new Set(shownKey.split(",")) : shown.length ? undefined : new Set<string>()), [shownKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // One province open at a time; opening another closes it.
  const [open, setOpen] = useState<string | null>(null);
  return (
    <PageShell>
      <SiteNav />
      {/* Որոնումը բացվում է անկյունի կոճակից և սահուն փակվում։ */}
      <PageHeader backTo="/" backLabel="Գրադարան" title="Սրբավայրեր" search={{
        open: searchOpen, onOpen: openSearch, label: "Փնտրել սրբավայրերը",
        field: (<>
          <Search aria-hidden="true" size={17} className="shrink-0 text-gold-bright" />
          <input ref={searchInput} className="min-w-0 flex-1 border-0 bg-transparent text-[0.9375rem] text-ink outline-none placeholder:text-faint" type="search" enterKeyHint="search"
            value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") closeSearch(); if (event.key === "Enter") event.currentTarget.blur(); }}
            placeholder="Եկեղեցի, վանք կամ գյուղ" aria-label="Փնտրել սրբավայրերը (կարելի է լատինատառ)" />
          <button type="button" onClick={closeSearch} aria-label="Փակել որոնումը" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink"><X aria-hidden="true" size={17} /></button>
        </>),
      }} />
      <p className="mx-auto mt-2 mb-4 max-w-[620px] text-center text-[0.875rem] leading-relaxed text-muted">
        Հայաստանի վանքերն ու եկեղեցիները քարտեզի վրա։ Հպեք եկեղեցուն՝ տեղեկության և ճանապարհի համար։
      </p>
      {places.length ? (
        <FilterBar signedIn={signedIn} visited={visited} show={show} setShow={setShow} filtered={filtered} shownCount={shown.length} total={places.length}
          allProvinces={allProvinces} provinces={provinces} setProvinces={setProvinces} allKinds={allKinds} kinds={kinds} setKinds={setKinds} />
      ) : null}
      {places.length ? <NearControls {...nearState} guard={guard} /> : null}
      {signInSheet}
      <PlacesMap places={places} visited={visited} onToggleVisit={toggle} only={only} fitKey={[...provinces].sort().join("|") + (searching ? `?${shownKey}` : "")} near={nearView} />
      {/* Adding a place: on the site (any signed-in reader, Google too) or through the bot. */}
      <div className="mx-auto mt-4 flex flex-wrap justify-center gap-2">
        <Link className="flex items-center gap-2 rounded-button border-0 bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-4 py-2.5 text-[0.8438rem] font-bold text-[#2a1708] no-underline shadow-[0_6px_16px_rgb(150_100_30/22%)]" to="/places/new"
          onClick={(event) => { if (!signedIn) { event.preventDefault(); guard("ավելացնեք նոր սրբավայր", () => navigate("/places/new")); } }}>
          <Plus aria-hidden="true" size={16} strokeWidth={2.4} /> Ավելացնել սրբավայր
        </Link>
        <a className="flex items-center gap-2 rounded-button border border-[rgb(217_181_111/35%)] bg-[rgb(217_181_111/10%)] px-4 py-2.5 text-[0.8438rem] font-semibold text-gold-bright no-underline" href="https://t.me/armenian_apostolic_church_bot?start=place" target="_blank" rel="noreferrer"
          onClick={(event) => { if (!signedIn) { event.preventDefault(); guard("ավելացնեք նոր սրբավայր", () => undefined); } }}>
          <Send aria-hidden="true" size={16} /> Բոտի միջոցով
        </a>
      </div>
      {nearView ? (
        <NearbyList nearView={nearView} nearby={nearby} shown={shown} setRadius={nearState.setRadius} />
      ) : searching ? (
        // What was typed, as one list; the map shows the same places.
        <section className="mt-5 grid gap-2" aria-labelledby="found-title">
          <h2 className="m-0 px-1 text-[0.8125rem] font-semibold text-muted" id="found-title">Գտնվեց՝ {shown.length}</h2>
          {shown.length ? <ProvincePlaces items={shown} /> : <p className="m-0 rounded-button bg-subtle px-4 py-5 text-center text-[0.8125rem] text-muted">«{query.trim()}» անունով սրբավայր դեռ չկա քարտեզում։</p>}
        </section>
      ) : places.length ? (
        <ProvinceList places={filtered} open={open} setOpen={setOpen} />
      ) : <p className="mt-5 text-center text-[0.8125rem] text-faint">Քարտեզը դեռ լրացվում է։</p>}
      {/* OpenStreetMap's licence asks for its credit: one quiet line at the end of the page. */}
      <p className="mt-6 mb-0 text-center text-[0.625rem] text-faint opacity-60">Քարտեզ՝ {MAP_ATTRIBUTION}</p>
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. /places էջը՝ loader (սրբավայրերը D1-ից), meta, էջի վիճակը (ֆիլտրեր, որոնում,
// «Իմ մոտակայքում») և էջի կմախքը։ Մասերը՝ app/components/places/-ում։ Երթուղին գրանցված է app/routes.ts-ում։
