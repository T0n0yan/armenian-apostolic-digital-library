/// <reference types="vite/client" />
import conduct from "./pictures/conduct.webp";
import know from "./pictures/know.webp";
import liturgy from "./pictures/liturgy.webp";
import rites from "./pictures/rites.webp";
import sacraments from "./pictures/sacraments.webp";
import year from "./pictures/year.webp";
import type { ChurchSectionKey } from "../data/church-sections";

type Miniature = { src: string; name: string };
/** Նկարները 1200×1240 են (PICTURE-ի `width` և `tall`). համակարգիչն ու հեռախոսը վերցնում են մեջտեղի մասը։ */
const MINIATURES: Record<ChurchSectionKey, Miniature> = {
  sacraments: { src: sacraments, name: "Քրիստոսի Մկրտությունը" },
  rites: { src: rites, name: "Խաչից իջեցում և թաղում" },
  liturgy: { src: liturgy, name: "Հինգ հազարի կերակրումը" },
  year: { src: year, name: "Սուրբ Ծնունդ" },
  conduct: { src: conduct, name: "Տեառնընդառաջ" },
  know: { src: know, name: "Հոգեգալուստ" },
};
const find = (slug: string): Miniature | undefined => MINIATURES[slug as ChurchSectionKey];

/** Աղբյուրի տողը բաժնի էջում. թանգարանի թույլտվությունը (CC BY) պահանջում է նշել այն։ */
export const pictureCredit = (slug: string) => {
  const picture = find(slug);
  return picture ? `«${picture.name}», հատված. Թորոս Ռոսլին, Ավետարան, 1262 թ.։ Ուոլթերս թանգարան, Բալթիմոր (W.539), CC\u00a0BY\u00a03.0։` : null;
};

const ready = new Map<string, HTMLImageElement>();
const asked = new Map<string, Promise<void>>();
const watchers = new Set<(slug: string) => void>();

/** Բեռնել նկարը (մեկ անգամ). պատրաստ լինելիս իմացնում է բոլորին, ովքեր արդեն դատարկ քարտ են նկարել։ */
export function loadPicture(slug: string): Promise<void> {
  const known = asked.get(slug);
  if (known) return known;
  const picture = find(slug);
  if (!picture) return Promise.resolve();
  const image = new Image();
  image.src = picture.src;
  const loading = image.decode().then(() => {
    ready.set(slug, image);
    for (const tell of watchers) tell(slug);
  }, () => { asked.delete(slug); }); // ինտերնետ չկար. հաջորդ նկարելիս նորից կփորձի
  asked.set(slug, loading);
  return loading;
}

/** Պատրաստ նկարը, կամ null՝ և սկսում է բեռնել։ */
export function pictureOf(slug: string): HTMLImageElement | null {
  const image = ready.get(slug);
  if (!image) void loadPicture(slug);
  return image ?? null;
}

export function onPicture(tell: (slug: string) => void) {
  watchers.add(tell);
  return () => { watchers.delete(tell); };
}

// Ինչ է անում այս ֆայլը. գլխավոր 6 բաժնի մանրանկարները՝ ֆայլերը, բեռնելը և աղբյուրի տողը.
// կանչում են placeholder.ts-ը, director.ts-ը, parts.tsx-ը և list.tsx-ը։
