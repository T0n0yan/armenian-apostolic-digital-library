import { searchValidation } from "../utils/search-validation";
import { useRememberFind } from "../utils/find-flash";
import { env } from "cloudflare:workers";
import { ChevronDown, ChevronRight, ChevronUp, LoaderCircle, Search, X } from "lucide-react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Link, redirect, useNavigation } from "react-router";
import { useReturnAnchor } from "../hooks/use-return-anchor";

import type { Route } from "./+types/category";
import { getOptionalTelegramUser, getTelegramUserCacheScope } from "../auth/telegram-user.server";
import { MaterialResultCard } from "../components/material-result-card";
import { cardVariantFor } from "../utils/card-variant";
import type { QuizResult } from "../data/poll-votes.server";
import { InfiniteLoadControls } from "../components/infinite-load-controls";
import { preloadArt } from "../components/art-image";
import { EmptyState, PageShell } from "../components/page-layout";
import { MaterialListSkeleton } from "../components/material-skeleton";
import {
  getCategoryImage,
  SectionHeader,
} from "../components/section-header";
import { ContinueCard } from "../components/continue-reading";
import { sectionOfPath } from "../utils/last-place";
import { SiteNav } from "../components/site-nav";
import { countBadge, sectionHeader, sectionTitle } from "../components/ui-styles";
import { getActiveCategoryBySlug, listActiveCategories } from "../data/categories.server";
import { getPublicMaterialDetail } from "../data/material-detail.server";
import { canonicalMaterialPath, isPageDataRequest } from "../data/material-page.server";
import { OLD_SECTION_SLUGS, categoryForSection, materialIdFromShortPath, materialPath, sectionPath } from "../utils/material-path";
import { DailyReadingCard, PsalmGrid, SaintGrid, SECTION_INTROS, SectionIntro, TopicIntro } from "../components/category-cards";
import { psalmNumber } from "../utils/psalm-number";
import { MORE_GROUP, PRAYER_GROUPS, prayerGroupOf, type PrayerGroupId } from "../utils/prayer-groups";
import { resolveContentCategoryId } from "../../shared/telegram-bridge-contract";
import type { PublicMaterial } from "../data/materials.server";
import { categoryFeedOptions, getTopicIntro, listPublicMaterialPageByCategory, listSectionLinks } from "../data/materials.server";
import { loadCategoryPersonal } from "../data/category-personal.server";
import type { SearchFilters, SearchMaterial } from "../data/search-materials";
import { SearchSnippet } from "../components/material-result-card";
import { searchMaterials } from "../data/search-materials.server";
import { resolveSearchQuery } from "../data/search-query.server";
import { useSavedMaterials } from "../hooks/use-saved-materials";
import { loadNavigationData, navigationScope, writeNavigationCache } from "../utils/navigation-cache";
import { fetchPersonal, isAppHydrated } from "../utils/personal-data";
import type { CategoryPersonal } from "../data/category-personal.server";
import { NOINDEX, SITE_NAME, breadcrumbJsonLd, sectionImage, seoMeta } from "../utils/seo";
import { RouteErrorPage } from "../components/error-page";

type CategoryMaterial = PublicMaterial | SearchMaterial;
type CategoryLayout = "default" | "psalm-grid" | "portrait" | "text" | "video" | "calendar";

/** Each content category browses in its own layout; search results always use the standard cards. */
function categoryLayout(category: { id: string; name: string }): CategoryLayout {
  switch (resolveContentCategoryId(category.id, category.name)) {
    case "category_psalms": return "psalm-grid";
    case "category_saints_lives": return "portrait";
    case "category_prayers":
    case "category_bible_questions": return "text";
    case "category_gospel_teachings": return "video";
    case "category_daily_readings": return "calendar";
    default: return "default";
  }
}

const CATEGORY_SEARCH_PLACEHOLDERS: Record<string, string> = {
  category_saints_lives: "Փնտրել սրբի անունով…",
  category_gospel_teachings: "Փնտրել թեմա կամ հատված…",
  category_psalms: "Փնտրել սաղմոսի համարով կամ բառով…",
  category_bible_questions: "Փնտրել հարց կամ թեմա…",
  category_prayers: "Փնտրել աղոթք…",
  category_daily_readings: "Փնտրել ընթերցանություն…",
};

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  category_saints_lives: "Սրբերի վարքը՝ հավատքի և ծառայության օրինակներ։",
  category_gospel_teachings: "Ավետարանի բացատրություններ Եկեղեցու հոգևորականներից։",
  category_psalms: "Սաղմոսները՝ ըստ համարի և բովանդակության։",
  category_bible_questions: "Հարցեր և բացատրություններ Աստվածաշնչի շուրջ։",
  category_prayers: "Աղոթքներ՝ առօրյա, տոնական և անձնական ընթերցման համար։",
  category_daily_readings: "Օրվա ընթերցումները, տոներն ու հիշատակությունները։",
};

