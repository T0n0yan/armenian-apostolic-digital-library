import { env } from "cloudflare:workers";
import mapCss from "maplibre-gl/dist/maplibre-gl.css?url";
import { Check, LoaderCircle, LocateFixed, MapPin, Plus, Search, Send, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";

import type { Route } from "./+types/places";
import { PageHeader, PageShell } from "../components/page-layout";
import { PlacesMap, type MapPlace, type NearView, type PlacesShown } from "../components/places-map";
import { MAP_ATTRIBUTION } from "../utils/map-style";
import { SiteNav } from "../components/site-nav";
import { listPublicPlaceSummaries } from "../data/places.server";
import { formatDistance, NEARBY_RADII, nearbyPlaces, PLACE_KINDS, placeMatches, placeThumbUrl } from "../utils/places";
import { useSignInGuard } from "../components/sign-in-sheet";
import { findMyPosition, locationPermission, type LocationFailure } from "../utils/my-location";
import { LocationHelp } from "../components/location-help";
import { usePlaceVisits } from "../utils/place-visits";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";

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

const YEREVAN = "Երևան";

// Մարզի կարճ անունը կոճակի համար (մեկ տող, բոլորը նույն բարձրությամբ). ամբողջականը՝ title-ում։
const SHORT_PROVINCE: Record<string, string> = {
  "Արագածոտնի մարզ": "Արագածոտն", "Արարատի մարզ": "Արարատ", "Արմավիրի մարզ": "Արմավիր",
  "Գեղարքունիքի մարզ": "Գեղարքունիք", "Լոռու մարզ": "Լոռի", "Կոտայքի մարզ": "Կոտայք",
  "Շիրակի մարզ": "Շիրակ", "Սյունիքի մարզ": "Սյունիք", "Վայոց ձորի մարզ": "Վայոց ձոր", "Տավուշի մարզ": "Տավուշ",
};
const shortProvince = (name: string) => SHORT_PROVINCE[name] ?? name;
const OTHER = "Այլ";

/** Places by province (the region's first part): Yerevan first, the provinces alphabetically, the rest last. */
function byProvince(places: MapPlace[]) {
  const groups = new Map<string, MapPlace[]>();
  for (const place of places) {
    const province = place.region.split(", ")[0] || OTHER;
    groups.set(province, [...(groups.get(province) ?? []), place]);
  }
  const rank = (name: string) => (name === YEREVAN ? 0 : name === OTHER ? 2 : 1);
  return [...groups.entries()].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, "hy"));
}

