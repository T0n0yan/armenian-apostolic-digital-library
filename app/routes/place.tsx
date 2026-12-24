import { env } from "cloudflare:workers";
import mapCss from "maplibre-gl/dist/maplibre-gl.css?url";
import { RichText } from "../components/rich-text";
import { Box, Navigation, Pencil, ShieldCheck } from "lucide-react";
import { hasPublishedModel } from "../data/church-models.server";
import { useMemo, useState } from "react";
import { Link, useRouteLoaderData } from "react-router";

import type { Route } from "./+types/place";
import type { loader as rootLoader } from "../root";
import { RouteErrorPage } from "../components/error-page";
import { PageHeader, PageShell } from "../components/page-layout";
import { PhotoGallery } from "../components/photo-gallery";
import { PlaceEmptyNote } from "../components/place-empty-note";
import { FillPlaceButton, PlacesMap, VisitButton } from "../components/places-map";
import { usePlaceVisits } from "../utils/place-visits";
import { ShareButton } from "../components/share-button";
import { SiteNav } from "../components/site-nav";
import { getPlace, placePhotoSizes } from "../data/places.server";
import { ACTIVE_LABELS, directionLinks, PLACE_KINDS, placeHasContent, placeLocality, placeMediaUrl, placeThumbUrl } from "../utils/places";
import { MAP_ATTRIBUTION } from "../utils/map-style";
import { readAccess } from "../utils/place-answers";
import { formatClergy } from "../utils/clergy-titles";
import { absoluteUrl, breadcrumbJsonLd, describe, pageTitle, seoMeta } from "../utils/seo";

export const links: Route.LinksFunction = () => [{ rel: "stylesheet", href: mapCss }];

export async function loader({ params, request }: Route.LoaderArgs) {
  const place = await getPlace(env.DB, params.id, { publishedOnly: true });
  if (!place) throw new Response("Not found", { status: 404 });
  const bindings = env as unknown as { MEDIA: R2Bucket; IMAGES?: ImagesBinding };
  const photoSizes = await placePhotoSizes(env.DB, bindings.MEDIA, bindings.IMAGES, place.photos);
  return { place, photoSizes, origin: new URL(request.url).origin, has3d: await hasPublishedModel(env.DB, place.id) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Սրբավայր — Apostolic.am" }];
  const { place, origin, photoSizes } = loaderData;
  const cover = place.photos[0];
  // Հղման նախադիտումը՝ եկեղեցու առաջին նկարը, JPEG (WhatsApp-ը WebP-ն միշտ ցույց չի տալիս)։
  const coverSize = cover ? photoSizes[cover] : undefined;
  const kind = PLACE_KINDS[place.kind];
  const locality = placeLocality(place.region);
  // Նույն անունով շատ եկեղեցիներ կան («Սուրբ Աստվածածին»). բնակավայրը վերնագրում դրանք տարբերում է։
  const name = locality && !place.name.includes(locality) ? `${place.name}, ${locality}` : place.name;
  const where = place.region ? `${place.region}, Հայաստան` : "Հայաստան";
  // «Սուրբ Աստվածածին եկեղեցի՝ եկեղեցի» չգրելու համար տեսակը դրվում է միայն երբ անվան մեջ չկա։
  const kindWord = kind.toLocaleLowerCase("hy");
  const fallback = `${place.name}${place.name.toLocaleLowerCase("hy").includes(kindWord) ? "" : `՝ ${kindWord}`} (${where})։ Տեղը քարտեզի վրա և ճանապարհը։`;
  const description = describe(place.description, fallback);
  const path = `/places/${place.id}`;
  const tags = seoMeta({
    title: pageTitle(name, "Սրբավայրեր"),
    // Շատ կարճ պատմության («Պահպանվել են ավերակները։») առջև դրվում է անունն ու տեղը, որ նկարագրությունները չկրկնվեն։
    description: description.length < 70 && description !== fallback ? `${place.name}, ${where}։ ${description}` : description,
    path,
    origin,
    index: placeHasContent(place),
    ...(cover ? { image: `${origin}${placeThumbUrl(cover, 1200)}&f=jpg` } : {}),
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": place.kind === "church" ? "Church" : "PlaceOfWorship",
        name: place.name,
        url: absoluteUrl(path),
        ...(place.description.trim() ? { description } : {}),
        ...(place.photos.length ? { image: place.photos.slice(0, 5).map((key) => absoluteUrl(placeMediaUrl(key))) } : {}),
        geo: { "@type": "GeoCoordinates", latitude: place.latitude, longitude: place.longitude },
        address: { "@type": "PostalAddress", addressCountry: "AM", ...(place.region ? { addressRegion: place.region.split(",")[0].trim() } : {}), ...(locality ? { addressLocality: locality } : {}) },
        hasMap: `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`,
      },
      breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: "Սրբավայրեր", path: "/places" }, { name: place.name, path }]),
    ],
  });
  if (!cover) return tags;
  const width = coverSize ? Math.min(1200, coverSize.width) : 0;
  return [
    ...tags,
    { property: "og:image:type", content: "image/jpeg" },
    { property: "og:image:alt", content: place.name },
    ...(coverSize && width ? [
      { property: "og:image:width", content: String(width) },
      { property: "og:image:height", content: String(Math.round((coverSize.height * width) / coverSize.width)) },
    ] : []),
  ];
}