/** Sections whose introduction the site writes itself, in place of the Telegram topic's intro post. */

export function meta({ loaderData }: Route.MetaArgs) {
  // Without data the error boundary renders its own title and noindex.
  if (!loaderData) return [];
  const { category, query } = loaderData;
  const kind = resolveContentCategoryId(category.id, category.name) ?? "";
  const path = sectionPath(category);
  // A section's search results are not pages of their own.
  if (query) return [{ title: `${category.name} · «${query}» — Apostolic.am` }, ...NOINDEX];
  return seoMeta({
    title: `${category.name} — Հայ Առաքելական Եկեղեցի | Apostolic.am`,
    description: `${CATEGORY_DESCRIPTIONS[kind] ?? `${category.name}՝ Հայ Առաքելական Սուրբ Եկեղեցու հոգևոր գրադարանում։`} Հայ Առաքելական Սուրբ Եկեղեցու հոգևոր գրադարան։`,
    path,
    origin: loaderData.origin,
    image: `${loaderData.origin}${sectionImage(category.id, category.name) ?? "/og-image.png?v=4"}`,
    jsonLd: [breadcrumbJsonLd([{ name: SITE_NAME, path: "/" }, { name: category.name, path }])],
  });
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "")
    .trim()
    .slice(0, 120);
  if (url.searchParams.has("q") && searchValidation(query, true)) throw new Response(searchValidation(query, true) ?? "", { status: 400 });
  const cursor = (url.searchParams.get("cursor") ?? "").slice(0, 2_000) || null;
  const search = (() => { const kept = new URLSearchParams(url.search); kept.delete("_routes"); const value = kept.toString(); return value ? `?${value}` : ""; })();
  let slug = params.slug;
  if (!slug) {
    const segment = params.section ?? "";
    // An old short address (/pray_364) moves permanently to the material's readable one.
    const oldMaterial = materialIdFromShortPath(segment);
    if (oldMaterial) {
      const material = await getPublicMaterialDetail(env.DB, oldMaterial, request.signal);
      if (!material) throw new Response("Not Found", { status: 404 });
      throw redirect(`${canonicalMaterialPath(material)}${search}`, 301);
    }
    // An earlier Armenian section address (/saghmosner) moves to the English one (/psalms).
    if (OLD_SECTION_SLUGS[segment]) throw redirect(`/${OLD_SECTION_SLUGS[segment]}${search}`, 301);
    const contentCategory = categoryForSection(segment);
    const topic = contentCategory
      ? (await listActiveCategories(env.DB, false, request.signal)).find((item) => resolveContentCategoryId(item.id, item.name) === contentCategory)
      : null;
    if (!topic) throw new Response("Not Found", { status: 404, statusText: "Not Found" });
    slug = topic.slug;
  }
  // Կայքի ներսում նավարկելիս (.data) տվյալները ընդհանուր են, առանց անձնականի (material-page.server.ts,
  // isPageDataRequest). անձնականը բերվում է /api/personal-ից։
  const shared = isPageDataRequest(request);
  const [category, user] = await Promise.all([
    getActiveCategoryBySlug(env.DB, slug, request.signal),
    shared ? Promise.resolve(null) : getOptionalTelegramUser(request),
  ]);

  if (!category) {
    throw new Response("Category not found", {
      status: 404,
      statusText: "Not Found",
    });
  }
  if (query && searchValidation(query, resolveContentCategoryId(category.id, category.name) === "category_psalms")) throw new Response(searchValidation(query, true) ?? "", { status: 400 });
  // /categories/<topic> of a known section moves permanently to its readable address (/psalms).
  const canonical = sectionPath(category);
  if (url.pathname.replace(/\.data$/u, "") !== canonical) throw redirect(`${canonical}${search}`, 301);

  const resolvedQuery = query ? await resolveSearchQuery(env.DB, query) : null;
  const filters: SearchFilters = {
    query,
    categoryId: category.id,
    scope: "library",
    dateFrom: "",
    dateTo: "",
  };
  const layout = categoryLayout(category);
  // Ներածությունը և բաժնի հղումները՝ ցանկի հետ զուգահեռ (առաջ հաջորդաբար էին, cache-ից դուրս էջը ~1.5 վ)։
  // Հղումները թեթև են և 10 րոպե պահվում են։
  const [materialResult, personal, intro, sectionLinks] = await Promise.all([
    query && resolvedQuery
      ? searchMaterials(env.DB, filters, cursor, 20, resolvedQuery, request.signal)
      : listPublicMaterialPageByCategory(env.DB, category.id, category.defaultSort, cursor, request.signal),
    loadCategoryPersonal(category, user),
    !query && (layout === "psalm-grid" || layout === "portrait" || layout === "text")
      ? getTopicIntro(env.DB, category.id).catch(() => null)
      : null,
    // Ամբողջությամբ բեռնվող բաժիններին (200) հղումներ պետք չեն։
    !query && !cursor && categoryFeedOptions(category).limit < 200 ? listSectionLinks(env.DB, category).catch(() => []) : [],
  ]);
  const materials = intro ? materialResult.materials.filter((material) => material.id !== intro.id) : materialResult.materials;

  const moreLinks = materialResult.nextCursor ? sectionLinks : [];

  return {
    origin: url.origin,
    category,
    intro,
    materials,
    moreLinks,
    query,
    // The intro is shown as the header, not counted as a material.
    total: intro && typeof materialResult.total === "number" ? Math.max(0, materialResult.total - 1) : materialResult.total,
    nextCursor: materialResult.nextCursor,
    highlightQuery: resolvedQuery?.highlightQuery ?? "",
    ...personal,
    navigationCacheKey: `${url.pathname}${url.search}`,
    navigationCacheScope: await getTelegramUserCacheScope(user),
  };
}


