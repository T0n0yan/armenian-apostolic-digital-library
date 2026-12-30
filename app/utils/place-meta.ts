import type { Place } from "../data/places/rows.server";
import { PLACE_KINDS, placeHasContent, placeLocality, placeMediaUrl, placeThumbUrl } from "./places";
import { placeCard } from "./place-share";
import { absoluteUrl, breadcrumbJsonLd, describe, pageTitle, seoMeta } from "./seo";

type Sizes = Record<string, { width: number; height: number } | undefined>;

/** Սրբավայրի էջի վերնագիրը, նկարագրությունը և հղման նախադիտումը։ */
export function placeMeta({ place, origin, photoSizes }: { place: Place; origin: string; photoSizes: Sizes }, search = "") {
  const card = placeCard(place, search, origin);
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
    path: card?.path ?? path,
    canonicalPath: path,
    origin,
    index: placeHasContent(place),
    ...(card ? { image: card.image } : cover ? { image: `${origin}${placeThumbUrl(cover, 1200)}&f=jpg` } : {}),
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
  if (card) return [...tags, { property: "og:image:alt", content: place.name }];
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

// Ինչ է անում այս ֆայլը. կազմում է սրբավայրի էջի meta-ն (որոնիչներ, հղման քարտ). կանչում է routes/place.tsx-ը։
