import { env } from "cloudflare:workers";
import { useEffect } from "react";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { Link, redirect } from "react-router";

import type { Route } from "./+types/verse";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { ShareButton } from "../components/share-button";
import { RouteErrorPage } from "../components/error-page";
import { getPublicMaterialDetail } from "../data/material-detail.server";
import { canonicalMaterialPath, resolveMaterialId } from "../data/material-page.server";
import { psalmBodyText } from "../utils/material-title";
import { ogCardVersion } from "../data/og-cards.server";
import { navigationScope, readNavigationCache, writeNavigationCache } from "../utils/navigation-cache";
import { verseView } from "../utils/psalm-verse-view";
import { psalmVerseList } from "../utils/psalm-verses";
import { NOINDEX, SITE_NAME, absoluteUrl, breadcrumbJsonLd, describe, cardImage, seoMeta } from "../utils/seo";
import { resolveContentCategoryId } from "../../shared/telegram-bridge-contract";

/** One psalm verse on its own page (/psalms/22/3): what the verse popup's "Կիսվել" shares. */
export async function loader({ params, request }: Route.LoaderArgs) {
  const number = /^\d{1,3}$/u.test(params.verse) ? Number(params.verse) : 0;
  const materialId = number > 0 ? await resolveMaterialId(params) : null;
  const material = materialId ? await getPublicMaterialDetail(env.DB, materialId, request.signal) : null;
  if (!material || resolveContentCategoryId(null, material.categoryName) !== "category_psalms") throw new Response("Not Found", { status: 404 });
  const verses = psalmVerseList(psalmBodyText(material));
  const psalmPath = canonicalMaterialPath(material);
  const view = verseView({ psalmPath, title: material.title, verses }, number);
  if (!view) throw new Response("Not Found", { status: 404 });
  const pathname = new URL(request.url).pathname.replace(/\.data$/u, "");
  if (decodeURIComponent(pathname) !== view.path) throw redirect(view.path, 301);
  return {
    origin: new URL(request.url).origin,
    version: ogCardVersion(material),
    psalmPath,
    title: material.title,
    categoryName: material.categoryName,
    // Ամբողջ սաղմոսը գալիս է մեկ անգամ, որ նախորդ և հաջորդ համարները բացվեն առանց սերվերի։
    verses,
    ...view,
  };
}

type VerseData = Awaited<ReturnType<typeof loader>>;
const CACHE = "psalm-verses";
/** Էկրանին արդեն ցույց տրված համարը (revalidate-ը նավարկությունից տարբերելու համար, ինչպես material.tsx-ում)։ */
let shownPath = "";

/** Նույն սաղմոսի մյուս համարը հավաքվում է արդեն բերած տեքստից (5 րոպե, navigation-cache), առանց ցանցի։ */
export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs): Promise<VerseData> {
  const { pathname } = new URL(request.url);
  const cut = pathname.lastIndexOf("/");
  const psalm = pathname === shownPath ? null : readNavigationCache<VerseData>(CACHE, pathname.slice(0, cut));
  const view = psalm ? verseView(psalm, Number(pathname.slice(cut + 1))) : null;
  if (psalm && view) return { ...psalm, ...view };
  return serverLoader();
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Համար — ${SITE_NAME}` }, ...NOINDEX];
  const description = describe(loaderData.text, loaderData.label);
  return seoMeta({
    title: `${loaderData.label} — ${SITE_NAME}`,
    description,
    path: loaderData.path,
    canonicalPath: loaderData.psalmPath,
    origin: loaderData.origin,
    image: cardImage(loaderData.origin, loaderData.path, loaderData.version),
    type: "article",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Quotation",
        text: loaderData.text,
        inLanguage: "hy",
        url: absoluteUrl(loaderData.path),
        isPartOf: { "@type": "CreativeWork", name: loaderData.title, url: absoluteUrl(loaderData.psalmPath) },
      },
      breadcrumbJsonLd([{ name: SITE_NAME, path: "/" }, { name: loaderData.categoryName, path: "/psalms" }, { name: loaderData.title, path: loaderData.psalmPath }, { name: loaderData.label, path: loaderData.path }]),
    ],
  });
}

const stepLink = "inline-flex min-h-11 items-center gap-1 rounded-button border border-edge bg-subtle px-3.5 text-[0.8125rem] font-bold text-ink no-underline";

export default function VersePage({ loaderData }: Route.ComponentProps) {
  const { label, text, psalmPath, verse, previous, next, title } = loaderData;
  useEffect(() => {
    shownPath = loaderData.path;
    // Հին պահված տվյալը (service worker) կարող է ցանկ չունենալ. այդ դեպքում համարները բերվում են սերվերից։
    if (loaderData.verses && !readNavigationCache(CACHE, psalmPath)) writeNavigationCache(CACHE, psalmPath, navigationScope(), loaderData);
    return () => { shownPath = ""; };
  }, [loaderData, psalmPath]);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader showSearch={false} backTo={psalmPath} backLabel={title} title={label} />
      <article className="reading-column prayer-text psalm-text mt-4 grid gap-4">
        <blockquote className="reading-body m-0 paper-panel px-5 py-8 text-center text-[length:calc(var(--reading-size)*1.2)] leading-[1.8] text-ink shadow-card min-[560px]:px-9 min-[560px]:py-10">
          <p className="m-0">«{text}»</p>
        </blockquote>
        {/* The reader goes on from this verse in the whole psalm. */}
        <Link className="flex min-h-12 items-center justify-center gap-2 rounded-button bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-4 font-sans text-[0.9375rem] font-bold text-[#2a1708] no-underline shadow-card" to={`${psalmPath}#${verse}`} prefetch="intent">
          <BookOpen aria-hidden="true" size={18} /> Կարդալ ամբողջ սաղմոսը
        </Link>
        <div className="flex items-center justify-between gap-2 font-sans">
          {previous ? <Link className={stepLink} to={`${psalmPath}/${previous}`} aria-label={`Նախորդ համարը՝ ${previous}`}><ChevronLeft aria-hidden="true" size={17} /> {previous}</Link> : <span />}
          <ShareButton className={stepLink} pageUrl={loaderData.path} label story={{ title: label, text: `«${text}»`, path: loaderData.path }} />
          {next ? <Link className={stepLink} to={`${psalmPath}/${next}`} aria-label={`Հաջորդ համարը՝ ${next}`}>{next} <ChevronRight aria-hidden="true" size={17} /></Link> : <span />}
        </div>
      </article>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} notFoundTitle="Համարը չի գտնվել" />;
}
