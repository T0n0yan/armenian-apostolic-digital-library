// Սրբավայրի հղման քարտը (/places/khor-virap?t=night)։ Նկարները՝ scripts/place-cards/cards.ts-ից։
import { themeBySun } from "../../shared/theme";
import CARDS from "../data/place-cards.json";
import { cardImage } from "./seo";

/** Քարտերը նորից նկարելուց հետո մեծացնել, որ Telegram-ը և WhatsApp-ը վերցնեն նոր նկարը։ */
const VERSION = 4;
/** Ինչի համար է նկարվել քարտը. `photo` չկա՝ քարտին 3D մոդելն է։ */
type Card = { name: string; region: string; photo?: string };
const cards: Record<string, Card | undefined> = CARDS;
const cardOf = (id: string) => Object.hasOwn(cards, id) ? cards[id] : undefined;
const timeOf = (now: Date) => themeBySun(now, null) === "dark" ? "night" : "day";

type Named = { id: string; name: string; region: string };

/** Նկարված քարտը դեռ ճի՞շտ է. ադմինում անունը, տեղը կամ առաջին նկարը փոխվելուց հետո՝ ոչ։ */
function drawnCard({ id, name, region }: Named, cover?: string | null) {
  const card = cardOf(id);
  return Boolean(card && card.name === name && card.region === region && (!card.photo || card.photo === cover));
}

/** Լուսանկար և 3D քարտ չունեցողը՝ քարտեզով և անունով քարտ, որը ինքնաբերաբար նկարում է scripts/og-cards.ts-ը։ */
export const needsMapCard = (place: Named, cover?: string | null) => !cover && !drawnCard(place, cover);

/** Քարտեզով քարտի հասցեն (/og/card…) և R2-ի անունը։ */
export const mapCardPath = (id: string, time: "day" | "night") => `/places/${id}-${time}`;

/** Ուղարկելու հղումը. քարտ ունեցողի դեպքում ցերեկ/գիշերը մնում է հղման մեջ (Telegram-ը քարտը պահում է ըստ հասցեի)։ */
export const placeLink = ({ id, cover }: { id: string; cover?: string | null }, now = new Date()) => `/places/${id}${!cover || cardOf(id) ? `?t=${timeOf(now)}` : ""}`;

/** Էջի հղման քարտը։ null՝ քարտ չկա (լուսանկար ունի, բայց քարտը դեռ նկարված չէ). էջը ցույց է տալիս իր առաջին նկարը։ */
export function placeCard(place: Named & { photos: readonly string[]; updatedAt?: string }, search: string, origin = "", now = new Date()) {
  const cover = place.photos[0], drawn = drawnCard(place, cover);
  if (!drawn && cover) return null;
  const asked = new URLSearchParams(search).get("t"), time = asked === "day" || asked === "night" ? asked : timeOf(now);
  const image = drawn ? `${origin}/og/places/${place.id}-${time}.jpg?v=${VERSION}` : cardImage(origin, mapCardPath(place.id, time), place.updatedAt);
  return image ? { path: `/places/${place.id}?t=${time}`, image } : null;
}

// Ինչ է անում այս ֆայլը. սրբավայրի հղումը, քարտի նկարը և ցերեկ/գիշեր ընտրությունը. կանչում են place-meta.ts-ը, routes/place.tsx-ը, places-map/buttons.tsx-ը և og-place-cards.server.ts-ը։
