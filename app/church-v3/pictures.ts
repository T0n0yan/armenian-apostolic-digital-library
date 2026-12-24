/// <reference types="vite/client" />
import conductNight from "./pictures/conduct-night.webp";
import conduct from "./pictures/conduct.webp";
import knowNight from "./pictures/know-night.webp";
import know from "./pictures/know.webp";
import liturgyNight from "./pictures/liturgy-night.webp";
import liturgy from "./pictures/liturgy.webp";
import ritesNight from "./pictures/rites-night.webp";
import rites from "./pictures/rites.webp";
import sacramentsNight from "./pictures/sacraments-night.webp";
import sacraments from "./pictures/sacraments.webp";
import yearNight from "./pictures/year-night.webp";
import year from "./pictures/year.webp";
import type { ChurchSectionKey } from "../data/church-sections";

/** `night`՝ նույն նկարը մութ թեմայի համար։ */
type Picture = { src: string; night?: string };
/** Լայնությունը 1200 է, երևում է մեջտեղի 742 px բարձրությունը (PICTURE, layout.ts)։ Բոլորը տիրոջ նկարներն են։ */
const PICTURES: Record<ChurchSectionKey, Picture> = {
  sacraments: { src: sacraments, night: sacramentsNight },
  rites: { src: rites, night: ritesNight },
  liturgy: { src: liturgy, night: liturgyNight },
  year: { src: year, night: yearNight },
  conduct: { src: conduct, night: conductNight },
  know: { src: know, night: knowNight },
};
const find = (slug: string): Picture | undefined => PICTURES[slug as ChurchSectionKey];
const fileOf = (slug: string, night: boolean) => { const picture = find(slug); return (night && picture?.night) || picture?.src; };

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

// Ինչ է անում այս ֆայլը. գլխավոր 6 բաժնի նկարները՝ ֆայլերը և բեռնելը.
// կանչում են placeholder.ts-ը, director.ts-ը և parts.tsx-ը։
