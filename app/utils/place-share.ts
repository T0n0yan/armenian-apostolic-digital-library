// Սրբավայրի հղման քարտը (/places/khor-virap?t=night)։ Նկարները՝ scripts/place-cards/cards.ts-ից։
import { themeBySun } from "../../shared/theme";
import CARDS from "../data/place-cards.json";

/** Քարտերը նորից նկարելուց հետո մեծացնել, որ Telegram-ը և WhatsApp-ը վերցնեն նոր նկարը։ */
const VERSION = 1;
/** Ինչի համար է նկարվել քարտը. `photo` չկա՝ քարտին 3D մոդելն է։ */
type Card = { name: string; region: string; photo?: string };
const cards: Record<string, Card | undefined> = CARDS;
const cardOf = (id: string) => Object.hasOwn(cards, id) ? cards[id] : undefined;
const timeOf = (now: Date) => themeBySun(now, null) === "dark" ? "night" : "day";

export const hasPlaceCard = (id: string) => Boolean(cardOf(id));

/** Ուղարկելու հղումը. քարտ ունեցողի դեպքում ցերեկ/գիշերը մնում է հղման մեջ (Telegram-ը քարտը պահում է ըստ հասցեի)։ */
export const placeLink = (id: string, now = new Date()) => `/places/${id}${hasPlaceCard(id) ? `?t=${timeOf(now)}` : ""}`;

/**
 * Էջի հղման քարտը։ null՝ քարտ չկա, կամ ադմինում արդեն փոխվել է անունը, տեղը կամ առաջին նկարը.
 * այդ դեպքում էջը ցույց է տալիս իր առաջին նկարը, որ հին քարտ չերևա։
 */
export function placeCard(place: { id: string; name: string; region: string; photos: readonly string[] }, search: string, origin = "", now = new Date()) {
  const card = cardOf(place.id);
  if (!card || card.name !== place.name || card.region !== place.region || (card.photo && card.photo !== place.photos[0])) return null;
  const asked = new URLSearchParams(search).get("t"), time = asked === "day" || asked === "night" ? asked : timeOf(now);
  return { path: `/places/${place.id}?t=${time}`, image: `${origin}/og/places/${place.id}-${time}.jpg?v=${VERSION}` };
}

// Ինչ է անում այս ֆայլը. սրբավայրի հղումը, քարտի նկարը և ցերեկ/գիշեր ընտրությունը. կանչում են place-meta.ts-ը, routes/place.tsx-ը և places-map/buttons.tsx-ը։
