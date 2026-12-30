import { Bookmark, ChevronLeft, ChevronRight, Paintbrush, Tag, TriangleAlert } from "lucide-react";
import { hasRememberedFind, useFindFlash } from "../utils/find-flash";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigation } from "react-router";

import type { Route } from "./+types/material";
import { MaterialMediaGallery, PsalmNavContext } from "../components/material-media";
import {
  FormattedTelegramText,
  TelegramRichMessage,
  TelegramLocationCard,
  TelegramPollCard,
  TimestampSeekContext,
  TelegramUnsupportedCard,
} from "../components/telegram-content";
import { leadingTitleLength, psalmBodyText, skipPsalmLabel, splitClergyByline } from "../utils/material-title";
import { ShareButton } from "../components/share-button";
import { VideoShareButton } from "../components/video-share-button";
import { videoQuestions } from "../utils/video-moments";
import { ReminderButton } from "../components/reminder-button";
import { PsalmReadAlong } from "../components/psalm-read-along";
import { ReadMark, readKindFor } from "../components/read-mark";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { useSavedMaterials } from "../hooks/use-saved-materials";
import { isBridgeSearchHit, parseMaterialId, resolveContentCategoryId, type BridgeSearchHit } from "../../shared/telegram-bridge-contract";
import { sectionInfo } from "../utils/sections";
import { isPsalmPagePath, sectionPath } from "../utils/material-path";
import { loadMaterialPage, resolveMaterialId, type MaterialPersonal } from "../data/material-page.server";
import { fetchPersonal } from "../utils/personal-data";
import { navigationScope, readNavigationCache, writeNavigationCache } from "../utils/navigation-cache";
import { SITE_IMAGE, SITE_NAME, SITE_URL, absoluteUrl, breadcrumbJsonLd, describe, mediaJsonLd, cardImage, materialSeoTitle, materialHeading, sectionImage, seoMeta } from "../utils/seo";
import { RouteErrorPage } from "../components/error-page";
import { PrayerLayoutView } from "../components/prayer-layout-view";
import { prayerParagraphs, seedLayout } from "../utils/prayer-layout";
import { withoutLeadingTitle } from "../utils/story-layout";

// Խմբագիրը պետք է միայն ադմինին. ընթերցողի էջը այն չի բեռնում։
const PrayerLayoutEditor = lazy(() => import("../components/prayer-layout-editor").then((module) => ({ default: module.PrayerLayoutEditor })));

export async function loader({ params, request }: Route.LoaderArgs) {
  return loadMaterialPage(await resolveMaterialId(params), request);
}

/**
 * Կայքի ներսում նավարկելիս էջի տվյալները ընդհանուր են (cache-ից), իսկ ընթերցողի անձնականը
 * (պահածներ, նշումներ…) բերվում է զուգահեռ (utils/personal-data.ts)։ Առաջին բացմանը՝ սերվերի HTML-ը։
 */
/** Էկրանին արդեն ցույց տրված նյութի հասցեն (revalidate-ը նավարկությունից տարբերելու համար)։ */
let shownPath = "";

export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  // Էջի ընդհանուր տվյալը (առանց անձնականի) 5 րոպե պահվում է հեռախոսի հիշողությունում. նույն սաղմոսը
  // կրկին բացելիս սերվերին չի դիմում։ Անձնականը միշտ թարմ է (մատը դիպչելիս արդեն սկսված, personal-data.ts)։
  // Նույն էջի նորից բեռնումը (revalidate՝ ադմինի ձևավորում, պահում…) միշտ սերվերից է։
  const revalidating = new URL(request.url).pathname === shownPath;
  const cached = revalidating ? null : readNavigationCache<Awaited<ReturnType<typeof serverLoader>>>("material-page", request.url);
  const [data, personal] = await Promise.all([
    cached ?? serverLoader().then((fresh) => { writeNavigationCache("material-page", request.url, navigationScope(), fresh); return fresh; }),
    fetchPersonal<MaterialPersonal>("material", new URL(request.url).pathname),
  ]);
  return personal ? { ...data, ...personal } : data;
}