type CategoryLoaderData = Awaited<ReturnType<typeof loader>>;

let hydrated = false;

export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  const data = await loadNavigationData("topic-feed", request.url, async () => {
    // Առաջին բացմանը սերվերի տվյալներն արդեն անձնականով են. նավարկելիս՝ ընդհանուր տվյալ + անձնական զուգահեռ
    const [server, personal] = await Promise.all([
      serverLoader() as Promise<CategoryLoaderData>,
      isAppHydrated() ? fetchPersonal<CategoryPersonal>("category", new URL(request.url).pathname) : Promise.resolve(null),
    ]);
    return isAppHydrated() ? { ...server, ...(personal ?? {}), navigationCacheScope: navigationScope() } : server;
  });
  // On navigation, wait (briefly) for the section's picture so the page shows all at once.
  if (hydrated) await preloadArt(getCategoryImage(data.category.id, data.category.name));
  hydrated = true;
  return data;
}
clientLoader.hydrate = true as const;

const MaterialsList = memo(function MaterialsList({
  canSave,
  layout,
  materials,
  savedMaterialIds,
  highlightQuery,
  quizAnswers = {},
  category,
}: {
  canSave: boolean;
  /** The section, for the materials' short addresses (/pray_364). */
  category?: string;
  layout: CategoryLayout;
  materials: CategoryMaterial[];
  savedMaterialIds: string[];
  highlightQuery?: string;
  quizAnswers?: Record<string, QuizResult>;
}) {
  const { isSaving, pendingMaterialId, savedIds, setSaved } =
    useSavedMaterials(savedMaterialIds);
  const handleSavedChange = useCallback(
    (materialId: string, saved: boolean, personalNote = "") =>
      setSaved(materialId, saved, personalNote),
    [setSaved],
  );

  // Posts that don't fit the grid (a topic's intro, a psalm without a number, a saint without a
  // picture) are listed as text cards above it instead of as broken tiles.
  const isGridItem = layout === "psalm-grid"
    ? (material: CategoryMaterial) => psalmNumber(material) !== null
    : layout === "portrait"
      ? (material: CategoryMaterial) => Boolean(material.preview.imageUrl ?? material.preview.thumbnailUrl)
      : null;
  const gridItems = isGridItem ? materials.filter(isGridItem) : [];
  const listItems = isGridItem ? materials.filter((material) => !isGridItem(material)) : materials;
  const listVariant = isGridItem ? "text" : layout === "text" || layout === "video" ? layout : "default";
  const polls = materials.filter((material) => material.contentType === "poll").length;
  const typicalType = layout === "text" && polls > 0 && polls >= materials.length / 2 ? "poll" : undefined;

  const list = listItems.length > 0 ? (
    <ol className={`m-0 grid list-none gap-2.5 p-0 min-[860px]:grid-cols-2 min-[860px]:auto-rows-fr`}>
      {listItems.map((material) =>
          <MaterialResultCard
            key={material.id}
            material={material}
            variant={layout === "default" && "categoryName" in material ? cardVariantFor(material) : listVariant}
            typicalType={layout === "default" ? "poll" : typicalType}
            quizResult={quizAnswers[material.id]}
            category={category}
            highlightQuery={highlightQuery}
            canSave={canSave}
            isSaved={savedIds.has(material.id)}
            isSaving={isSaving && pendingMaterialId === material.id}
            onSavedChange={handleSavedChange}
          />
      )}
    </ol>
  ) : null;

  if (layout === "calendar") {
    return (
      <ol className="m-0 grid list-none gap-3 p-0 min-[860px]:grid-cols-2">
        {materials.map((material) => <DailyReadingCard key={material.id} material={material} />)}
      </ol>
    );
  }
  if (!isGridItem) return list;
  return (
    <div className="grid gap-3">
      {listItems.length > 0 ? list : null}
      {gridItems.length > 0 ? layout === "psalm-grid" ? <PsalmGrid materials={gridItems} /> : <SaintGrid materials={gridItems} /> : null}
    </div>
  );
});

