/**
 * Search and sharing metadata: one canonical address on apostolic.am, a description, Open Graph
 * and Twitter cards, and structured data (JSON-LD) Google uses for rich results. Staging and old
 * addresses are kept out of search by an X-Robots-Tag header (workers/app.ts).
 */
import { resolveContentCategoryId } from "../../shared/telegram-bridge-contract";
import { SECTIONS } from "./sections";

export const SITE_URL = "https://apostolic.am";
export const SITE_NAME = "Apostolic.am";
export const SITE_IMAGE = `${SITE_URL}/og-image.png?v=4`;
const ALTERNATE_NAMES = ["Apostolic", "apostolic.am", "Հոգևոր ժառանգություն", "Armenian Apostolic Church Library"];


/**
 * A section's link-preview picture (public/og, made by scripts/make-og-images.py): used for its
 * page and for materials without a picture of their own (psalms, prayers, questions).
 */
export function sectionImage(categoryId: string | null | undefined, categoryName?: string | null) {
  const id = resolveContentCategoryId(categoryId, categoryName);
  return id ? `/og/${SECTIONS[id].og}.jpg` : null;
}

/**
 * The generated link-preview picture of a material at a readable address (/og/card/psalms/25/8,
 * routes/og-card.ts), on `origin`; `version` changes when the text does, so previews refresh.
 */
export function cardImage(origin: string, path: string, version?: string | null) {
  // Every material of the library's sections and the places without a photo (scripts/og-cards.ts draws them).
  if (!/^\/(?:(?:psalms|pray|saints|gospel|daily|questions)\/\d{1,12}(?:\/\d{1,3})?|places\/[a-z0-9-]{1,80}-(?:day|night))$/u.test(path)) return null;
  return `${origin}/og/card${path}${version ? `?v=${encodeURIComponent(version.replace(/\D/gu, "").slice(0, 14))}` : ""}`;
}

