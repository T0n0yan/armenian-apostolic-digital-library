import { searchValidation } from "../utils/search-validation";
import { firstEmoji, matchAround, type Highlight } from "../utils/highlights";
import { resolveContentCategoryId } from "../../shared/telegram-bridge-contract";
import { listCloudLibraryCategories } from "../data/cloud-library.server";
import { materialPath, sectionPath } from "../utils/material-path";
import { env } from "cloudflare:workers";
import {
  ArrowRight,
  ChevronDown,
  Filter,
  LoaderCircle,
  MapPin,
  RotateCcw,
  Search as SearchIcon,
  X,
} from "lucide-react";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Form, Link, redirect, useNavigate, useNavigation } from "react-router";

import type { Route } from "./+types/search";
import { getOptionalTelegramUser, getTelegramUserCacheScope } from "../auth/telegram-user.server";
import { MaterialResultCard } from "../components/material-result-card";
import { cardVariantFor } from "../utils/card-variant";
import { InfiniteLoadControls } from "../components/infinite-load-controls";
import { MaterialListSkeleton } from "../components/material-skeleton";
import { EmptyState, PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import {
  countBadge,
  fieldControl,
  sectionHeader,
  sectionTitle,
} from "../components/ui-styles";
import { listActiveCategories } from "../data/categories.server";
import {
  listSavedMaterialIds,
  listSavedMaterials,
  searchSavedMaterialNotes,
} from "../data/saved-materials.server";
import {
  type SearchFilters,
  type SearchMaterial,
} from "../data/search-materials";
import {
  searchMaterials,
} from "../data/search-materials.server";
import { recordSearchAggregate, searchAnalyticsSecret } from "../data/search-analytics.server";
import { resolveSearchQuery } from "../data/search-query.server";
import { useSavedMaterials } from "../hooks/use-saved-materials";
import { useSearchSubmit, useSyncedQueryInput } from "../hooks/use-search-submit";
import { SearchSuggestions } from "../components/search-suggestions";
import { loadNavigationData, writeNavigationCache } from "../utils/navigation-cache";
import { psalmNumber } from "../utils/psalm-number";
import { RouteErrorPage } from "../components/error-page";
import { loadSearchIndex, rootSearchState, searchTitles, translateQuery } from "../utils/local-search";
import { normalizeTelegramSearchText } from "../../shared/telegram-search";
import { useChurchSearch } from "../components/church/search-hooks";
import { Marked, rememberHit } from "../components/church/search-marks";
import { recordMiss } from "../data/questions.server";
import { buildSearchVocabulary, correctSearchQuery, type SearchCorrection, type SearchVocabulary } from "../../shared/search-correction";
import { searchVocabulary } from "../data/search-correction.server";
import { PLACE_KINDS, placeThumbUrl, type PlaceKind } from "../utils/places";
import { useRememberFind } from "../utils/find-flash";
import { onSummaryClick } from "../utils/smooth-details";

const PLACES_SECTION = "places";
const CHURCH_SECTION = "church";

function readDate(value: string | null) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

const searchRank = {
  "message-id": 9,
  "exact-primary": 8,
  "personal-note": 7,
  "exact-token": 6,
  prefix: 5,
  content: 4,
  transliteration: 3,
  fuzzy: 2,
} as const;

function stableSearchOrder(left: SearchMaterial, right: SearchMaterial) {
  const scoreDifference = (searchRank[right.scoreCategory ?? "content"] ?? 0) - (searchRank[left.scoreCategory ?? "content"] ?? 0);
  // Psalms that match equally well keep their own order (1, 2, 3…).
  const psalms = left.categoryName === right.categoryName && cardVariantFor(left) === "psalm" ? [psalmNumber(left), psalmNumber(right)] : [null, null];
  const psalmDifference = psalms[0] !== null && psalms[1] !== null ? psalms[0] - psalms[1] : 0;
  // Otherwise keep the server's order (titles before bodies at the same rank); sort is stable.
  return scoreDifference || psalmDifference;
}

function noteReasons(material: Awaited<ReturnType<typeof searchSavedMaterialNotes>>[number]): SearchMaterial["matchReasons"] {
  const details = material.noteSearchMatch?.reasons.filter((reason) => reason === "transliteration" || reason === "fuzzy") ?? [];
  return ["personal-note", ...details];
}

export function getPageHref(filters: SearchFilters) {
  const parameters = new URLSearchParams();
  if (filters.query) parameters.set("q", filters.query);
  if (filters.categoryId) parameters.set("category", filters.categoryId);
  if (filters.scope === "saved") parameters.set("scope", "saved");
  if (filters.dateFrom) parameters.set("from", filters.dateFrom);
  if (filters.dateTo) parameters.set("to", filters.dateTo);
  return `/search?${parameters.toString()}`;
}

export function getClearQueryHref(filters: SearchFilters) {
  return getPageHref({ ...filters, query: "" });
}

function getSearchPageRequestHref(filters: SearchFilters, cursor: string) {
  const href = new URL("/api/search-page", "https://search.local");
  if (filters.query) href.searchParams.set("q", filters.query);
  if (filters.categoryId) href.searchParams.set("category", filters.categoryId);
  if (filters.dateFrom) href.searchParams.set("from", filters.dateFrom);
  if (filters.dateTo) href.searchParams.set("to", filters.dateTo);
  href.searchParams.set("cursor", cursor);
  return `${href.pathname}?${href.searchParams}`;
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Որոնում — Apostolic.am" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

/** «Սրբավայրեր» in the section list: the places page searches its own map. */
function placesSectionRedirect(href: string) {
  const url = new URL(href);
  const section = url.searchParams.get("category");
  if (section !== PLACES_SECTION && section !== CHURCH_SECTION) return;
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  // «Կարգեր և վարքեր»-ը ունի իր որոնումը (ուղեցույցներ, վարք, ՀՏՀ)
  const page = section === CHURCH_SECTION ? "/church" : "/places";
  throw redirect(query ? `${page}?q=${encodeURIComponent(query)}` : page);
}

const EXACT_MATCHES = new Set(["exact-token", "exact-primary", "message-id"]);

/**
 * «Գուցե նկատի ունեիք…». լատինատառ կամ սխալ գրված որոնման համար՝ ուղղված բառը։
 * Լատինատառը կամ ոչինչ չգտած որոնումը ինքնաբերաբար բացվում է ուղղվածով (?asked=-ում՝ ինչ գրել էր
 * մարդը), մնացած դեպքերում ուղղումը միայն առաջարկվում է։ ?exact=1՝ որոնել ճիշտ գրածը։
 */
function searchCorrection(url: URL, materials: SearchMaterial[], vocabulary: SearchVocabulary | null): { redirectTo: string | null; correction: SearchCorrection | null } {
  const query = (url.searchParams.get("q") ?? "").trim();
  if (!vocabulary || !query || url.searchParams.has("exact") || url.searchParams.has("asked") || url.searchParams.has("cursor") || url.searchParams.get("scope") === "saved") return { redirectTo: null, correction: null };
  const goTo = (corrected: string) => {
    const next = new URL(url);
    next.searchParams.set("q", corrected);
    next.searchParams.set("asked", query);
    return `${next.pathname}${next.search}`;
  };
  // Այլ լեզվով բառը («psalm», «молитва»)՝ միշտ հայերենով։ Ռուսատառը դառնում է լատինատառ։
  const translated = translateQuery(query);
  if (translated !== query && /\p{Script=Armenian}/u.test(translated)) return { redirectTo: goTo(translated), correction: null };
  if (materials.some((item) => EXACT_MATCHES.has(item.scoreCategory ?? ""))) return { redirectTo: null, correction: null };
  const correction = correctSearchQuery(translated, vocabulary);
  if (correction.corrected && (correction.latin || materials.length === 0)) return { redirectTo: goTo(correction.corrected), correction };
  // Ոչինչ չգտնվեց՝ բացում ենք ամենամոտ բառով («saxmhu» → «սաղմոս»), ոչ թե դատարկ էջ։
  if (materials.length === 0 && correction.similar[0]) return { redirectTo: goTo(correction.similar[0]), correction };
  return { redirectTo: null, correction };
}

export async function loader({ request }: Route.LoaderArgs) {
  placesSectionRedirect(request.url);
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  if (url.searchParams.has("q") && searchValidation(query, true)) throw new Response(searchValidation(query, true) ?? "", { status: 400 });
  const categoryId = (url.searchParams.get("category") ?? "").slice(0, 80);
  const scope = url.searchParams.get("scope") === "saved" ? "saved" : "library";
  const filters: SearchFilters = {
    query,
    categoryId,
    scope,
    dateFrom: readDate(url.searchParams.get("from")),
    dateTo: readDate(url.searchParams.get("to")),
  };
  // A psalm's number searched in the psalms section is shown on the psalms page, highlighted.
  if (categoryId && /^\d{1,3}$/u.test(query)) {
    const section = (await listCloudLibraryCategories(env.DB)).find((item) => item.id === categoryId);
    if (section && resolveContentCategoryId(section.id, section.name) === "category_psalms") throw redirect(`${sectionPath(section)}?find=${query}`);
  }
  const cursor = (url.searchParams.get("cursor") ?? "").slice(0, 2_000) || null;
  const hasSearchQuery = Boolean(query) && !searchValidation(query, true);
  const hasCriteria = Boolean(hasSearchQuery || categoryId || scope === "saved");
  const effectiveFilters = hasSearchQuery ? filters : { ...filters, query: "" };

  const [categories, user, resolvedQuery] = await Promise.all([
    listActiveCategories(env.DB, false, request.signal),
    getOptionalTelegramUser(request),
    resolveSearchQuery(env.DB, query),
  ]);
  if (query && searchValidation(query, resolveContentCategoryId(categoryId, categories.find((item) => item.id === categoryId)?.name) === "category_psalms")) throw new Response(searchValidation(query, true) ?? "", { status: 400 });
  const [libraryPage, allSavedMatches, personalNoteMatches, savedMaterialIds] = await Promise.all([
    hasCriteria && scope === "library"
      ? searchMaterials(env.DB, effectiveFilters, cursor, 20, resolvedQuery, request.signal)
      : Promise.resolve({
          materials: [],
          total: 0,
          highlightQuery: resolvedQuery.highlightQuery,
          nextCursor: null,
        }),
    user && scope === "saved"
      ? listSavedMaterials(env.DB, user.id, query, resolvedQuery, request.signal)
      : Promise.resolve([]),
    user && scope === "library" && hasSearchQuery && !categoryId
      ? searchSavedMaterialNotes(env.DB, user.id, resolvedQuery, request.signal)
      : Promise.resolve([]),
    user && hasCriteria
      ? listSavedMaterialIds(env.DB, user.id)
      : Promise.resolve([]),
  ]);
  const savedMatches = allSavedMatches.filter((material) => {
    const date = material.dateValue || material.publishedAt?.slice(0, 10) || "";
    return (!filters.dateFrom || date >= filters.dateFrom) &&
      (!filters.dateTo || date <= filters.dateTo);
  });
  const savedPageMaterials: SearchMaterial[] = savedMatches
    .slice(0, 20)
    .map((material) => ({
      id: material.id,
      title: material.title,
      telegramUrl: material.telegramUrl,
      categoryName: material.categoryName,
      categorySlug: material.categorySlug,
      numberValue: material.numberValue,
      dateValue: material.dateValue,
      publishedAt: material.publishedAt,
      mediaTypes: material.mediaTypes,
      excerpt: material.excerpt,
      contentType: material.contentType,
      preview: material.preview,
      personalNote: material.personalNote,
      searchHit: material.searchHit,
      matchReasons: noteReasons(material),
      scoreCategory: material.noteSearchMatch?.scoreCategory === "fuzzy" || material.noteSearchMatch?.scoreCategory === "transliteration"
        ? material.noteSearchMatch.scoreCategory
        : "personal-note",
    }));
  const noteMaterials: SearchMaterial[] = personalNoteMatches.map((material) => ({
    id: material.id,
    title: material.title,
    telegramUrl: material.telegramUrl,
    categoryName: material.categoryName,
    categorySlug: material.categorySlug,
    numberValue: material.numberValue,
    dateValue: material.dateValue,
    publishedAt: material.publishedAt,
    mediaTypes: material.mediaTypes,
    excerpt: material.excerpt,
    contentType: material.contentType,
    preview: material.preview,
    personalNote: material.personalNote,
    searchHit: material.searchHit,
    matchReasons: noteReasons(material),
    scoreCategory: material.noteSearchMatch?.scoreCategory === "fuzzy" || material.noteSearchMatch?.scoreCategory === "transliteration"
      ? material.noteSearchMatch.scoreCategory
      : "personal-note",
  }));
  const noteById = new Map(noteMaterials.map((material) => [material.id, material]));
  const telegramMaterials = libraryPage.materials.map((material) => {
    const noteMatch = noteById.get(material.id);
    if (!noteMatch) return material;
    noteById.delete(material.id);
    return {
      ...material,
      personalNote: noteMatch.personalNote,
      matchReasons: [...new Set([...(material.matchReasons ?? ["telegram"]), ...(noteMatch.matchReasons ?? ["personal-note"])])],
      scoreCategory: (searchRank[noteMatch.scoreCategory ?? "personal-note"] ?? 0) > (searchRank[material.scoreCategory ?? "content"] ?? 0)
        ? noteMatch.scoreCategory
        : material.scoreCategory,
      searchHit: (searchRank[noteMatch.scoreCategory ?? "personal-note"] ?? 0) > (searchRank[material.scoreCategory ?? "content"] ?? 0)
        ? noteMatch.searchHit
        : material.searchHit,
    };
  });
  const personalMaterials = [...noteById.values()].sort(stableSearchOrder);
  const vocabulary = hasSearchQuery && scope === "library" ? await searchVocabulary(env.DB).catch(() => null) : null;
  const { redirectTo, correction } = searchCorrection(url, telegramMaterials, vocabulary);
  if (redirectTo) throw redirect(redirectTo);
  const materials = (scope === "saved" ? savedPageMaterials : telegramMaterials).sort(stableSearchOrder);
  const total = scope === "saved"
    ? savedMatches.length
    : telegramMaterials.length + personalMaterials.length;

  const analyticsSecret = searchAnalyticsSecret(env);
  // «Ինչ էին փնտրում ու չգտան» (անանուն, միայն բառը)՝ ադմինում /admin/questions։
  if (hasSearchQuery && scope === "library" && !categoryId && total === 0) await recordMiss(env.DB, resolvedQuery.normalized, "library").catch(() => null);
  if (hasSearchQuery && scope === "library" && analyticsSecret) {
    await recordSearchAggregate(
      env.DB,
      resolvedQuery.normalized,
      categoryId,
      total,
      analyticsSecret,
    ).catch(() => {
      console.warn(JSON.stringify({ event: "search_analytics_write", outcome: "error" }));
    });
  }

  return {
    categories,
    filters,
    hasCriteria,
    materials,
    personalMaterials,
    total,
    nextCursor: scope === "saved" ? null : libraryPage.nextCursor,
    savedMaterialIds,
    canSave: Boolean(user),
    highlightQuery: resolvedQuery.highlightQuery,
    correctedQuery: resolvedQuery.correctedQuery,
    askedQuery: url.searchParams.get("asked")?.slice(0, 120) ?? "",
    didYouMean: correction?.corrected ?? "",
    similarWords: correction?.similar ?? [],
    navigationCacheKey: `${url.pathname}${url.search}`,
    navigationCacheScope: await getTelegramUserCacheScope(user),
    titlesOnly: false,
  };
}

type SearchLoaderData = Awaited<ReturnType<typeof loader>>;

/**
 * Titles are searched on the phone (utils/local-search.ts), with no request; the texts only on the
 * server, when no title answers or the reader asks for them («Փնտրել նաև տեքստերում», &text=1).
 */
// Հեռախոսի բառարանը՝ վերնագրերի ցուցակից, մեկ անգամ ամեն տարբերակի համար։
let phoneVocabularyCache: { version: string; vocabulary: SearchVocabulary } | null = null;
function phoneVocabulary(index: { version: string; index: { categories: Record<string, [string, string]>; items: Array<[string, string, string, ...unknown[]]> } }) {
  if (phoneVocabularyCache?.version !== index.version) {
    phoneVocabularyCache = { version: index.version, vocabulary: buildSearchVocabulary([...Object.values(index.index.categories).map(([name]) => name), ...index.index.items.map((item) => item[2])]) };
  }
  return phoneVocabularyCache.vocabulary;
}

async function searchOnPhone(href: string): Promise<SearchLoaderData | null> {
  const url = new URL(href);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const categoryId = (url.searchParams.get("category") ?? "").slice(0, 80);
  if (url.searchParams.get("scope") === "saved" || url.searchParams.get("text") === "1" || url.searchParams.get("from") || url.searchParams.get("to")) return null;
  if (searchValidation(query, true)) return null;
  const index = await loadSearchIndex();
  if (!index) return null;
  const materials = searchTitles(index, query, categoryId);
  const { redirectTo, correction } = searchCorrection(url, materials, phoneVocabulary(index));
  if (redirectTo) throw redirect(redirectTo);
  if (materials.length === 0) return null;
  const root = rootSearchState();
  return {
    categories: root.categories as SearchLoaderData["categories"],
    filters: { query, categoryId, scope: "library", dateFrom: "", dateTo: "" },
    hasCriteria: true,
    materials,
    personalMaterials: [],
    total: materials.length,
    nextCursor: null,
    savedMaterialIds: [],
    canSave: root.signedIn,
    highlightQuery: normalizeTelegramSearchText(translateQuery(query)),
    correctedQuery: "",
    askedQuery: url.searchParams.get("asked")?.slice(0, 120) ?? "",
    didYouMean: correction?.corrected ?? "",
    similarWords: correction?.similar ?? [],
    navigationCacheKey: `${url.pathname}${url.search}`,
    navigationCacheScope: "phone",
    titlesOnly: true,
  };
}

// Opened straight at /search, the first run hydrates the server's own page (its data is already
// here); loaded while moving from another page, every run is a navigation.
let hydrating = typeof document !== "undefined" && document.location.pathname === "/search";

export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  placesSectionRedirect(request.url);
  const first = hydrating;
  hydrating = false;
  const local = first ? null : await searchOnPhone(request.url);
  if (local) return local;
  return loadNavigationData("search-results", request.url, async () => await serverLoader() as SearchLoaderData);
}
clientLoader.hydrate = true as const;

/** «Ցույց ենք տալիս…», «Գուցե նկատի ունեիք…» և նման բառեր՝ սեղմելու համար։ */
function SearchHelp({ query, asked, didYouMean, similar, hrefFor }: {
  query: string; asked: string; didYouMean: string; similar: string[]; hrefFor: (query: string, exact?: boolean) => string;
}) {
  const words = similar.filter((word) => word !== query && word !== didYouMean);
  if (!didYouMean && !words.length) return null;
  const chip = "inline-flex min-h-8 items-center rounded-full border border-[rgb(217_181_111/38%)] bg-[rgb(217_181_111/10%)] px-3 text-[0.8125rem] font-semibold text-gold-bright no-underline hover:bg-[rgb(217_181_111/18%)]";
  return (
    <div className="mx-1 mt-3 grid gap-2 text-[0.8125rem] leading-snug text-muted" role="status">
      {/* Ուղղված բառը արդեն դաշտում է (տիրոջ որոշում, 2026-11-25)՝ առանձին հուշում պետք չէ։ */}
      {asked ? null : didYouMean ? (
        <p className="m-0 flex flex-wrap items-center gap-2">Գուցե նկատի ունեիք՝ <Link className={chip} to={hrefFor(didYouMean)}>{didYouMean}</Link></p>
      ) : null}
      {words.length ? (
        <p className="m-0 flex flex-wrap items-center gap-1.5">Նման բառեր՝ {words.map((word) => <Link key={word} className={chip} to={hrefFor(word)}>{word}</Link>)}</p>
      ) : null}
    </div>
  );
}

const SearchForm = memo(function SearchForm({
  categories,
  filters,
  asked,
}: {
  categories: Route.ComponentProps["loaderData"]["categories"];
  filters: SearchFilters;
  asked: string;
}) {
  const { validateSubmit, formRef, clearError, submitImmediately, error } =
    useSearchSubmit((form) => {
      const selected = String(new FormData(form).get("category") ?? "");
      return resolveContentCategoryId(selected, categories.find((category) => category.id === selected)?.name) === "category_psalms";
    });
  const inputRef = useSyncedQueryInput(filters.query, asked);
  const navigate = useNavigate();
  const submitFilters = () => {
    if (!formRef.current) return;
    if (inputRef.current?.value.trim()) { submitImmediately(); return; }
    const params = new URLSearchParams();
    new FormData(formRef.current).forEach((value, key) => { if (typeof value === "string" && value && key !== "q") params.set(key, value); });
    void navigate(`/search?${params}`, { preventScrollReset: true });
  };
  // Arriving from the home search box: keep typing where you left off.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("focus") !== "1") return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [inputRef]);
  const navigation = useNavigation();
  const isSearching = navigation.state !== "idle" && navigation.location?.pathname === "/search";

  const handleSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    validateSubmit(event);
    if (!event.currentTarget.checkValidity()) event.preventDefault();
  }, [validateSubmit]);

  return (
    <Form
      ref={formRef}
      className="relative z-30 grid min-w-0 gap-3 paper-panel p-3 shadow-float"
      method="get"
      role="search"
      onSubmit={handleSubmit}
      aria-busy={isSearching || undefined}
    >
      {filters.scope === "saved" ? (
        <input type="hidden" name="scope" value="saved" />
      ) : null}
      <div className="search-field relative pr-[6px] pl-[14px]">
        <SearchSuggestions categoryId={filters.categoryId} inputRef={inputRef} onPick={submitImmediately} />
        <SearchIcon aria-hidden="true" size={20} strokeWidth={1.9} />
        <input
          className="min-w-0 flex-1 border-0 bg-transparent text-ink outline-none placeholder:text-faint"
          type="search"
          name="q"
          ref={inputRef}
          defaultValue={filters.query}
          placeholder="Օրինակ՝ առակ, Սուրբ Մարիամ, աղոթք…"
          aria-label="Որոնման բառեր"
          autoComplete="off"
          maxLength={120}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "search-error" : undefined}
          onInput={clearError}
        />
        {filters.query ? <Link className="grid size-9 shrink-0 place-items-center rounded-control text-muted no-underline hover:text-gold-bright" to={getClearQueryHref(filters)} aria-label="Մաքրել որոնումը"><X aria-hidden="true" size={17} /></Link> : null}
        <button className="search-go disabled:cursor-wait" type="submit" aria-label="Որոնել" disabled={isSearching}>
          {isSearching ? (
            <LoaderCircle className="animate-search-spin" aria-hidden="true" size={18} />
          ) : (
            <ArrowRight aria-hidden="true" size={18} />
          )}
        </button>
      </div>

      {error ? <p id="search-error" role="alert" className="m-0 text-sm search-validation-error">{error}</p> : null}
      <details
        className="group w-full min-w-0 overflow-hidden rounded-button border border-edge bg-subtle"
        open={Boolean(
          filters.categoryId ||
            filters.dateFrom ||
            filters.dateTo
        )}
      >
        <summary onClick={onSummaryClick} className="paper-row flex min-h-[46px] cursor-pointer list-none items-center gap-2 px-3.5 text-[0.8125rem] font-[720] text-muted">
          <Filter aria-hidden="true" size={17} strokeWidth={1.9} />
          Զտել արդյունքները
          <ChevronDown
            className="disclosure-chevron ml-auto"
            aria-hidden="true"
            size={18}
          />
        </summary>
        <div className="grid gap-3 px-3 pt-1 pb-3">
          <label className="grid gap-1.5">
            <span className="px-1 text-[0.8125rem] font-bold text-ink">Բաժին</span>
            <select
              className={`${fieldControl} pr-[42px]`}
              name="category"
              defaultValue={filters.categoryId}
              onChange={submitFilters}
            >
              <option value="">Բոլոր բաժինները</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
              <option value={CHURCH_SECTION}>Կարգեր և վարքեր</option>
              <option value={PLACES_SECTION}>Սրբավայրեր</option>
            </select>
          </label>
          <div className="grid gap-1.5">
            <span className="px-1 text-[0.8125rem] font-bold text-ink">Ամսաթիվ</span>
            {/* Side by side; a tap anywhere on a field opens its calendar. */}
            <div className="grid grid-cols-2 gap-2">
              {([["from", "Սկսած", filters.dateFrom], ["to", "Մինչև", filters.dateTo]] as const).map(([name, label, value]) => (
                <DateField key={name} name={name} label={label} value={value} onChange={submitFilters} />
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3.5 px-3 pb-3">
          <Link className="inline-flex items-center gap-1.5 text-[0.75rem] font-[720] text-gold-bright no-underline" to="/search">
            <RotateCcw aria-hidden="true" size={15} /> Մաքրել
          </Link>
        </div>
      </details>
    </Form>
  );
});

const DATE_MONTHS = ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"];

/** A date filter field: shows the chosen day (or "Ընտրել"), and a tap anywhere opens the calendar. */
function DateField({ name, label, value, onChange }: { name: string; label: string; value: string; onChange: () => void }) {
  const [current, setCurrent] = useState(value);
  const shown = current ? `${Number(current.slice(8))} ${DATE_MONTHS[Number(current.slice(5, 7)) - 1]} ${current.slice(0, 4)}` : "Ընտրել";
  return (
    <label className="relative grid cursor-pointer gap-0.5 rounded-button border border-edge bg-control px-3 py-1.5">
      <span className="text-[0.6875rem] font-semibold text-muted">{label}</span>
      <span className={`text-[0.875rem] ${current ? "text-ink" : "text-faint"}`}>{shown}</span>
      <input
        className="absolute inset-0 cursor-pointer opacity-0"
        type="date"
        name={name}
        value={current}
        onChange={(event) => { setCurrent(event.target.value); window.setTimeout(onChange, 0); }}
        onClick={(event) => { try { event.currentTarget.showPicker(); } catch { /* Older browsers open it themselves. */ } }}
      />
    </label>
  );
}

const SearchResults = memo(function SearchResults({
  canSave,
  highlightQuery,
  materials,
  savedMaterialIds,
  allowNoteEditing = false,
}: {
  canSave: boolean;
  highlightQuery: string;
  materials: SearchMaterial[];
  savedMaterialIds: string[];
  allowNoteEditing?: boolean;
}) {
  const { isSaving, pendingMaterialId, savedIds, setSaved } =
    useSavedMaterials(savedMaterialIds);
  const handleSavedChange = useCallback(
    (materialId: string, saved: boolean, personalNote = "") =>
      setSaved(materialId, saved, personalNote),
    [setSaved],
  );

  return (
    <ol className="m-0 grid list-none gap-2.5 p-0">
      {materials.map((material) => (
        <MaterialResultCard
          key={material.id}
          material={material}
          allowNoteEditing={allowNoteEditing}
          variant={cardVariantFor(material)}
          canSave={canSave}
          highlightQuery={highlightQuery}
          isSaved={savedIds.has(material.id)}
          isSaving={isSaving && pendingMaterialId === material.id}
          onSavedChange={handleSavedChange}
        />
      ))}
    </ol>
  );
});

export default function Search({ loaderData }: Route.ComponentProps) {
  const {
    categories,
    filters,
    hasCriteria,
    materials,
    personalMaterials,
    total,
  } = loaderData;
  const stateKey = `${filters.query}|${filters.categoryId}|${filters.scope}|${filters.dateFrom}|${filters.dateTo}`;
  const [telegramResults, setTelegramResults] = useState(loaderData.materials);
  // A result opened from here lights the searched words up on its page.
  useRememberFind(loaderData.highlightQuery || loaderData.filters.query);
  const [noteResults, setNoteResults] = useState(loaderData.personalMaterials);
  const telegramResultsRef = useRef(telegramResults);
  const noteResultsRef = useRef(noteResults);
  telegramResultsRef.current = telegramResults;
  noteResultsRef.current = noteResults;
  const [nextCursor, setNextCursor] = useState(loaderData.nextCursor);
  const [pageError, setPageError] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const stateKeyRef = useRef(stateKey);
  stateKeyRef.current = stateKey;
  const requestedCursorRef = useRef<string | null>(null);
  const seenCursorsRef = useRef(new Set<string>());
  const selectedCategory = categories.find(
    (category) => category.id === filters.categoryId,
  );
  const selectedTitle = filters.scope === "saved"
    ? "Իմ անկյունը"
    : selectedCategory?.name ?? "Որոնման արդյունքներ";
  const navigation = useNavigation();
  const isRefreshing = navigation.state === "loading" && navigation.location?.pathname === "/search";
  useEffect(() => {
    abortRef.current?.abort();
    setTelegramResults(loaderData.materials);
    setNoteResults(loaderData.personalMaterials);
    setNextCursor(loaderData.nextCursor);
    setPageError(false);
    setIsLoadingMore(false);
    requestedCursorRef.current = null;
    seenCursorsRef.current = new Set();
  }, [loaderData.materials, loaderData.nextCursor, loaderData.personalMaterials, stateKey]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    writeNavigationCache("search-results", loaderData.navigationCacheKey, loaderData.navigationCacheScope, {
      ...loaderData,
      materials: telegramResults,
      personalMaterials: noteResults,
      nextCursor,
    });
  }, [loaderData, nextCursor, noteResults, telegramResults]);

  const mergeIncomingResults = useCallback((incoming: SearchMaterial[]) => {
    const noteById = new Map(noteResultsRef.current.map((material) => [material.id, material]));
    const telegramById = new Map(telegramResultsRef.current.map((material) => [material.id, material]));
    for (const material of incoming) {
      const note = noteById.get(material.id);
      telegramById.set(material.id, note ? {
        ...material,
        personalNote: note.personalNote,
        matchReasons: [...new Set([...(material.matchReasons ?? []), ...(note.matchReasons ?? [])])],
        searchHit: (searchRank[note.scoreCategory ?? "personal-note"] ?? 0) > (searchRank[material.scoreCategory ?? "content"] ?? 0)
          ? note.searchHit
          : material.searchHit,
      } : material);
      noteById.delete(material.id);
    }
    const nextTelegram = [...telegramById.values()].sort(stableSearchOrder);
    const nextNotes = [...noteById.values()];
    telegramResultsRef.current = nextTelegram;
    noteResultsRef.current = nextNotes;
    setTelegramResults(nextTelegram);
    setNoteResults(nextNotes);
  }, []);

  const loadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore || seenCursorsRef.current.has(nextCursor)) return;
    seenCursorsRef.current.add(nextCursor);
    requestedCursorRef.current = nextCursor;
    setPageError(false);
    setIsLoadingMore(true);
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    const requestedKey = stateKey;
    void fetch(getSearchPageRequestHref(filters, nextCursor), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Search page request failed: ${response.status}`);
        return await response.json() as { materials: SearchMaterial[]; nextCursor: string | null };
      })
      .then((data) => {
        if (requestedKey !== stateKeyRef.current || controller.signal.aborted) return;
        mergeIncomingResults(data.materials);
        setNextCursor(data.nextCursor && data.nextCursor !== requestedCursorRef.current ? data.nextCursor : null);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        seenCursorsRef.current.delete(nextCursor);
        setPageError(true);
      })
      .finally(() => {
        if (abortRef.current === controller) abortRef.current = null;
        if (!controller.signal.aborted) setIsLoadingMore(false);
      });
  }, [filters, isLoadingMore, mergeIncomingResults, nextCursor, stateKey]);

  return (
    <PageShell>
      <SiteNav />
      <PageHeader
        showSearch={false}
        backTo="/"
        backLabel="Գրադարան"
        eyebrow="Ամբողջ գրադարանը"
        title="Որոնում"
        description="Աղոթքներ, սաղմոսներ, սրբերի վարքեր, ընթերցումներ և հարցեր՝ մեկ տեղում։"
      />

      <SearchForm
        key={`${filters.categoryId}|${filters.scope}|${filters.dateFrom}|${filters.dateTo}`}
        categories={categories}
        filters={filters}
        asked={loaderData.askedQuery}
      />

      <SearchHelp
        query={filters.query}
        asked={loaderData.askedQuery}
        didYouMean={loaderData.didYouMean}
        similar={loaderData.similarWords}
        hrefFor={(q, exact) => getPageHref({ ...filters, query: q }) + (exact ? "&exact=1" : "")}
      />

      {filters.query && !filters.categoryId && filters.scope === "library" && loaderData.canSave ? <NoteMatches query={filters.query} /> : null}
      {filters.query && !filters.categoryId && filters.scope === "library" ? <EtiquetteMatches query={filters.query} /> : null}
      {filters.query && !filters.categoryId && filters.scope === "library" ? <PlaceMatches query={filters.query} /> : null}

      <section className="mt-4 grid gap-3" aria-live="polite" aria-busy={isRefreshing || undefined}>
        {hasCriteria ? (
          <div className={sectionHeader}>
            <h2 className={sectionTitle}>{loaderData.titlesOnly ? "Վերնագրերում" : selectedTitle}</h2>
            <span className={countBadge}>{total}</span>
          </div>
        ) : null}
        {/* Found on the phone among the titles: the texts are one tap (and one request) away. */}
        {loaderData.titlesOnly && !isRefreshing ? (
          <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-button border border-[rgb(217_181_111/40%)] bg-[rgb(217_181_111/8%)] px-4 text-[0.8125rem] font-bold text-gold-bright no-underline" to={`${getPageHref(filters)}&text=1`}>
            <SearchIcon aria-hidden="true" size={16} /> Փնտրել նաև տեքստերում
          </Link>
        ) : null}

        {isRefreshing ? (
          <MaterialListSkeleton />
        ) : !hasCriteria ? (
          <EmptyState icon={<SearchIcon aria-hidden="true" size={26} strokeWidth={1.6} />} title="Գրիր այն, ինչ փնտրում ես">
            <p>Կարող ես որոնել նաև բաժնով, ամսաթվով կամ Telegram հղումով։</p>
          </EmptyState>
        ) : noteResults.length === 0 && telegramResults.length === 0 ? (
          <EmptyState
            icon={<SearchIcon aria-hidden="true" size={26} strokeWidth={1.6} />}
            title={filters.categoryId ? "Այս բաժնում արդյունք չկա" : "Համապատասխան նյութ չգտնվեց"}
          >
            <p>Փորձիր ավելի կարճ բառ կամ հանիր զտիչներից մեկը։</p>
            {filters.categoryId && filters.query ? (
              <Link
                className="mt-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-[rgb(217_181_111/34%)] bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-4 py-2.5 text-[0.8125rem] font-[760] text-[#2a1708] no-underline shadow-float active:scale-[.985]"
                to={getPageHref({ ...filters, categoryId: "" })}
              >
                Փորձել բոլոր բաժիններում <ArrowRight aria-hidden="true" size={16} />
              </Link>
            ) : null}
          </EmptyState>
        ) : !filters.categoryId && filters.scope !== "saved" ? (
          <div className="grid gap-3">
            {telegramResults.length ? (
              <section className="grid gap-2.5" aria-label="Որոնման արդյունքներ">
                {/* Միայն երբ ամեն արդյունք մոտավոր է (տառասխալով). բառի սկիզբը կամ լատինատառը ճիշտ համընկնում են։ */}
                {filters.query && telegramResults.every((item) => item.scoreCategory === "fuzzy") ? (
                  <p className="m-0 rounded-button border border-[rgb(217_181_111/30%)] bg-[rgb(217_181_111/8%)] px-3.5 py-2.5 text-[0.8125rem] leading-snug text-ink">
                    «<strong>{filters.query}</strong>» բառով ճշգրիտ համընկնում չգտնվեց։ Ահա ամենամոտ արդյունքները։
                  </p>
                ) : null}
                <SearchResults
                  canSave={loaderData.canSave}
                  allowNoteEditing={false}
                  highlightQuery={loaderData.highlightQuery}
                  materials={telegramResults}
                  savedMaterialIds={loaderData.savedMaterialIds}
                />
              </section>
            ) : null}
            {noteResults.length ? (
              <section className="grid gap-2.5" aria-labelledby="personal-note-search-results">
                <div className={sectionHeader}>
                  <h3 className={sectionTitle} id="personal-note-search-results">Իմ նշումներից</h3>
                  <span className={countBadge}>{noteResults.length}</span>
                </div>
                <SearchResults
                  canSave={loaderData.canSave}
                  allowNoteEditing
                  highlightQuery={loaderData.highlightQuery}
                  materials={noteResults}
                  savedMaterialIds={loaderData.savedMaterialIds}
                />
              </section>
            ) : null}
          </div>
        ) : (
          <SearchResults
            canSave={loaderData.canSave}
            allowNoteEditing={filters.scope === "saved"}
            highlightQuery={loaderData.highlightQuery}
            materials={telegramResults}
            savedMaterialIds={loaderData.savedMaterialIds}
          />
        )}
        {hasCriteria && filters.scope === "library" && (telegramResults.length > 0 || nextCursor) ? (
          <InfiniteLoadControls
            hasMore={Boolean(nextCursor)}
            isLoading={isLoadingMore}
            hasError={pageError}
            onLoadMore={loadMore}
          />
        ) : null}
      </section>
    </PageShell>
  );
}

/** Որոնված բառը նշված (ինչպես մյուս արդյունքներում), որ երևա՝ ինչն է գտնվել։ */
function Found({ text, query }: { text: string; query: string }) {
  const found = matchAround(text, query);
  if (!found) return <>{text}</>;
  return <>{found.before}<mark className="rounded-[4px] bg-[rgb(240_196_88/38%)] px-[2px] py-[1px] text-inherit shadow-[0_0_0_1px_rgb(240_196_88/16%)] [box-decoration-break:clone]">{found.match}</mark>{found.after}</>;
}

/** Մուտք գործածի իր նշումները (տող, նշում, պատասխան), որոնք պարունակում են որոնվածը։ */
function NoteMatches({ query }: { query: string }) {
  const [found, setFound] = useState<{ query: string; total: number; highlights: Highlight[] } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/highlights?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() as Promise<{ total?: number; highlights?: Highlight[] }> : null))
      .then((data) => { if (data) setFound({ query, total: data.total ?? 0, highlights: data.highlights ?? [] }); })
      .catch(() => {});
    return () => controller.abort();
  }, [query]);
  if (!found || found.query !== query || !found.total) return null;
  return (
    <section className="mt-4 grid gap-2" aria-labelledby="note-search-results">
      <div className={sectionHeader}>
        <h2 className={sectionTitle} id="note-search-results">Իմ նշումները</h2>
        <span className={countBadge}>{found.total}</span>
      </div>
      <ul className="m-0 grid list-none gap-2 p-0">
        {found.highlights.map((item) => (
          <li key={item.id}>
            <Link className={`paper-card grid gap-1 border-l-4 px-3.5 py-2.5 text-inherit no-underline ${item.kind === "question" ? "border-l-[rgb(120_165_230/75%)]" : "border-l-[rgb(226_190_90/85%)]"}`} to={`${item.path}?hl=${encodeURIComponent(item.id)}`}>
              <span className="line-clamp-2 text-[0.875rem] leading-snug text-ink">{firstEmoji(item.emoji) || (item.kind === "question" ? "❓" : "")} «<Found text={item.quote} query={query} />»</span>
              {item.note ? <span className="line-clamp-1 text-[0.7812rem] text-muted">✎ <Found text={item.note} query={query} /></span> : null}
              {item.answer && matchAround(item.answer, query) ? <span className="line-clamp-1 text-[0.7812rem] text-[rgb(52_130_74)]">✓ <Found text={item.answer} query={query} /></span> : null}
              <span className="truncate text-[0.7188rem] font-semibold text-gold-bright"><Found text={item.title} query={query} /></span>
            </Link>
          </li>
        ))}
      </ul>
      {found.total > found.highlights.length ? <Link className="w-fit text-[0.8125rem] font-semibold text-gold-bright" to="/saved?tab=notes">Բոլոր նշումները →</Link> : null}
    </section>
  );
}

type FoundPlace = { id: string; name: string; kind: PlaceKind; region: string; icon: string | null; cover: string | null };

/** Sacred places whose name matches the search, above the library's results (nothing when none). */
/** «Վարք եկեղեցում»-ի կանոններ (կայքի սեփական տվյալներ, առանց հարցման)։ */
function EtiquetteMatches({ query }: { query: string }) {
  const hits = useChurchSearch(query, 6);
  if (!hits?.length) return null;
  return (
    <section className="mt-4 grid gap-2" aria-labelledby="etiquette-search-results">
      <div className={sectionHeader}>
        <h2 className={sectionTitle} id="etiquette-search-results">Կարգեր և վարքեր</h2>
        <span className={countBadge}>{hits.length}</span>
      </div>
      <ul className="m-0 grid list-none gap-2 p-0 min-[560px]:grid-cols-2">
        {hits.map((hit) => (
          <li key={hit.href}>
            <Link className="paper-card grid gap-0.5 px-3.5 py-2.5 text-inherit no-underline" to={hit.href} onClick={() => rememberHit(hit)}>
              <span className="text-[0.7188rem] font-semibold text-gold-bright">{hit.topic}</span>
              <strong className="font-noto text-[0.875rem] leading-snug text-ink"><Marked text={hit.title} mark={hit.titleMark} /></strong>
              <span className="line-clamp-2 text-[0.7812rem] text-muted"><Marked text={hit.text} mark={hit.textMark} /></span>
            </Link>
          </li>
        ))}
      </ul>
      <Link className="w-fit text-[0.8125rem] font-semibold text-gold-bright" to={`/church?q=${encodeURIComponent(query)}`}>Բոլորը «Կարգեր և վարքեր» բաժնում →</Link>
    </section>
  );
}

function PlaceMatches({ query }: { query: string }) {
  const [found, setFound] = useState<{ query: string; total: number; places: FoundPlace[] } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/places-search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() as Promise<{ total: number; places: FoundPlace[] }> : null))
      .then((data) => { if (data) setFound({ query, ...data }); })
      .catch(() => {});
    return () => controller.abort();
  }, [query]);
  if (!found || found.query !== query || !found.total) return null;
  return (
    <section className="mt-4 grid gap-2" aria-labelledby="place-search-results">
      <div className={sectionHeader}>
        <h2 className={sectionTitle} id="place-search-results">Սրբավայրեր</h2>
        <span className={countBadge}>{found.total}</span>
      </div>
      <ul className="m-0 grid list-none gap-2 p-0 min-[560px]:grid-cols-2">
        {found.places.map((place) => (
          <li key={place.id}>
            <Link className="paper-card flex items-center gap-3 px-3 py-2.5 text-inherit no-underline" to={`/places/${place.id}`}>
              <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-control bg-[#efe3c8]">
                {place.icon ? <img className="size-10 object-contain" src={placeThumbUrl(place.icon)} alt="" loading="lazy" decoding="async" /> : place.cover ? <img className="size-full object-cover" src={placeThumbUrl(place.cover)} alt="" loading="lazy" decoding="async" /> : <MapPin aria-hidden="true" size={18} className="text-[#a06d22]" />}
              </span>
              <span className="grid min-w-0 gap-0.5">
                <strong className="truncate font-noto text-[0.875rem] text-ink">{place.name}</strong>
                <span className="truncate text-[0.75rem] text-muted">{PLACE_KINDS[place.kind]}{place.region ? ` · ${place.region}` : ""}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {found.total > found.places.length ? (
        <Link className="w-fit text-[0.8125rem] font-semibold text-gold-bright" to={`/places?q=${encodeURIComponent(query)}`}>Բոլոր {found.total}-ը քարտեզում →</Link>
      ) : null}
    </section>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}
// Ինչ է անում այս ֆայլը. /search էջը՝ որոնում գրադարանում և պահվածներում, ուղղագրության ուղղում, անանուն վիճակագրություն։