/** A YouTube link as an embeddable address (privacy-enhanced), or null for anything else. */
function youtubeEmbed(url: string) {
  const id = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/u.exec(url)?.[1];
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

const PHOTO_CLASS = "block rounded-card shadow-card";
/**
 * Նկարի տուփը։ Չափը հայտնի լինելիս բարձրությունը հաշվվում է նախապես (նույն սահմաններով՝ 56svh,
 * 440px, 84vw/560px լայնություն, ոչ ավելի քան բուն նկարը), որ նկարը բեռնվելիս էջը չցատկի։
 */
function photoBox(size: { width: number; height: number } | undefined) {
  if (!size) return { className: `${PHOTO_CLASS} h-auto max-h-[min(56svh,440px)] w-auto max-w-[min(84vw,560px)]` };
  const ratio = size.height / size.width;
  return {
    className: `${PHOTO_CLASS} w-auto`,
    width: size.width,
    height: size.height,
    style: { aspectRatio: `${size.width} / ${size.height}`, height: `min(56svh, 440px, calc(min(84vw, 560px) * ${ratio.toFixed(4)}), ${size.height}px)` },
  };
}

const panel = "text-column paper-panel grid gap-2.5 px-5 py-4 text-[0.9062rem] leading-[1.75] text-ink";
const heading = "m-0 font-noto text-[1.0625rem] font-semibold text-gold-bright";

/** One church or shrine: its photos, story, clergy, services, video and the way there. */
export default function PlacePage({ loaderData }: Route.ComponentProps) {
  const { place } = loaderData;
  const video = place.videoUrl.startsWith("places/") ? placeMediaUrl(place.videoUrl) : null;
  const embed = video ? null : youtubeEmbed(place.videoUrl);
  const { visited, toggle } = usePlaceVisits();
  const canManage = Boolean(useRouteLoaderData<typeof rootLoader>("root")?.adminPermissions.includes("places"));
  const [viewing, setViewing] = useState<number | null>(null);
  // One array per place, so the small map is drawn once and not again on every render.
  const pin = useMemo(() => [{ id: place.id, name: place.name, kind: place.kind, latitude: place.latitude, longitude: place.longitude, region: place.region, summary: "", icon: place.icon, cover: place.photos[0] ?? null, verified: place.verified }], [place]);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/places" backLabel="Սրբավայրեր" title={place.name}
        action={<ShareButton pageUrl={`/places/${place.id}`} className="grid size-10 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-gold-bright transition-colors hover:text-ink" />} />
      <p className="mt-1 mb-4 text-center text-[0.8125rem] text-muted">{PLACE_KINDS[place.kind]}{ACTIVE_LABELS[place.active] ? ` · ${ACTIVE_LABELS[place.active]}` : ""}{place.region ? ` · ${place.region}` : ""}</p>
      {place.verified ? (
        // Checked by the clergy: a gold seal under the title, instead of the «⚑ Ճշտել» note.
        <p className="mx-auto -mt-2 mb-4 flex w-fit items-center gap-2 rounded-full border border-[rgb(217_181_111/55%)] bg-[linear-gradient(135deg,rgb(226_194_126/22%),rgb(176_125_46/12%))] py-1.5 pr-3.5 pl-1.5 text-[0.8125rem] font-semibold text-gold-bright shadow-[0_6px_18px_rgb(150_100_30/18%)]">
          <span className="grid size-6 place-items-center rounded-full bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[#2a1708]"><ShieldCheck aria-hidden="true" size={14} strokeWidth={2.4} /></span>
          Հաստատված է հոգևորականի կողմից
        </p>
      ) : null}
      {/* Մեկ սյուն, որ ոչ մի մաս (քարտեզ, նկար) էջը չլայնացնի ու աջից պատին չկպցնի։ */}
      <article className="grid grid-cols-[minmax(0,1fr)] gap-4">
        {place.photos.length || video ? (
          // Ամեն նկար իր համամասնությամբ (չկտրված), բոլորը նույն բարձրությամբ։ Բոլորը բեռնվում են
          // միանգամից (WebP են, թեթև), որ թերթելիս ոչինչ չբեռնվի ու չցատկի։
          <div className={`-mx-1 flex snap-x snap-mandatory items-center gap-3 overflow-x-auto overscroll-x-contain scroll-px-1 px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${place.photos.length + (video ? 1 : 0) === 1 ? "justify-center" : "[justify-content:safe_center]"}`}>
            {place.photos.map((key, index) => (
              <button key={key} type="button" onClick={() => setViewing(index)} aria-label={`Բացել նկար ${index + 1}-ը`}
                className="relative shrink-0 cursor-zoom-in snap-center rounded-card border-0 bg-transparent p-0 [transform:translateZ(0)]">
                <img {...photoBox(loaderData.photoSizes[key])} src={placeThumbUrl(key, 1200)} alt={index === 0 ? place.name : ""} fetchPriority={index === 0 ? "high" : "auto"} decoding="async" draggable={false} />
                {index === 0 && place.photos.length > 1 ? <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/55 px-2.5 py-1 text-[0.75rem] font-semibold text-white">{place.photos.length} նկար</span> : null}
              </button>
            ))}
            {video ? <video className="block max-h-[min(56svh,440px)] max-w-[min(84vw,560px)] shrink-0 snap-center rounded-card bg-black shadow-card [transform:translateZ(0)]" src={video} controls preload="metadata" playsInline /> : null}
          </div>
        ) : null}
        <div className="mx-auto w-full max-w-[420px]"><VisitButton visited={visited.has(place.id)} onToggle={() => toggle(place.id)} /></div>
        <div className="mx-auto w-full max-w-[420px]"><FillPlaceButton placeId={place.id} /></div>
        {canManage ? (
          // Only the admin sees it: straight to this place's editor.
          <Link className="mx-auto flex min-h-11 w-full max-w-[420px] items-center justify-center gap-2 rounded-button border border-[rgb(217_181_111/45%)] bg-[rgb(217_181_111/10%)] px-4 text-[0.875rem] font-semibold text-gold-bright no-underline" to={`/admin/places/${place.id}`}>
            <Pencil aria-hidden="true" size={16} /> Խմբագրել (միայն ադմին)
          </Link>
        ) : null}
        {!place.verified ? (
          <p className="m-0 rounded-button border border-[rgb(217_181_111/35%)] bg-[rgb(217_181_111/10%)] px-4 py-2.5 text-[0.8125rem] text-muted">⚑ Ճշտել. տեղեկությունը ուղարկել են մեր ընթերցողները, և այն դեռ ստուգվում է հոգևորականների կողմից։</p>
        ) : null}
        {place.description ? <section className={panel}><h2 className={heading}>Պատմություն</h2><RichText text={place.description} /></section> : !placeHasContent(place) ? <PlaceEmptyNote panel={panel} heading={heading} /> : null}
        {place.liturgy || place.services ? (
          <section className={panel}>
            <h2 className={heading}>Արարողություններ</h2>
            {place.liturgy ? <p className="m-0 whitespace-pre-line"><strong className="font-semibold">Սուրբ Պատարագ՝ </strong>{place.liturgy}</p> : null}
            {place.services ? <p className="m-0 whitespace-pre-line"><strong className="font-semibold">Ժամերգություններ՝ </strong>{place.services}</p> : null}
          </section>
        ) : null}
        {place.clergy ? <section className={panel}><h2 className={heading}>Ծառայողներ</h2><p className="m-0 whitespace-pre-line">{formatClergy(place.clergy)}</p></section> : null}
        {place.openHours || place.accessibility ? (
          <section className={panel}>
            <h2 className={heading}>Այցելություն</h2>
            {place.openHours ? <p className="m-0 whitespace-pre-line"><strong className="font-semibold">Բաց է՝ </strong>{place.openHours}</p> : null}
            {/* Ամեն պատասխանը՝ իր նշանով և տողով (հին «Ճանապարհը՝ …» տողերն էլ)։ */}
            {readAccess(place.accessibility).map((line) => (
              <p key={`${line.label}${line.value}`} className="m-0 whitespace-pre-line"><span aria-hidden="true">{line.icon} </span><strong className="font-semibold">{line.label}՝ </strong>{line.value}</p>
            ))}
          </section>
        ) : null}
        {embed ? <iframe className="aspect-video w-full rounded-card border-0" src={embed} title={place.name} allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy" /> : null}
        {!video && !embed && place.videoUrl ? <a className="text-gold-bright" href={place.videoUrl} target="_blank" rel="noreferrer">Դիտել տեսանյութը →</a> : null}
        {loaderData.has3d ? (
          // 3D մոդել (եթե տերը հրապարակել է)՝ ներսից/դրսից, մասերը և «Վառել մոմ»։
          <Link className="flex min-h-12 items-center justify-center gap-2 rounded-button border border-[rgb(217_181_111/55%)] bg-[rgb(217_181_111/12%)] px-4 text-[0.9062rem] font-bold text-gold-bright no-underline" to={`/church-3d?place=${place.id}`}>
            <Box aria-hidden="true" size={18} /> Դիտել 3D-ով՝ ներսից և դրսից
          </Link>
        ) : null}
        <section className={panel}>
          <h2 className={heading}>Ինչպես հասնել</h2>
          <div className="flex flex-wrap gap-2">
            {directionLinks(place.latitude, place.longitude).map((link) => (
              <a key={link.href} className="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-edge bg-subtle px-3 text-[0.8438rem] font-semibold text-gold-bright no-underline" href={link.href} target="_blank" rel="noreferrer">
                <Navigation aria-hidden="true" size={15} /> {link.label}
              </a>
            ))}
          </div>
          <PlacesMap places={pin} focus={place.id} visited={visited} />
        </section>
        {place.fromOsm ? <p className="m-0 text-center text-[0.75rem] text-faint">Տեղը և անունը՝ <a className="text-faint underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>-ի մասնակիցներ։</p> : null}
        {place.creditName.trim() ? <p className="m-0 text-center text-[0.7812rem] text-faint">Նկարներն ու տեղեկությունը ուղարկեց՝ {place.creditName.trim()}։ Շնորհակալություն 🙏</p> : null}
        <Link className="mx-auto text-[0.8438rem] text-gold-bright" to="/places">← Բոլոր սրբավայրերը քարտեզում</Link>
        <p className="m-0 text-center text-[0.625rem] text-faint opacity-60">Քարտեզ՝ {MAP_ATTRIBUTION}</p>
      </article>
      {viewing !== null ? <PhotoGallery photos={place.photos.map((key) => placeMediaUrl(key))} start={viewing} alt={place.name} onClose={() => setViewing(null)} /> : null}
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} notFoundTitle="Այս սրբավայրը չի գտնվել" />;
}

// Ինչ է անում այս ֆայլը. մեկ սրբավայրի էջը (/places/:id)՝ քարտեզ, պատմություն, հասցե, կապ։