/** One province's places, shown across the whole width under its row. */
function ProvincePlaces({ items }: { items: MapPlace[] }) {
  return (
    <ul className="paper-card col-span-2 m-0 grid list-none gap-1.5 p-2 min-[560px]:grid-cols-2">
      {items.map((place) => (
        <li key={place.id}>
          <Link className="flex items-center gap-3 rounded-control p-2 text-inherit no-underline hover:bg-subtle" to={`/places/${place.id}`}>
            <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-control bg-[#efe3c8]">
              {place.icon ? <img className="size-10 object-contain" src={placeThumbUrl(place.icon)} alt="" loading="lazy" decoding="async" /> : place.cover ? <img className="size-full object-cover" src={placeThumbUrl(place.cover)} alt="" loading="lazy" decoding="async" /> : <MapPin aria-hidden="true" size={18} className="text-[#a06d22]" />}
            </span>
            <span className="grid min-w-0 gap-0.5">
              <strong className="truncate font-noto text-[14px] text-ink">{place.name}</strong>
              <span className="truncate text-[12px] text-muted">{PLACE_KINDS[place.kind]}{place.region.includes(", ") ? ` · ${place.region.split(", ").slice(1).join(", ")}` : ""}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One place in the «Իմ մոտակայքում» list: its picture, name and how far it is. */
function NearbyRow({ place, km }: { place: MapPlace; km: number }) {
  return (
    <li>
      <Link className="paper-card flex items-center gap-3 px-3 py-2.5 text-inherit no-underline" to={`/places/${place.id}`}>
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-control bg-[#efe3c8]">
          {place.icon ? <img className="size-10 object-contain" src={placeThumbUrl(place.icon)} alt="" loading="lazy" decoding="async" /> : place.cover ? <img className="size-full object-cover" src={placeThumbUrl(place.cover)} alt="" loading="lazy" decoding="async" /> : <MapPin aria-hidden="true" size={18} className="text-[#a06d22]" />}
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <strong className="truncate font-noto text-[14px] text-ink">{place.name}</strong>
          <span className="truncate text-[12px] text-muted">{PLACE_KINDS[place.kind]}{place.region ? ` · ${place.region}` : ""}</span>
        </span>
        <span className="shrink-0 rounded-full border border-[rgb(217_181_111/35%)] bg-[rgb(217_181_111/10%)] px-2.5 py-1 text-[12px] font-semibold text-gold-bright tabular-nums">{formatDistance(km)}</span>
      </Link>
    </li>
  );
}

/** «Իմ մոտակայքում» survives a visit to a place's page and back, for half an hour. */
const NEAR_KEY = "library-places-near";
const NEAR_FOR_MS = 30 * 60_000;
// locating.retry՝ նախորդ սխալը (օգնության տուփը մնում է տեսանելի, կոճակը պտտվում է)։
type NearState = { status: "off" } | { status: "locating"; retry?: LocationFailure } | { status: "failed"; failure: LocationFailure; repeated: boolean } | { status: "on"; view: NearView };
/** Կրկնակի փորձի նվազագույն տևողությունը. առանց դրա մերժումը գալիս է միլիվայրկյաններում, ու թվում է՝ կոճակը չաշխատեց։ */
const RETRY_MIN_MS = 700;

function savedNear(): NearView | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(NEAR_KEY) ?? "null") as (NearView & { at: number }) | null;
    return saved && Date.now() - saved.at < NEAR_FOR_MS ? { latitude: saved.latitude, longitude: saved.longitude, radiusKm: saved.radiusKm } : null;
  } catch { return null; }
}
function saveNear(view: NearView | null) {
  try { if (view) sessionStorage.setItem(NEAR_KEY, JSON.stringify({ ...view, at: Date.now() })); else sessionStorage.removeItem(NEAR_KEY); } catch { /* private mode */ }
}


/** Ինչպես միացնել տեղորոշումը՝ ըստ սարքի. բրաուզերը նորից չի հարցնում, եթե մեկ անգամ արգելվել է։ */

/** The map of sacred places, and the same places as a list under it. */
export default function Places({ loaderData }: Route.ComponentProps) {
  const { places } = loaderData;
  const { visited, toggle, signedIn } = usePlaceVisits();
  // Չգրանցվածին՝ միայն քարտեզ և ճանապարհ. մնացածի համար՝ մուտքի պատուհան։
  const [signInSheet, guard] = useSignInGuard(signedIn);
  const navigate = useNavigate();
  const [show, setShow] = useState<PlacesShown>("all");
  // Filters: provinces and kinds ticked (none ticked: all of them).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterBox = useRef<HTMLDivElement>(null);
  // A tap anywhere outside the bar and its panel closes the filters.
  useEffect(() => {
    if (!filtersOpen) return;
    const outside = (event: PointerEvent) => { if (filterBox.current && !filterBox.current.contains(event.target as Node)) setFiltersOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [filtersOpen]);
  const [provinces, setProvinces] = useState<Set<string>>(() => new Set());
  const [kinds, setKinds] = useState<Set<string>>(() => new Set());
  const provinceOf = (place: MapPlace) => place.region.split(", ")[0] || OTHER;
  const allProvinces = useMemo(() => byProvince(places).map(([name]) => name), [places]);
  const allKinds = useMemo(() => Object.keys(PLACE_KINDS).filter((kind) => places.some((place) => place.kind === kind)) as Array<keyof typeof PLACE_KINDS>, [places]);
  // «Իմ մոտակայքում»: asked only on the button; the position never leaves the phone.
  const [near, setNear] = useState<NearState>({ status: "off" });
  useEffect(() => { const view = savedNear(); if (view) setNear({ status: "on", view }); }, []);
  const nearView = near.status === "on" ? near.view : null;
  const lastFailure = useRef<LocationFailure | null>(null);
  const locate = async (radiusKm = 30) => {
    const previous = lastFailure.current;
    lastFailure.current = null; // նախորդ սխալը մաքրվում է ամեն փորձից առաջ
    setNear({ status: "locating", retry: previous ?? undefined });
    const started = Date.now();
    // Թույլտվության վիճակը՝ կանչից առաջ։ «denied»-ի դեպքում էլ ենք կանչում (iPhone-ում այս ստուգումը
    // երբեմն սխալ «արգելված» է ասում, ու հարցումն ընդհանրապես չէր բացվի). մերժումը ոչ մի տեղ չի պահվում։
    const permission = await locationPermission();
    try {
      const position = await findMyPosition();
      const view = { ...position, radiusKm };
      saveNear(view);
      setNear({ status: "on", view });
    } catch (reason) {
      let failure = (typeof reason === "string" ? reason : "unavailable") as LocationFailure;
      // Բրաուզերը կայքին թույլ է տվել, բայց դիրքը մերժվեց՝ արգելված է հեռախոսի մակարդակում (GPS/համակարգ)։
      if (failure === "denied" && permission === "granted") failure = "unavailable";
      if (previous) await new Promise((done) => window.setTimeout(done, Math.max(0, RETRY_MIN_MS - (Date.now() - started))));
      lastFailure.current = failure;
      setNear({ status: "failed", failure, repeated: previous === failure });
    }
  };
  const setRadius = (radiusKm: number) => { if (!nearView) return; const view = { ...nearView, radiusKm }; saveNear(view); setNear({ status: "on", view }); };
  const stopNear = () => { saveNear(null); lastFailure.current = null; setNear({ status: "off" }); };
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
  const toggleIn = (set: Set<string>, value: string, update: (next: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value); else next.add(value);
    update(next);
  };
  const chip = (active: boolean, label: string, onClick: () => void) => (
    <button key={label} type="button" aria-pressed={active} onClick={onClick}
      className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-semibold transition-colors ${active ? "border-[rgb(217_181_111/70%)] bg-[rgb(217_181_111/18%)] text-gold-bright" : "border-edge bg-subtle text-muted"}`}>
      <span className={`grid size-4 place-items-center rounded-chip border ${active ? "border-gold-bright bg-gold-bright text-[#2a1708]" : "border-current"}`}>{active ? <Check aria-hidden="true" size={11} strokeWidth={3} /> : null}</span>
      {label}
    </button>
  );
  const filterCount = provinces.size + kinds.size;
  // One province open at a time; opening another closes it.
  const [open, setOpen] = useState<string | null>(null);
  // Rows of the province list: Yerevan and the rest («Այլ») alone, the provinces two by two.
  const rows: Array<Array<[string, MapPlace[]]>> = [];
  for (const group of byProvince(filtered)) {
    const last = rows.at(-1);
    const alone = group[0] === YEREVAN || group[0] === OTHER;
    if (!alone && last && last.length === 1 && last[0][0] !== YEREVAN && last[0][0] !== OTHER) last.push(group);
    else rows.push([group]);
  }
  const been = filtered.filter((place) => visited.has(place.id)).length;
  // One segment of the bar above the map: its count and what it shows.
  const segment = (value: PlacesShown, count: number, label: string, color: string) => (
    <button type="button" aria-pressed={show === value} onClick={() => setShow(value)}
      className={`grid min-w-0 flex-1 cursor-pointer place-items-center gap-0 rounded-button border-0 px-1 py-1.5 transition-colors ${show === value ? "bg-[rgb(217_181_111/18%)] shadow-[inset_0_0_0_1px_rgb(217_181_111/55%)]" : "bg-transparent"}`}>
      <strong className={`font-noto text-[17px] leading-tight ${color}`}>{count}</strong>
      <span className="truncate text-[11px] leading-tight text-muted">{label}</span>
    </button>
  );
  return (
    <PageShell>
      <SiteNav />
      {/* Որոնումը բացվում է անկյունի կոճակից և սահուն փակվում։ */}
      <PageHeader backTo="/" backLabel="Գրադարան" title="Սրբավայրեր" search={{
        open: searchOpen, onOpen: openSearch, label: "Փնտրել սրբավայրերը",
        field: (<>
          <Search aria-hidden="true" size={17} className="shrink-0 text-gold-bright" />
          <input ref={searchInput} className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-faint" type="search" enterKeyHint="search"
            value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") closeSearch(); if (event.key === "Enter") event.currentTarget.blur(); }}
            placeholder="Եկեղեցի, վանք կամ գյուղ" aria-label="Փնտրել սրբավայրերը (կարելի է լատինատառ)" />
          <button type="button" onClick={closeSearch} aria-label="Փակել որոնումը" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink"><X aria-hidden="true" size={17} /></button>
        </>),
      }} />
      <p className="mx-auto mt-2 mb-4 max-w-[620px] text-center text-[14px] leading-relaxed text-muted">
        Հայաստանի վանքերն ու եկեղեցիները քարտեզի վրա։ Հպեք եկեղեցուն՝ տեղեկության և ճանապարհի համար։
      </p>
      {places.length ? (
        // One bar above the map: all / visited / not yet (each shows just those), and the filters.
        <div ref={filterBox} className="relative z-30 mx-auto mb-3 grid w-full max-w-[560px] gap-2">
          <div className="flex items-stretch gap-2">
            <div className="paper-card flex flex-1 gap-1 p-1.5" role="group" aria-label="Ցույց տալ քարտեզում">
              {/* Մուտք չգործածը տեսնում է միայն ընդհանուր թիվը. մեկ «ընտրված» կոճակը իմաստ չունի։ */}
              {signedIn ? segment("all", filtered.length, "բոլորը", "text-gold-bright") : (
                <div className="grid min-w-0 flex-1 place-items-center gap-0 px-1 py-1.5">
                  <strong className="font-noto text-[17px] leading-tight text-gold-bright">{filtered.length}</strong>
                  <span className="truncate text-[11px] leading-tight text-muted">սրբավայր քարտեզում</span>
                </div>
              )}
              {/* «Եղել եմ» is a signed-in reader's own: guests see only the total. */}
              {signedIn ? segment("visited", been, "եղել եմ", "text-[#3f8f5a]") : null}
              {signedIn ? segment("unvisited", filtered.length - been, "դեռ չեմ եղել", "text-[#b8483e]") : null}
            </div>
            <button type="button" aria-expanded={filtersOpen} aria-label="Ֆիլտր" onClick={() => setFiltersOpen(!filtersOpen)}
              className={`paper-card relative grid w-14 shrink-0 cursor-pointer place-items-center text-gold-bright ${filtersOpen ? "shadow-[inset_0_0_0_1px_rgb(217_181_111/55%)]" : ""}`}>
              <SlidersHorizontal aria-hidden="true" size={19} />
              {filterCount ? <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-gold-bright text-[11px] font-bold text-[#2a1708]">{filterCount}</span> : null}
            </button>
          </div>
          {/* Opens over the map (the page doesn't move), fading and sliding in and out. */}
          <div className="places-filters absolute rounded-card top-full right-0 left-0 mt-2 grid gap-3 p-3.5" data-open={filtersOpen} aria-hidden={!filtersOpen} inert={!filtersOpen}>
              <div className="grid gap-2">
                <span className="text-[12px] font-semibold text-faint">Մարզ</span>
                <div className="flex flex-wrap gap-1.5">{allProvinces.map((name) => chip(provinces.has(name), name, () => toggleIn(provinces, name, setProvinces)))}</div>
              </div>
              {allKinds.length > 1 ? (
                <div className="grid gap-2">
                  <span className="text-[12px] font-semibold text-faint">Տեսակ</span>
                  <div className="flex flex-wrap gap-1.5">{allKinds.map((kind) => chip(kinds.has(kind), PLACE_KINDS[kind], () => toggleIn(kinds, kind, setKinds)))}</div>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2 text-[12.5px] text-muted">
                <span>Ցույց է տրված՝ {shown.length} / {places.length}</span>
                {filterCount ? <button type="button" className="cursor-pointer border-0 bg-transparent text-[12.5px] font-semibold text-gold-bright underline" onClick={() => { setProvinces(new Set()); setKinds(new Set()); }}>Մաքրել</button> : <span />}
                <button type="button" className="inline-flex min-h-8 cursor-pointer items-center rounded-full border-0 bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-3.5 text-[12.5px] font-bold text-[#2a1708]" onClick={() => setFiltersOpen(false)}>Պատրաստ է</button>
              </div>
            </div>
        </div>
      ) : null}
      {places.length ? (
        <div className="mx-auto mb-3 grid w-full max-w-[560px] gap-2">
          {near.status === "on" ? (
            <div className="paper-card flex items-center gap-1.5 p-1.5" role="group" aria-label="Իմ մոտակայքում">
              <span className="grid size-9 shrink-0 place-items-center text-[#2f7fd8]"><LocateFixed aria-hidden="true" size={18} /></span>
              {NEARBY_RADII.map((radius) => (
                <button key={radius} type="button" aria-pressed={near.view.radiusKm === radius} onClick={() => setRadius(radius)}
                  className={`min-h-9 flex-1 cursor-pointer rounded-button border-0 px-2 text-[13px] font-semibold transition-colors ${near.view.radiusKm === radius ? "bg-[rgb(217_181_111/18%)] text-gold-bright shadow-[inset_0_0_0_1px_rgb(217_181_111/55%)]" : "bg-transparent text-muted"}`}>
                  {radius} կմ
                </button>
              ))}
              <button type="button" onClick={stopNear} aria-label="Անջատել «Իմ մոտակայքում»-ը" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink"><X aria-hidden="true" size={17} /></button>
            </div>
          ) : (
            <button type="button" disabled={near.status === "locating"} onClick={() => guard("գտնեք Ձեզ մոտ գտնվող սրբավայրերը", () => void locate())}
              className="paper-card flex min-h-12 cursor-pointer items-center justify-center gap-2 px-4 text-[14px] font-semibold text-gold-bright disabled:cursor-wait">
              {near.status === "locating" ? <LoaderCircle className="animate-search-spin" aria-hidden="true" size={18} /> : <LocateFixed aria-hidden="true" size={18} />}
              {near.status === "locating" ? "Որոշում եմ ձեր տեղը…" : "Իմ մոտակայքում"}
            </button>
          )}
          {near.status === "failed" || (near.status === "locating" && near.retry) ? (
            <LocationHelp
              failure={near.status === "failed" ? near.failure : near.retry!}
              lead={(near.status === "failed" ? near.failure : near.retry) === "denied" ? "Դրա համար «Իմ մոտակայքում»-ը չի աշխատում։" : undefined}
              retrying={near.status === "locating"}
              repeated={near.status === "failed" && near.repeated}
              onRetry={() => void locate()} onClose={stopNear}
            />
          ) : near.status === "on" ? (
            <p className="m-0 text-center text-[12px] text-faint">Ձեր տեղը մնում է միայն ձեր սարքում։</p>
          ) : null}
        </div>
      ) : null}
      {signInSheet}
      <PlacesMap places={places} visited={visited} onToggleVisit={toggle} only={only} fitKey={[...provinces].sort().join("|") + (searching ? `?${shownKey}` : "")} near={nearView} />
      {/* Adding a place: on the site (any signed-in reader, Google too) or through the bot. */}
      <div className="mx-auto mt-4 flex flex-wrap justify-center gap-2">
        <Link className="flex items-center gap-2 rounded-button border-0 bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-4 py-2.5 text-[13.5px] font-bold text-[#2a1708] no-underline shadow-[0_6px_16px_rgb(150_100_30/22%)]" to="/places/new"
          onClick={(event) => { if (!signedIn) { event.preventDefault(); guard("ավելացնեք նոր սրբավայր", () => navigate("/places/new")); } }}>
          <Plus aria-hidden="true" size={16} strokeWidth={2.4} /> Ավելացնել սրբավայր
        </Link>
        <a className="flex items-center gap-2 rounded-button border border-[rgb(217_181_111/35%)] bg-[rgb(217_181_111/10%)] px-4 py-2.5 text-[13.5px] font-semibold text-gold-bright no-underline" href="https://t.me/armenian_apostolic_church_bot?start=place" target="_blank" rel="noreferrer"
          onClick={(event) => { if (!signedIn) { event.preventDefault(); guard("ավելացնեք նոր սրբավայր", () => undefined); } }}>
          <Send aria-hidden="true" size={16} /> Բոտի միջոցով
        </a>
      </div>
      {nearView ? (
        // Nearest first, with the distance; the visited filter of the bar applies too.
        <section className="mt-5 grid gap-2" aria-labelledby="nearby-title">
          <h2 className="m-0 px-1 text-[13px] font-semibold text-muted" id="nearby-title">Ձեր շուրջ {nearView.radiusKm} կմ-ում՝ {shown.length} սրբավայր</h2>
          {shown.length ? (
            <ul className="m-0 grid list-none gap-2 p-0 min-[700px]:grid-cols-2">
              {nearby.filter(({ place }) => shown.includes(place)).map(({ place, km }) => <NearbyRow key={place.id} place={place} km={km} />)}
            </ul>
          ) : (
            <p className="m-0 rounded-button bg-subtle px-4 py-5 text-center text-[13px] text-muted">
              Այս շառավղում սրբավայր դեռ չկա։
              {nearView.radiusKm < NEARBY_RADII[NEARBY_RADII.length - 1] ? <> <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-gold-bright underline" onClick={() => setRadius(NEARBY_RADII[NEARBY_RADII.length - 1])}>Ցույց տալ {NEARBY_RADII[NEARBY_RADII.length - 1]} կմ-ում</button></> : null}
            </p>
          )}
        </section>
      ) : searching ? (
        // What was typed, as one list; the map shows the same places.
        <section className="mt-5 grid gap-2" aria-labelledby="found-title">
          <h2 className="m-0 px-1 text-[13px] font-semibold text-muted" id="found-title">Գտնվեց՝ {shown.length}</h2>
          {shown.length ? <ProvincePlaces items={shown} /> : <p className="m-0 rounded-button bg-subtle px-4 py-5 text-center text-[13px] text-muted">«{query.trim()}» անունով սրբավայր դեռ չկա քարտեզում։</p>}
        </section>
      ) : places.length ? (
        // Մարզերը՝ երկու-երկու։ Ամեն մարզ մեկ բացվող քարտ է (<details>). բացվածը և իր զույգը գրավում են ամբողջ
        // լայնությունը, սրբավայրերը՝ բացվածի տակ։ Փակի մեջ հղումները կան HTML-ում (որոնիչների և առանց
        // JavaScript-ի ընթերցողի համար), նկարներով ցանկը գծվում է միայն բացելիս։
        <div className="mt-5 grid grid-cols-2 items-start gap-2">
          {rows.flatMap((row) => row.map(([province, items]) => (
            <details key={province} open={open === province}
              onToggle={(event) => { const isOpen = event.currentTarget.open; setOpen((current) => (isOpen ? province : current === province ? null : current)); }}
              className={row.length === 1 || row.some(([name]) => name === open) ? "col-span-2" : ""}>
              <summary title={province} className={`paper-card flex h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 text-left text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden ${open === province ? "ring-2 ring-[rgb(217_181_111/60%)]" : ""}`}>
                <span className="min-w-0 truncate">{shortProvince(province)}</span>
                <span className="flex shrink-0 items-center gap-1 text-[12.5px] font-normal text-muted tabular-nums">{items.length} <span className={`inline-block transition-transform ${open === province ? "rotate-90" : ""}`}>›</span></span>
              </summary>
              <div className="mt-2 grid">
                {open === province ? <ProvincePlaces items={items} /> : (
                  <ul className="paper-card m-0 grid list-none gap-1 p-3 text-[14px] min-[560px]:grid-cols-2">
                    {items.map((place) => <li key={place.id}><a className="block rounded-control px-2 py-1.5 text-ink no-underline hover:bg-subtle" href={`/places/${place.id}`}>{place.name}</a></li>)}
                  </ul>
                )}
              </div>
            </details>
          )))}
        </div>
      ) : <p className="mt-5 text-center text-[13px] text-faint">Քարտեզը դեռ լրացվում է։</p>}
      {/* OpenStreetMap's licence asks for its credit: one quiet line at the end of the page. */}
      <p className="mt-6 mb-0 text-center text-[10px] text-faint opacity-60">Քարտեզ՝ {MAP_ATTRIBUTION}</p>
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. /places էջը՝ սրբավայրերի քարտեզ, ֆիլտրեր, «Իմ մոտակայքում», որոնում և մարզերի ցանկ։
// Երթուղին գրանցված է app/routes.ts-ում։ (Ֆայլը 200 տողից երկար է. բաժանելը refactor.md-ի հերթում է։)
