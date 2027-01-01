// Եկեղեցու հղումը և նրա քարտը (/church/structure?church=gayane&t=night)։ Նկարները՝ scripts/church3d/cards/cards.mjs-ից։
import { themeBySun } from "../../shared/theme";
import { CHURCH_TYPES } from "./types";

/** Քարտերը նորից նկարելուց հետո մեծացնել, որ Telegram-ը և WhatsApp-ը վերցնեն նոր նկարը։ */
const VERSION = 5;
const PAGE = "/church/structure";
/** Արևը մայր մտե՞լ է (Երևանում)։ */
const timeOf = (now: Date) => themeBySun(now, null) === "dark" ? "night" : "day";
const churchOf = (search: string) => CHURCH_TYPES.find((item) => !item.placeOnly && item.id === new URLSearchParams(search).get("church"));

/** Որ եկեղեցին է բացում հղումը (չկա կամ սխալ է՝ undefined)։ */
export const sharedChurch = (search: string) => churchOf(search)?.id;

/**
 * Ուղարկելու հղումը։ Ցերեկ է, թե գիշեր՝ որոշվում է ուղարկելու պահին և մնում հղման մեջ. Telegram-ը քարտը պահում է
 * ըստ հասցեի, ուստի ցերեկն ու երեկոն պետք է տարբեր հասցեներ ունենան։
 */
export const churchLink = (id: string, now = new Date()) => `${PAGE}?church=${id}&t=${timeOf(now)}`;

/** Էջի meta-ն այդ հղման համար։ `origin`՝ որ կայքից է բացվել (staging-ի հղումը ցույց է տալիս staging-ի նկարը)։ */
export function churchCard(search: string, origin = "", now = new Date()) {
  const church = churchOf(search);
  if (!church) return null;
  const asked = new URLSearchParams(search).get("t"), time = asked === "day" || asked === "night" ? asked : timeOf(now);
  return {
    name: church.name,
    title: church.where ? `${church.name} (${church.where})` : church.name,
    path: `${PAGE}?church=${church.id}&t=${time}`,
    image: `${origin}/og/churches/${church.id}-${time}.jpg?v=${VERSION}`,
  };
}

// Ինչ է անում այս ֆայլը. եկեղեցու հղումը, քարտի նկարը և ցերեկ/գիշեր ընտրությունը. կանչում են church-v3/structure.tsx-ը և church-v3.tsx-ը (feat/church-design)։
