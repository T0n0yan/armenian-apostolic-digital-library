/// <reference types="vite/client" />
import conduct from "./pictures/conduct.webp";
import knowNight from "./pictures/know-night.webp";
import know from "./pictures/know.webp";
import liturgy from "./pictures/liturgy.webp";
import rites from "./pictures/rites.webp";
import sacramentsNight from "./pictures/sacraments-night.webp";
import sacraments from "./pictures/sacraments.webp";
import yearNight from "./pictures/year-night.webp";
import year from "./pictures/year.webp";
import type { ChurchSectionKey } from "../data/church-sections";

/** `night`՝ նույն նկարը մութ թեմայի համար, `name`՝ միայն մանրանկարինը (աղբյուրի տողի համար)։ */
type Picture = { src: string; night?: string; name?: string };
/** Լայնությունը 1200 է, երևում է մեջտեղի 742 px բարձրությունը (PICTURE, layout.ts)։ Գիշերային տարբերակ ունեցողները տիրոջ նկարներն են (2026-12-24), մնացածը՝ Ռոսլինի մանրանկարներ։ */
const PICTURES: Record<ChurchSectionKey, Picture> = {
  sacraments: { src: sacraments, night: sacramentsNight },
  rites: { src: rites, name: "Խաչից իջեցում և թաղում" },
  liturgy: { src: liturgy, name: "Հինգ հազարի կերակրումը" },
  year: { src: year, night: yearNight },
  conduct: { src: conduct, name: "Տեառնընդառաջ" },
  know: { src: know, night: knowNight },
};
const find = (slug: string): Picture | undefined => PICTURES[slug as ChurchSectionKey];
const fileOf = (slug: string, night: boolean) => { const picture = find(slug); return (night && picture?.night) || picture?.src; };

/** Մանրանկարի աղբյուրի տողը բաժնի էջում. թանգարանի թույլտվությունը (CC BY) պահանջում է նշել այն։ */
export const pictureCredit = (slug: string) => {
  const name = find(slug)?.name;
  return name ? `«${name}», հատված. Թորոս Ռոսլին, Ավետարան, 1262 թ.։ Ուոլթերս թանգարան, Բալթիմոր (W.539), CC\u00a0BY\u00a03.0։` : null;
};

/** Բանալին ֆայլի հասցեն է (բաց և մութ նկարները առանձին են)։ */
const ready = new Map<string, HTMLImageElement>();
const asked = new Map<string, Promise<void>>();
const watchers = new Set<(slug: string) => void>();

/** Բեռնել նկարը (մեկ անգամ). պատրաստ լինելիս իմացնում է բոլորին, ովքեր արդեն դատարկ քարտ են նկարել։ */
export function loadPicture(slug: string, night: boolean): Promise<void> {
  const file = fileOf(slug, night);
  if (!file) return Promise.resolve();
  const known = asked.get(file);
  if (known) return known;
  const image = new Image();
  image.src = file;
  const loading = image.decode().then(() => {
    ready.set(file, image);
    for (const tell of watchers) tell(slug);
  }, () => { asked.delete(file); }); // ինտերնետ չկար. հաջորդ նկարելիս նորից կփորձի
  asked.set(file, loading);
  return loading;
}

/** Պատրաստ նկարը, կամ null՝ և սկսում է բեռնել։ */
export function pictureOf(slug: string, night: boolean): HTMLImageElement | null {
  const image = ready.get(fileOf(slug, night) ?? "");
  if (!image) void loadPicture(slug, night);
  return image ?? null;
}

export function onPicture(tell: (slug: string) => void) {
  watchers.add(tell);
  return () => { watchers.delete(tell); };
}

// Ինչ է անում այս ֆայլը. գլխավոր 6 բաժնի նկարները՝ ֆայլերը, բեռնելը և աղբյուրի տողը.
// կանչում են placeholder.ts-ը, director.ts-ը, parts.tsx-ը և list.tsx-ը։