const chip = "inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors";

/** A row of filter chips with counts; scrolls sideways on narrow screens. */
function FilterChips<T extends string>({ options, value, onChange, label }: { options: Array<{ id: T; label: string; count: number }>; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button key={option.id} type="button" role="radio" aria-checked={value === option.id} onClick={() => onChange(option.id)}
          className={`${chip} ${value === option.id ? "border-[rgb(217_181_111/60%)] bg-[rgb(217_181_111/18%)] text-gold-bright" : "border-edge bg-subtle text-muted hover:text-ink"}`}>
          {option.label}<span className="text-[11px] opacity-70 tabular-nums">{option.count}</span>
        </button>
      ))}
    </div>
  );
}

type ListProps = Parameters<typeof MaterialsList>[0];
/** Անուն չունեցող տեսանյութերի թաբը (անունը երբեք այսպես չի լինի)։ */
const OTHER_CLERGY = "__other__";

/**
 * Prayers in groups (morning, evening, hours, for loved ones…) with chips to pick one, and Bible
 * questions with an answered / not answered filter. Other sections list as they are.
 */
function GroupedMaterials({ kind, ...props }: ListProps & { kind: string | null }) {
  const [prayerGroup, setPrayerGroup] = useState<PrayerGroupId | "all">("all");
  const [quizFilter, setQuizFilter] = useState<"all" | "open" | "answered">("all");
  const [clergy, setClergy] = useState("all");

  if (kind === "category_prayers") {
    const groups = [...PRAYER_GROUPS, MORE_GROUP].map((group) => ({ ...group, items: props.materials.filter((material) => prayerGroupOf(material) === group.id) })).filter((group) => group.items.length > 0);
    if (groups.length < 2) return <div className="prayer-cards"><MaterialsList {...props} /></div>;
    const shown = prayerGroup === "all" ? groups : groups.filter((group) => group.id === prayerGroup);
    return (
      <div className="prayer-cards grid gap-4">
        <FilterChips label="Աղոթքների խմբեր" value={prayerGroup} onChange={setPrayerGroup}
          options={[{ id: "all" as const, label: "Բոլորը", count: props.materials.length }, ...groups.map((group) => ({ id: group.id, label: group.label, count: group.items.length }))]} />
        {shown.map((group) => (
          <section key={group.id} className="grid gap-2.5" aria-label={group.label}>
            {prayerGroup === "all" ? (
              <h3 className="m-0 flex items-baseline gap-2 px-1 text-[15px] font-semibold text-ink">
                {group.label}<span className="text-[11.5px] font-medium text-faint">{group.items.length}</span>
              </h3>
            ) : group.hint ? <p className="m-0 px-1 text-[12.5px] text-muted">{group.hint}</p> : null}
            <MaterialsList {...props} materials={group.items} />
          </section>
        ))}
      </div>
    );
  }

  if (kind === "category_gospel_teachings") {
    // Թաբերը՝ ըստ հոգևորականի (տեսանյութի տակ շեղ գրված անունը). շատ տեսանյութ ունեցողը՝ առաջինը, անանունները՝ վերջում։
    const byName = new Map<string, CategoryMaterial[]>();
    for (const material of props.materials) {
      const name = material.preview.clergy ?? "";
      byName.set(name, [...(byName.get(name) ?? []), material]);
    }
    const groups = [...byName].map(([name, items]) => ({ id: name || OTHER_CLERGY, label: name || "Այլ տեսանյութեր", items }))
      .sort((a, b) => Number(a.id === OTHER_CLERGY) - Number(b.id === OTHER_CLERGY) || b.items.length - a.items.length || a.label.localeCompare(b.label, "hy"));
    if (groups.length < 2) return <MaterialsList {...props} />;
    const shown = groups.find((group) => group.id === clergy);
    return (
      <div className="grid gap-4">
        <FilterChips label="Հոգևորականներ" value={shown ? clergy : "all"} onChange={setClergy}
          options={[{ id: "all", label: "Բոլորը", count: props.materials.length }, ...groups.map((group) => ({ id: group.id, label: group.label, count: group.items.length }))]} />
        <MaterialsList {...props} materials={shown ? shown.items : props.materials} />
      </div>
    );
  }

  if (kind === "category_bible_questions" && props.canSave) {
    const answers = props.quizAnswers ?? {};
    const answered = props.materials.filter((material) => answers[material.id]);
    const open = props.materials.filter((material) => !answers[material.id]);
    const shown = quizFilter === "answered" ? answered : quizFilter === "open" ? open : props.materials;
    return (
      <div className="grid gap-3">
        <QuizProgress total={props.materials.length} answers={answered.map((material) => answers[material.id])} />
        <FilterChips label="Հարցերի զտիչ" value={quizFilter} onChange={setQuizFilter}
          options={[{ id: "all" as const, label: "Բոլորը", count: props.materials.length }, { id: "open" as const, label: "Չպատասխանած", count: open.length }, { id: "answered" as const, label: "Պատասխանած", count: answered.length }]} />
        {shown.length ? <MaterialsList {...props} materials={shown} /> : (
          <p className="m-0 rounded-button bg-subtle px-4 py-5 text-center text-[13px] text-muted">{quizFilter === "answered" ? "Դեռ ոչ մի հարցի չեք պատասխանել։" : "Բոլոր հարցերին պատասխանել եք։ 🎉"}</p>
        )}
      </div>
    );
  }

  return <MaterialsList {...props} />;
}