export function absoluteUrl(path: string) {
  return /^https?:\/\//u.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * A description of at most ~160 characters, cut at a word: without the title repeated at the
 * start, the "(Սաղմոս 1)" label and verse numbers ("1 ", "4. ", "[19] ").
 */
export function describe(text: string | null | undefined, fallback: string, title = "") {
  let clean = (text ?? "").replace(/[\u200B-\u200D\uFEFF]/gu, "").replace(/\s+/gu, " ").trim();
  const head = title.replace(/[\u200B-\u200D\uFEFF]/gu, "").replace(/\s+/gu, " ").trim();
  if (head && clean.toLocaleLowerCase("hy").startsWith(head.toLocaleLowerCase("hy"))) clean = clean.slice(head.length).trim();
  clean = clean
    .replace(/\(\s*սաղմոս\s+\d{1,3}\s*\)/giu, " ")
    .replace(/\[\d{1,3}\]\s*/gu, "")
    .replace(/(^|[\s։.!?»])\d{1,3}\.?\s+(?=\p{L})/gu, "$1")
    .replace(/\s+/gu, " ")
    .trim();
  // Պահեստային տեքստն էլ է կտրվում (երկար հարցի վերնագիրը նկարագրությունը 220 նիշ էր դարձնում)։
  if (!clean) clean = fallback.replace(/\s+/gu, " ").trim();
  return cutAtWord(clean);
}

/** Նկարագրությունը մինչև 160 նիշ. կտրվում է նախադասության վերջում, իսկ եթե նախադասությունը երկար է՝ բառի վրա։ */
export function cutAtWord(text: string) {
  const clean = text.replace(/\s+/gu, " ").trim();
  if (clean.length <= 160) return clean;
  const sentence = clean.slice(0, 160).match(/^.{70,}[։!?](?=\s|$)/u)?.[0];
  return sentence ?? `${clean.slice(0, 157).replace(/[\s,՝․.]+\S*$/u, "")}…`;
}

/**
 * Էջի վերնագիրը որոնման արդյունքի համար՝ մինչև 65 նիշ. նախ ամբողջը («… — բաժին | կայք»), հետո
 * առանց կայքի անվան, վերջում՝ բառի վրա կտրած։
 */
export function pageTitle(main: string, section: string) {
  const clean = main.replace(/\s+/gu, " ").trim();
  const full = `${clean} — ${section} | ${SITE_NAME}`;
  if (full.length <= 65) return full;
  const short = `${clean} — ${section}`;
  if (short.length <= 65) return short;
  return `${clean.slice(0, 64 - section.length - 3).replace(/\s+\S*$/u, "")}… — ${section}`;
}

/** Վերնագրում բացահայտ նշված անունը պահում ենք, ընդհանուր վերնագիրը տարբերում ենք տեքստի սկզբով։ */
export function materialHeading(title: string, text: string | null | undefined, categoryName: string) {
  if (resolveContentCategoryId(null, categoryName) !== "category_prayers") return title;
  const named = title.length > 100 ? /«([^»]{2,60})»\s*(?:անուամբ|անվամբ|անունով)/u.exec(title)?.[1] : null;
  if (named) return named;
  if (/^աղ[օո]թք\s+[ա-ֆ\d]+$/iu.test(title.trim())) {
    const opening = describe(text, "", title);
    if (opening) return `${title}․ ${opening.slice(0, 65).replace(/\s+\S*$/u, "")}…`;
  }
  return title;
}

/** Սաղմոսի համարը որոնման վերնագրում պահվում է նաև նկարագրական անվան դեպքում։ */
export function materialSeoTitle(title: string, text: string | null | undefined, categoryName: string, path: string) {
  const heading = materialHeading(title, text, categoryName);
  const number = /^\/psalms\/(\d{1,3})$/u.exec(path)?.[1];
  return pageTitle(number ? `Սաղմոս ${number}․ ${heading.replace(/^սաղմոս\s+\d{1,3}\s*[․։.:—-]?\s*/iu, "")}`.replace(/[․\s]+$/u, "") : heading, categoryName);
}

export function seoMeta({ title, description, path, canonicalPath = path, image, type = "website", jsonLd = [], origin, index = true }: {
  title: string; description: string; path: string; image?: string | null; type?: "website" | "article"; jsonLd?: object[];
  /** Որոնիչի հիմնական էջը. կիսվելու հասցեն և նկարը շարունակում են պատկանել path-ին։ */
  canonicalPath?: string;
  /** false՝ էջը դեռ քիչ բան ունի, որոնման մեջ չի մտնում (հղումներով անցնում են)։ */
  index?: boolean;
  /** The address the page was opened on: previews (Telegram) follow og:url, so staging links stay on staging. */
  origin?: string;
}) {
  const url = origin && origin !== SITE_URL ? `${origin}${path}` : absoluteUrl(path);
  const picture = image ? absoluteUrl(image) : SITE_IMAGE;
  return [
    { title },
    { name: "description", content: description },
    { name: "robots", content: index ? "index, follow, max-image-preview:large" : "noindex, follow" },
    { tagName: "link", rel: "canonical", href: absoluteUrl(canonicalPath) },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "hy_AM" },
    { property: "og:type", content: type },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: picture },
    // Նկարված քարտերը 1200×630 JPEG են. չափը նշված լինելիս WhatsApp-ը դրանք մեծ է ցույց տալիս, առանց դրա՝ փոքր քառակուսի։
    ...(/\/og\/(?:card|vessels|churches|places)\//u.test(picture) ? [
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:type", content: "image/jpeg" },
    ] : []),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: picture },
    // Սեփական structured data չունեցող էջը («Մեր մասին», «Կապ») ստանում է գոնե իր ճանապարհը՝ Գլխավոր → էջ։
    ...(jsonLd.length || path === "/" ? jsonLd : [breadcrumbJsonLd([{ name: SITE_NAME, path: "/" }, { name: title.split(" — ")[0], path }])])
      .map((data) => ({ "script:ld+json": data })),
  ];
}

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: ALTERNATE_NAMES,
  url: `${SITE_URL}/`,
  inLanguage: "hy",
  description: "Հայ Առաքելական Սուրբ Եկեղեցու հոգևոր գրադարան՝ աղոթքներ, սաղմոսներ, սրբերի վարքեր, Ավետարանի ուսուցում և օրվա ընթերցումներ։",
};

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  alternateName: ALTERNATE_NAMES,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/icon-512.png?v=2`,
  description: "Անկախ թվային գրադարան՝ նվիրված Հայաստանյայց Առաքելական Սուրբ Եկեղեցու հոգևոր ժառանգությանը (Եկեղեցու պաշտոնական կայքը չէ)։",
  sameAs: ["https://t.me/armenian_apostolic_church", "https://t.me/armenian_apostolic_church_bot"],
};

/** Գլխավոր էջի հիմնական նկարը Google-ի համար. առանց սրա Google-ը ինքն էր ընտրում էջի մեծ նկարը։ */
export const homePageJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  url: `${SITE_URL}/`,
  primaryImageOfPage: { "@type": "ImageObject", url: `${SITE_URL}/dove-1200.jpg`, width: 1200, height: 1200 },
};

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: absoluteUrl(item.path) })),
  };
}

/** Never index these (personal or utility pages). */
export const NOINDEX = [{ name: "robots", content: "noindex, follow" }];

function isoDuration(seconds: number | null | undefined) {
  if (!seconds || seconds <= 0) return undefined;
  const minutes = Math.floor(seconds / 60);
  return `PT${minutes ? `${minutes}M` : ""}${Math.round(seconds % 60)}S`;
}

/** AudioObject / VideoObject for a material's recordings and videos. */
export function mediaJsonLd(material: { title: string; publishedAt: string | null }, media: Array<{ kind: string; url: string | null; thumbnailUrl: string | null; mimeType: string | null; duration: number | null; title: string | null }>, description: string) {
  return media.flatMap((asset) => {
    if (!asset.url) return [];
    if (asset.kind === "audio" || asset.kind === "voice") {
      return [{ "@context": "https://schema.org", "@type": "AudioObject", name: asset.title || material.title, description, contentUrl: absoluteUrl(asset.url), encodingFormat: asset.mimeType ?? "audio/mpeg", duration: isoDuration(asset.duration), inLanguage: "hy", uploadDate: material.publishedAt ?? undefined }];
    }
    if (asset.kind === "video" && asset.thumbnailUrl) {
      return [{ "@context": "https://schema.org", "@type": "VideoObject", name: asset.title || material.title, description, contentUrl: absoluteUrl(asset.url), thumbnailUrl: absoluteUrl(asset.thumbnailUrl), encodingFormat: asset.mimeType ?? "video/mp4", duration: isoDuration(asset.duration), inLanguage: "hy", uploadDate: material.publishedAt ?? undefined }];
    }
    return [];
  });
}

// Ինչ է անում այս ֆայլը. էջերի վերնագիրը, նկարագրությունը և հղման քարտը (Telegram, WhatsApp, որոնիչներ). կանչում են էջերի meta-ները։