export function meta({ loaderData }: Route.MetaArgs) {
  // Without data the error boundary renders its own title and noindex.
  if (!loaderData) return [];
  const { material } = loaderData;
  const path = loaderData.canonicalPath;
  // One look everywhere a link is shared: the material's drawn card (scripts/og-cards.ts); else its
  // own picture, else the section's.
  const picture = cardImage(loaderData.origin, path, material.editedAt ?? material.publishedAt)
    ?? material.media.find((asset) => asset.kind === "photo")?.url ?? material.media.find((asset) => asset.kind === "video" && asset.thumbnailUrl)?.thumbnailUrl
    ?? `${loaderData.origin}${sectionImage(material.categoryId, material.categoryName) ?? "/og-image.png?v=4"}`;
  const description = describe(material.contentText || material.captionText, `${material.title.replace(/[։.:]+\s*$/u, "")}՝ ${material.categoryName}, Հայ Առաքելական Սուրբ Եկեղեցու հոգևոր գրադարան։`, material.title);
  const categoryPath = sectionPath({ id: material.categoryId, name: material.categoryName, slug: material.categorySlug });
  return seoMeta({
    title: materialSeoTitle(material.title, material.contentText || material.captionText, material.categoryName, path),
    description,
    path,
    origin: loaderData.origin,
    image: picture,
    type: "article",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: materialHeading(material.title, material.contentText || material.captionText, material.categoryName).slice(0, 110),
        description,
        inLanguage: "hy",
        url: absoluteUrl(path),
        mainEntityOfPage: absoluteUrl(path),
        image: picture ? absoluteUrl(picture) : SITE_IMAGE,
        datePublished: material.publishedAt ?? undefined,
        dateModified: material.editedAt ?? material.publishedAt ?? undefined,
        articleSection: material.categoryName,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/` },
        publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` } },
      },
      breadcrumbJsonLd([{ name: SITE_NAME, path: "/" }, { name: material.categoryName, path: categoryPath }, { name: material.title, path }]),
      ...mediaJsonLd(material, material.media, description),
    ],
  });
}

const actionTile = "action-tile flex min-h-[64px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-button px-1 text-[0.7188rem] font-bold no-underline transition-[transform,translate,scale,background,box-shadow] duration-150 active:scale-[.96] disabled:opacity-60";