/** How far the reader has come through the Bible questions: a bar with answered and right counts. */
function QuizProgress({ total, answers }: { total: number; answers: QuizResult[] }) {
  if (total === 0) return null;
  const right = answers.filter((answer) => answer === "right").length;
  const share = Math.round((answers.length / total) * 100);
  return (
    <div className="paper-panel grid gap-2.5 px-4 py-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <strong className="text-[13.5px] text-ink">{answers.length === 0 ? "Փորձեք ձեր գիտելիքները" : answers.length === total ? "Բոլոր հարցերին պատասխանել եք" : `Պատասխանել եք ${answers.length} հարցի՝ ${total}-ից`}</strong>
        {answers.length > 0 ? <span className="text-[12px] font-bold text-[rgb(52_130_74)]">✓ ճիշտ՝ {right}</span> : <span className="text-[12px] text-muted">{total} հարց</span>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answers.length} aria-label="Պատասխանած հարցեր">
        <div className="h-full rounded-full bg-[linear-gradient(90deg,#e2c27e,#b07d2e)] transition-[width] duration-700" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

export default function Category({ loaderData }: Route.ComponentProps) {
  useReturnAnchor();
  const { category } = loaderData;
  const stateKey = `${category.slug}|${loaderData.query}`;
  const [materials, setMaterials] = useState<CategoryMaterial[]>(loaderData.materials);
  const [nextCursor, setNextCursor] = useState<string | null>(loaderData.nextCursor);
  const [pageError, setPageError] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const stateKeyRef = useRef(stateKey);
  stateKeyRef.current = stateKey;
  const requestedCursorRef = useRef<string | null>(null);
  const seenCursorsRef = useRef(new Set<string>());
  const contentCategory = resolveContentCategoryId(category.id, category.name) ?? category.id;
  const searchPlaceholder = CATEGORY_SEARCH_PLACEHOLDERS[contentCategory] ??
    "Փնտրել այս թեմայում…";
  const navigation = useNavigation();
  const isRefreshing = navigation.state === "loading" &&
    navigation.location?.pathname === sectionPath(category);
  useEffect(() => {
    abortRef.current?.abort();
    setMaterials(loaderData.materials);
    setNextCursor(loaderData.nextCursor);
    setPageError(false);
    setIsLoadingMore(false);
    requestedCursorRef.current = null;
    seenCursorsRef.current = new Set();
  }, [loaderData.materials, loaderData.nextCursor, stateKey]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    writeNavigationCache("topic-feed", loaderData.navigationCacheKey, loaderData.navigationCacheScope, {
      ...loaderData,
      materials,
      nextCursor,
    });
  }, [loaderData, materials, nextCursor]);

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
    const search = new URLSearchParams({ cursor: nextCursor });
    if (loaderData.query) search.set("q", loaderData.query);
    void fetch(`/api/categories/${category.slug}/posts?${search}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Page request failed: ${response.status}`);
        return await response.json() as { materials: CategoryMaterial[]; nextCursor: string | null };
      })
      .then((data) => {
        if (requestedKey !== stateKeyRef.current || controller.signal.aborted) return;
        setMaterials((current) => {
          const byId = new Map(current.map((material) => [material.id, material]));
          for (const material of data.materials) if (material.id !== loaderData.intro?.id) byId.set(material.id, material);
          return [...byId.values()];
        });
        setNextCursor(data.nextCursor && data.nextCursor !== requestedCursorRef.current ? data.nextCursor : null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        seenCursorsRef.current.delete(nextCursor);
        setPageError(true);
      })
      .finally(() => {
        if (abortRef.current === controller) abortRef.current = null;
        if (!controller.signal.aborted) setIsLoadingMore(false);
      });
  }, [category.slug, isLoadingMore, loaderData.query, nextCursor, stateKey]);

  // Searching inside a section finds among the section's own items: the page scrolls to the first
  // match and lights it up (psalms by their number on the phone, words through the library's search),
  // and only when nothing here matches offers the whole library.
  type Hit = SearchMaterial;
  const [found, setFound] = useState<{ query: string; ids: string[]; hits: Record<string, Hit>; index: number } | null>(null);
  const [finding, setFinding] = useState(false);
  const isPsalms = contentCategory === "category_psalms";
  const hrefOf = useCallback((material: CategoryMaterial) =>
    materialPath(material.id, contentCategory, { psalm: isPsalms ? psalmNumber(material) : null, title: material.title }), [contentCategory, isPsalms]);
  const searchAbort = useRef<AbortController | null>(null);
  const [findError, setFindError] = useState<string | null>(null);
  const lastFind = useRef("");
  const findInSection = useCallback(async (query: string) => {
    searchAbort.current?.abort();
    const controller = new AbortController();
    searchAbort.current = controller;
    lastFind.current = query;
    setFindError(null);
    setFound(null);
    setFinding(Boolean(query));
    if (!query) return;
    let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, 60_000);
    const readPage = async (url: string) => {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`Search request failed: ${response.status}`);
      const data = await response.json() as { materials: CategoryMaterial[]; nextCursor?: string | null };
      if (!Array.isArray(data.materials)) throw new Error("Invalid search response");
      return data;
    };
    try {
      let ids: string[] = [];
      const hits: Record<string, Hit> = {};
      const wantedPsalm = isPsalms && /^\d{1,3}$/u.test(query) ? Number(query) : null;
      const localPsalm = wantedPsalm ? materials.find((material) => psalmNumber(material) === wantedPsalm) : null;
      if (localPsalm) {
        ids = [localPsalm.id];
      } else {
        // Բաժնի ամբողջ բովանդակությունը ներբեռնելու փոխարեն՝ միայն համընկնումները։
        const seenSearch = new Set<string>();
        let next: string | null = null;
        do {
          const parameters = new URLSearchParams({ category: category.id, q: wantedPsalm ? `Սաղմոս ${wantedPsalm}` : query });
          if (next) parameters.set("cursor", next);
          const data = await readPage(`/api/search-page?${parameters}`);
          for (const material of data.materials) if (material.id !== loaderData.intro?.id && !hits[material.id] && (!wantedPsalm || psalmNumber(material) === wantedPsalm)) {
            ids.push(material.id); hits[material.id] = material as SearchMaterial;
          }
          next = data.nextCursor ?? null;
          if (next && seenSearch.has(next)) throw new Error("Repeated search cursor");
          if (next) seenSearch.add(next);
        } while (next);
      }
      if (controller.signal.aborted || searchAbort.current !== controller) return;
      setFound({ query, ids, hits, index: 0 });
    } catch {
      if ((timedOut || !controller.signal.aborted) && searchAbort.current === controller) {
        setFindError("Որոնումը չհաջողվեց։ Կրկին փորձեք։");
      }
    } finally {
      window.clearTimeout(timeout);
      if (searchAbort.current === controller) setFinding(false);
    }
  }, [category.id, isPsalms, loaderData.intro?.id, materials]);

  // A found item opened from here: the words light up on its page (not a psalm's number).
  useRememberFind(found?.ids.length && !/^\d+$/u.test(found.query) ? found.query : "");

  // Another section starts clean: no earlier search in its field, nothing found yet.
  useEffect(() => {
    setFound(null); setFinding(false); setFindError(null);
    return () => { searchAbort.current?.abort(); searchAbort.current = null; };
  }, [category.id]);

  // A link from elsewhere (/psalms?find=5) finds on arrival.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("find");
    if (wanted && !searchValidation(wanted, isPsalms)) void findInSection(wanted);
    // Once per arrival on the section.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category.id]);

  // Light up the matches and bring the current one to the middle of the screen.
  useEffect(() => {
    const list = document.querySelector('[aria-labelledby="category-materials-title"]');
    list?.querySelectorAll("[data-found]").forEach((element) => element.removeAttribute("data-found"));
    list?.removeAttribute("data-finding");
    if (!found?.ids.length) return;
    const wanted = new Set(found.ids.map((id) => materials.find((material) => material.id === id)).filter(Boolean).map((material) => hrefOf(material as CategoryMaterial)));
    const links = [...(list?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? [])].filter((link) => wanted.has(new URL(link.href).pathname));
    links.forEach((link) => link.setAttribute("data-found", "true"));
    // Գտնվածները պայծառ են, մնացածը՝ մեղմացված (CSS՝ [data-finding])։
    if (links.length) list?.setAttribute("data-finding", "");
    const currentId = found.ids[found.index % found.ids.length];
    const currentMaterial = materials.find((material) => material.id === currentId);
    const current = links.find((link) => currentMaterial && new URL(link.href).pathname === hrefOf(currentMaterial)) ?? links[0];
    if (!current) return;
    current.setAttribute("data-found", "current");
    current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    current.focus({ preventScroll: true });
  }, [found, hrefOf, materials]);

  return (
    <PageShell>
      <SiteNav />
      <SectionHeader
        key={category.id}
        backTo="/"
        backLabel="Բաժիններ"
        imageSrc={getCategoryImage(category.id, category.name)}
        title={category.name}
        query={loaderData.query}
        searchAction={sectionPath(category)}
        searchCategoryId={category.id}
        searchLabel={`${category.name} բաժնում որոնում`}
        searchPlaceholder={searchPlaceholder}
        onSearch={(query) => void findInSection(query)}
      />

      {/* Վերջին կարդացածը/լսածը այս բաժնում («Օրվա ընթերցումները» չեն հիշվում)։ */}
      <ContinueCard className="mb-3" section={sectionOfPath(sectionPath(category))} />

      {findError ? <div role="alert" className="mb-3 rounded-control border border-edge p-3 text-sm">
        <p>{findError}</p>
        <button type="button" className="min-h-11 text-gold-bright" onClick={() => void findInSection(lastFind.current)}>Կրկին փորձել</button>
      </div> : null}
      {finding || found ? (() => {
        const count = found?.ids.length ?? 0;
        const position = count ? (found!.index % count + count) % count : 0;
        const currentId = count ? found!.ids[position] : null;
        const current = currentId ? materials.find((material) => material.id === currentId) ?? found?.hits[currentId] : null;
        const hit = currentId ? found?.hits[currentId] : null;
        const step = (delta: number) => found && setFound({ ...found, index: found.index + delta });
        const label = current ? (isPsalms && psalmNumber(current) ? `Սաղմոս ${psalmNumber(current)}` : current.title) : "";
        const target = current ? hrefOf(current) : null;
        // A quiet bar at the bottom: it rises in, stays one tap away however far the page scrolls,
        // steps through the matches, and opens the match when tapped. It hides while the menu is open.
        return (
          <div className="find-bar card-bar text-ink fixed inset-x-3 bottom-[calc(var(--tg-inset-bottom,0px)+86px)] z-40 mx-auto flex max-w-[520px] items-center gap-1.5 overflow-hidden rounded-card py-2 pr-2 pl-3" role="status" aria-live="polite">
            {finding ? (
              <span className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-[13px] text-muted"><LoaderCircle className="animate-search-spin shrink-0 text-gold" aria-hidden="true" size={15} /> Փնտրում եմ այս բաժնում…</span>
            ) : target ? (
              <Link className="group grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0.5 rounded-control px-1 py-1 text-inherit no-underline" to={target} aria-label={`Բացել՝ ${label}`}>
                <span className="flex min-w-0 items-center gap-1.5 text-[13px]">
                  <strong className="min-w-0 truncate font-semibold text-gold-bright">{label}</strong>
                  {count > 1 ? <span className="shrink-0 text-[11.5px] text-faint tabular-nums">{position + 1} / {count}</span> : null}
                  <ChevronRight className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" size={15} />
                </span>
                {hit?.searchHit || hit?.excerpt ? (
                  <span className="block min-w-0 truncate text-[12px] leading-[1.45] text-muted">
                    <SearchSnippet hit={hit.searchHit} excerpt={hit.excerpt?.replace(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}\\s*`, "u"), "")} />
                  </span>
                ) : null}
              </Link>
            ) : (
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 px-1 py-1 text-[13px]">
                <span className="text-ink">«{found?.query}» այս բաժնում չկա</span>
                <Link className="font-semibold text-gold-bright no-underline hover:underline" to={`/search?q=${encodeURIComponent(found?.query ?? "")}`}>Որոնել ամբողջ կայքում</Link>
              </span>
            )}
            {!finding && count > 1 ? (
              <>
                <button type="button" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-gold-bright hover:bg-subtle" onClick={() => step(-1)} aria-label="Նախորդը"><ChevronUp aria-hidden="true" size={17} /></button>
                <button type="button" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-gold-bright hover:bg-subtle" onClick={() => step(1)} aria-label="Հաջորդը"><ChevronDown aria-hidden="true" size={17} /></button>
              </>
            ) : null}
            {!finding ? <button type="button" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:bg-subtle hover:text-ink" onClick={() => void findInSection("")} aria-label="Փակել որոնումը"><X aria-hidden="true" size={16} /></button> : null}
          </div>
        );
      })() : null}

      {loaderData.query ? null : SECTION_INTROS[contentCategory]
        ? <div className="mb-4"><SectionIntro {...SECTION_INTROS[contentCategory]} /></div>
        : loaderData.intro ? <div className="mb-4"><TopicIntro material={loaderData.intro} /></div> : null}

      <section className="grid gap-[11px]" aria-labelledby="category-materials-title">
        <div className={sectionHeader}>
          <h2 className={sectionTitle} id="category-materials-title">
            {loaderData.query ? "Գտնված նյութեր" : "Նյութեր"}
          </h2>
          <span className={countBadge}>{loaderData.total ?? materials.length}</span>
        </div>

        {isRefreshing ? (
          <MaterialListSkeleton count={4} />
        ) : materials.length === 0 ? (
          loaderData.query ? (
            <EmptyState
              icon={<Search aria-hidden="true" size={28} strokeWidth={1.6} />}
              title={`«${loaderData.query}» բառով նյութ չկա`}
            >
              <p>Այս բաժնում չգտնվեց։ Որոնե՞լ ամբողջ կայքում։</p>
              <span className="mt-[9px] flex flex-wrap gap-2">
                <Link
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-4 text-[12.5px] font-bold text-[#2a1708] no-underline"
                  to={`/search?q=${encodeURIComponent(loaderData.query)}`}
                >
                  Որոնել ամբողջ կայքում
                </Link>
                <Link
                  className="inline-flex min-h-10 items-center rounded-control border border-edge px-4 text-[12.5px] font-bold text-gold-bright no-underline"
                  to={sectionPath(category)}
                >
                  Ցույց տալ բաժնի բոլոր նյութերը
                </Link>
              </span>
            </EmptyState>
          ) : (
            <EmptyState><p>Այս բաժնում դեռ հրապարակված նյութ չկա։</p></EmptyState>
          )
        ) : (
          <GroupedMaterials
            kind={loaderData.query ? null : resolveContentCategoryId(category.id, category.name)}
            canSave={loaderData.canSave}
            layout={loaderData.query ? "default" : categoryLayout(category)}
            materials={materials}
            savedMaterialIds={loaderData.savedMaterialIds}
            highlightQuery={loaderData.highlightQuery}
            quizAnswers={loaderData.quizAnswers}
            category={category.name}
          />
        )}
        {!isRefreshing && materials.length > 0 ? (
          <InfiniteLoadControls
            hasMore={Boolean(nextCursor)}
            isLoading={isLoadingMore}
            hasError={pageError}
            onLoadMore={loadMore}
          />
        ) : null}
        {loaderData.moreLinks.length ? (
          <details className="group mt-4">
            <summary className="paper-card flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span>Բաժնի բոլոր նյութերը</span>
              <span className="shrink-0 text-[12.5px] font-normal text-muted">{loaderData.moreLinks.length} <span className="inline-block transition-transform group-open:rotate-90">›</span></span>
            </summary>
            <ul className="paper-card m-0 mt-2 grid list-none gap-1 p-3 text-[14px] min-[560px]:grid-cols-2">
              {loaderData.moreLinks.map((link) => <li key={link.path}><a className="block rounded-control px-2 py-1.5 text-ink no-underline hover:bg-subtle" href={link.path}>{link.title}</a></li>)}
            </ul>
          </details>
        ) : null}
      </section>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} notFoundTitle="Բաժինը չի գտնվել" />;
}

// Ինչ է անում այս ֆայլը. բաժնի էջը (ցուցակ, ընթերցում, գտածների գոտի)՝ տվյալների բեռնումն ու տեսքը։
