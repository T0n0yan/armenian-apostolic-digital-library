import { useState } from "react";
import type { Route } from "./+types/bible";
import "../bible/bible.css";
import { bookById, TESTAMENTS } from "../bible/books";
import { chapterName } from "../bible/chapters";
import { placeFromParams, placePath, type Place } from "../bible/place";
import { BibleStage } from "../components/bible/bible-stage";
import { BibleText } from "../components/bible/bible-text";
import { loadChapter } from "../data/bible.server";
import { pageTitle, seoMeta } from "../utils/seo";

const SECTION = "Աստվածաշունչ";

function nameOf(place: Place) {
  if (place.kind === "closed") return "Գրաբար Աստվածաշունչ";
  if (place.kind === "index") return TESTAMENTS[place.testament];
  const name = bookById(place.id)?.name ?? "";
  return place.kind === "book" ? name : `${name} ${chapterName(place.id, place.chapter)}`;
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const place = placeFromParams(params.section, params.chapter);
  if (!place) throw new Response("Չի գտնվել", { status: 404 });
  return { place, verses: place.kind === "text" ? await loadChapter(request, place.id, place.chapter) : null };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: SECTION }];
  const { place, verses } = loaderData;
  const name = nameOf(place);
  return seoMeta({
    title: pageTitle(name, SECTION),
    description: verses?.length ? verses.map(([, text]) => text).join(" ").slice(0, 157) : `${name}՝ գրաբար, 1895 թ. հրատարակություն։`,
    path: placePath(place),
  });
}

export default function BiblePage({ loaderData: { place, verses } }: Route.ComponentProps) {
  const [plain, setPlain] = useState(false);
  return (
    <main className="bible" data-plain={plain || undefined}>
      <article className="bible-text"><BibleText place={place} verses={verses} /></article>
      {!plain && <BibleStage place={place} onPlain={() => setPlain(true)} />}
      <noscript><style>{".bible-stage{display:none}.bible-text{position:static!important;clip-path:none!important;width:auto!important;height:auto!important}"}</style></noscript>
    </main>
  );
}

// Ինչ է անում այս ֆայլը. /bible բաժինը (գրքի կազմ, ցանկ, գլուխներ, տեքստ)՝ 3D գիրք, իսկ տակը՝ նույնը սովորական տեքստով։