export default function MaterialPage({ loaderData }: Route.ComponentProps) {
  const { material } = loaderData;
  const { isSaving, savedIds, setSaved } = useSavedMaterials(loaderData.savedIds);
  const isSaved = savedIds.has(material.id);
  const toggleSaved = useCallback(() => setSaved(material.id, !isSaved), [isSaved, material.id, setSaved]);
  const location = useLocation();
  const navigation = useNavigation();
  useEffect(() => { shownPath = location.pathname; return () => { shownPath = ""; }; }, [location.pathname]);
  // Հաջորդ/նախորդ սաղմոսը բեռնվելիս ամբողջ էջը չի փոխվում. միայն տեքստը թեթև մարում է, մինչև նորը գա։
  const psalmSwitching = navigation.state === "loading" && navigation.location.pathname !== location.pathname
    && isPsalmPagePath(location.pathname) && isPsalmPagePath(navigation.location.pathname);
  // Opened from a search whose words light up (useFindFlash): the old block highlight would redraw
  // the text after a few seconds (a psalm switches back to its verse layout), so it is left out.
  const flashing = useMemo(() => hasRememberedFind(location.pathname), [location.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const stateHit = !flashing && isBridgeSearchHit((location.state as { searchHit?: unknown } | null)?.searchHit)
    ? (location.state as { searchHit: BridgeSearchHit }).searchHit
    : undefined;
  const [activeHit, setActiveHit] = useState(stateHit);
  // Opened from a search: the words searched for light up in the text and fade.
  useFindFlash(location.pathname, "main article");
  // Prayers open with a bird-letter initial, as in old manuscripts.
  const contentCategory = resolveContentCategoryId(null, material.categoryName);
  const isPrayer = contentCategory === "category_prayers";
  const isPsalm = contentCategory === "category_psalms";
  // Prayers and psalms read in a prayer-book face, saints' lives and readings in a book serif;
  // teaching notes and questions keep the interface face.
  const readingClass = sectionInfo(contentCategory)?.reading ?? "";
  // The header already shows the title, so don't repeat it as the first line of the text.
  const textTitleLength = skipPsalmLabel(material.formattedText.text, leadingTitleLength(material.formattedText.text, material.title));
  // A psalm's superscription ("Սաղմոս Դաւթի, երբ…") is its first line; it stands apart from the verses.
  const superscriptionEnd = (() => {
    if (!isPsalm) return -1;
    const text = material.formattedText.text;
    let start = textTitleLength;
    while (start < text.length && /\s/u.test(text[start])) start += 1;
    const end = text.indexOf("\n", start);
    return end > start && end - start < 220 && /^\(?սաղմոս/iu.test(text.slice(start, end)) ? end : -1;
  })();
  // The verses begin after the blank lines that follow the superscription.
  let versesStart = superscriptionEnd + 1;
  while (superscriptionEnd > 0 && versesStart < material.formattedText.text.length && /\s/u.test(material.formattedText.text[versesStart])) versesStart += 1;
  const captionTitleLength = leadingTitleLength(material.formattedCaption.text, material.title);
  // Տեսանյութի քարոզիչը՝ վերնագրի տակ. տեքստի քարտում մնում է միայն մնացածը (հարցեր, մեջբերում)։
  const isVideo = !material.richContent && material.media.some((asset) => asset.kind === "video");
  const textByline = isVideo ? splitClergyByline(material.formattedText) : null;
  const captionByline = isVideo && !material.formattedText.text ? splitClergyByline(material.formattedCaption) : null;
  const preacher = (textByline ?? captionByline)?.name;
  const textEnd = textByline?.bodyEnd ?? material.formattedText.text.length;
  const captionEnd = captionByline?.bodyEnd ?? material.formattedCaption.text.length;
  const questions = isVideo ? videoQuestions(material.formattedText.text.trim() ? material.formattedText.text.slice(0, textEnd) : material.formattedCaption.text.slice(0, captionEnd)) : [];
  // Psalms always read verse by verse, whatever formatting Telegram gave the post (plain text, a
  // caption under the recording, or rich text): the text is laid out by the psalm standard.
  const psalmText = psalmBodyText(material);
  const psalmView = isPsalm && psalmText.trim().length > 0 && !activeHit;
  // Ձայնագրություն ունեցող ցանկացած այլ նյութ (օր.՝ աղոթք). տեքստը տող առ տող հետևում է ձայնին։
  const hasAudio = material.media.some((asset) => asset.url && (asset.kind === "audio" || asset.kind === "voice"));
  const plainText = !material.richContent ? material.formattedText.text.slice(textTitleLength).trim() : "";
  const linesView = !isPsalm && hasAudio && plainText.length > 0 && !activeHit;
  // Ադմինի ձևավորած աղոթքը Telegram-ի տեքստի փոխարեն։
  const layout = isPrayer ? loaderData.layout : null;
  const [layoutOpen, setLayoutOpen] = useState(false);
  // Նկարով կիսվելու տեքստը. աղոթքը՝ միայն բուն աղոթքը (առանց նկարագրության), սաղմոսը՝ համարները։
  // Երկար նյութերը (վարքեր, ուսուցումներ) նկարով չեն կիսվում։
  // Վերնագիրը նկարում առանձին է, դրա համար տեքստից հանվում է (ձևավորման «վերնագիր» պարբերությունները
  // և սկզբի տողը, որը կրկնում է վերնագիրը)։
  const storyText = withoutLeadingTitle(layout
    ? prayerParagraphs(layout).filter((paragraph) => paragraph.kind === "text").map((paragraph) => paragraph.text.trim()).filter(Boolean).join("\n")
      || layout.paragraphs.filter((paragraph) => paragraph.kind === "text").map((paragraph) => paragraph.text.trim()).filter(Boolean).join("\n")
    : isPsalm ? psalmText.trim() : (material.richContent ? material.contentText ?? "" : plainText).trim(), material.title);
  // Սաղմոսի նկարի վերնագիրը՝ միայն «Սաղմոս» և նրա համարը։
  const psalmNumber = isPsalm ? (/\/psalms\/(\d+)/u.exec(loaderData.canonicalPath)?.[1] ?? /(\d+)/u.exec(material.title)?.[1]) : undefined;
  const storyTitle = psalmNumber ? `Սաղմոս ${psalmNumber}` : material.title;
  const story = useMemo(
    () => storyText && (isPrayer || isPsalm || storyText.length <= 1_200)
      ? { title: storyTitle, text: storyText, path: loaderData.canonicalPath, ornate: isPrayer }
      : null,
    [isPrayer, isPsalm, loaderData.canonicalPath, storyTitle, storyText],
  );

  useEffect(() => {
    setActiveHit(stateHit);
    if (!stateHit?.blockId) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(`telegram-${stateHit.blockId}`);
      if (!target) return;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    });
    const timeout = window.setTimeout(() => setActiveHit(undefined), 6_000);
    return () => { cancelAnimationFrame(frame); clearTimeout(timeout); };
  }, [stateHit]);

  return (
    <PageShell>
      <SiteNav />
      <PageHeader showSearch={false}
        backTo={sectionPath({ id: material.categoryId, name: material.categoryName, slug: material.categorySlug })}
        backLabel={material.categoryName}
        title={materialHeading(material.title, material.contentText || material.captionText, material.categoryName)}
      >
        {preacher ? (
          <p className="m-0 flex max-w-full items-center justify-center gap-3 text-[0.9375rem] leading-[1.4375rem] text-gold-bright min-[960px]:text-[1.0625rem] min-[960px]:leading-[1.625rem]">
            <span className="h-px w-7 min-w-2 bg-gold" aria-hidden="true" />
            <span className="shrink-0 max-w-[85%] text-balance">{preacher}</span>
            <span className="h-px w-7 min-w-2 bg-gold" aria-hidden="true" />
          </p>
        ) : null}
      </PageHeader>
      <PsalmNavContext.Provider value={loaderData.psalm ? { previous: loaderData.psalm.previous, next: loaderData.psalm.next } : null}>
      <TimestampSeekContext.Provider value={material.media.some((asset) => asset.url && ["video", "animation", "audio", "voice"].includes(asset.kind))}>
      <article className={`reading-column mt-3 grid gap-4 transition-opacity duration-200 min-[560px]:mt-4 ${psalmSwitching ? "opacity-50" : ""} ${readingClass}`} aria-busy={psalmSwitching || undefined} data-highlight-material={material.id} data-highlight-title={material.title} data-highlight-path={loaderData.canonicalPath} data-section-name={material.categoryName} data-story-kind={isPrayer ? "prayer" : isPsalm ? "psalm" : undefined} data-story-title={storyTitle}>
        {isPrayer && loaderData.canLayout ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {loaderData.layoutStale ? <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-muted"><TriangleAlert className="text-gold" size={15} aria-hidden="true" /> Telegram-ում տեքստը փոխվել է</span> : null}
            <button className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border border-edge bg-subtle px-3 text-[0.75rem] font-bold text-gold-bright" type="button" onClick={() => setLayoutOpen(true)}>
              <Paintbrush size={15} aria-hidden="true" /> Ձևավորել
            </button>
          </div>
        ) : null}
        {layoutOpen ? (
          <Suspense fallback={null}>
            <PrayerLayoutEditor
              materialId={material.id}
              start={layout ?? seedLayout(material)}
              seed={seedLayout(material)}
              saved={Boolean(layout)}
              stale={loaderData.layoutStale}
              hasAudio={hasAudio}
              onClose={() => setLayoutOpen(false)}
            />
          </Suspense>
        ) : null}
        {psalmView ? <MaterialMediaGallery media={material.media} /> : !layout && material.richContent && material.media.some((asset) => asset.attached) ? <MaterialMediaGallery media={material.media.filter((asset) => asset.attached)} /> : null}
        {psalmView ? null : layout ? <MaterialMediaGallery media={material.media} /> : material.richContent ? <TelegramRichMessage value={material.richContent} media={material.media} hit={activeHit} title={material.title} ornateInitial={isPrayer} /> : <MaterialMediaGallery media={material.media} />}

        {material.poll ? <TelegramPollCard poll={material.poll} telegramUrl={material.telegramUrl} title={material.title} materialId={material.id} votes={loaderData.pollVotes} canVote={loaderData.canSave} /> : null}
        {material.location ? <TelegramLocationCard location={material.location} /> : null}
        {material.contentType === "unsupported" ? <TelegramUnsupportedCard type={material.unsupportedType} telegramUrl={material.telegramUrl} /> : null}

        {material.tags.length > 0 ? (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Պիտակներ">
            {material.tags.map((tag) => (
              <li className="inline-flex items-center gap-1 rounded-full border border-edge bg-subtle px-2.5 py-1 text-[0.6875rem] text-muted" key={tag}>
                <Tag aria-hidden="true" size={12} /> {tag}
              </li>
            ))}
          </ul>
        ) : null}

        {layout ? (
          <PrayerLayoutView layout={layout} />
        ) : linesView ? (
          <div className="reading-body paper-panel px-4 py-5 text-[length:var(--reading-size)] leading-[1.9] text-ink shadow-card min-[560px]:px-7 min-[560px]:py-7">
            <PsalmReadAlong
              key={material.id}
              text={plainText}
              numbered={false}
              materialId={material.id}
              timings={loaderData.psalmTimings}
              canMark={loaderData.canMarkPsalm}
              psalmPath={loaderData.canonicalPath}
              title={material.title}
              hasAudio
              canSave={loaderData.canSave}
            />
          </div>
        ) : psalmView ? (
          // Psalms follow their recording verse by verse.
          <div className="reading-body paper-panel px-4 py-5 text-[length:var(--reading-size)] leading-[1.9] text-ink shadow-card min-[560px]:px-7 min-[560px]:py-7">
            <PsalmReadAlong
              key={material.id}
              text={psalmText}
              materialId={material.id}
              timings={loaderData.psalmTimings}
              canMark={loaderData.canMarkPsalm}
              psalmPath={loaderData.canonicalPath}
              title={material.title}
              hasAudio={material.media.some((asset) => asset.url && (asset.kind === "audio" || asset.kind === "voice"))}
              canSave={loaderData.canSave}
              savedVerses={loaderData.savedVerses}
            />
          </div>
        ) : !material.richContent && textEnd > textTitleLength ? (
          <div className="reading-body paper-panel px-4 py-5 text-[length:var(--reading-size)] leading-[1.9] text-ink shadow-card min-[560px]:px-7 min-[560px]:py-7" id="telegram-formatted-text" tabIndex={activeHit?.blockId === "formatted-text" ? -1 : undefined}>
            {superscriptionEnd > 0 ? (
              <p className="psalm-superscription m-0 mb-3 border-b border-[rgb(217_181_111/32%)] pb-3 text-center">
                <FormattedTelegramText value={material.formattedText} from={textTitleLength} to={superscriptionEnd} hit={activeHit?.blockId === "formatted-text" ? activeHit : undefined} />
              </p>
            ) : null}
            <FormattedTelegramText value={material.formattedText} from={superscriptionEnd > 0 ? versesStart : textTitleLength} to={textEnd} ornateInitial={isPrayer} hit={activeHit?.blockId === "formatted-text" ? activeHit : undefined} />
          </div>
        ) : !material.richContent && !material.formattedText.text && captionEnd > captionTitleLength ? (
          <p className="reading-body m-0 paper-panel p-5 text-[length:var(--reading-size)] leading-[1.8] text-ink" id="telegram-formatted-caption" tabIndex={activeHit?.blockId === "formatted-caption" ? -1 : undefined}><FormattedTelegramText value={material.formattedCaption} from={captionTitleLength} to={captionEnd} hit={activeHit?.blockId === "formatted-caption" ? activeHit : undefined} /></p>
        ) : null}

        {loaderData.canSave && !material.poll ? <ReadMark materialId={material.id} kind={readKindFor(material.media)} marks={loaderData.readMarks} /> : null}

        {/* Գործողությունների գոտի (Telegram-ի կոճակը հանված է՝ կայքը առաջնային է)։ */}
        <div className="action-bar">
          {loaderData.canSave ? (
            <button className={actionTile} type="button" disabled={isSaving} onClick={toggleSaved} aria-pressed={isSaved} aria-label={isSaved ? "Հեռացնել Իմ անկյունից" : "Պահել Իմ անկյունում"}>
              <Bookmark aria-hidden="true" size={20} strokeWidth={1.9} fill={isSaved ? "currentColor" : "none"} />
              <span>{isSaved ? "Պահված է" : "Պահել"}</span>
            </button>
          ) : null}
          {loaderData.canSave ? (
            <ReminderButton className={actionTile} materialId={material.id} title={material.title} label path={location.pathname} />
          ) : null}
          {isVideo ? (
            <VideoShareButton className={actionTile} path={loaderData.canonicalPath} questions={questions} />
          ) : (
            <ShareButton
              className={actionTile}
              pageUrl={typeof window === "undefined" ? loaderData.canonicalPath : window.location.href}
              label
              story={story}
            />
          )}
        </div>
      </article>
      </TimestampSeekContext.Provider>
      </PsalmNavContext.Provider>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} notFoundTitle="Նյութը չի գտնվել" />;
}
