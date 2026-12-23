import { missKey } from "./questions";

export type MissSource = "church" | "library";
/** Մեկ օրվա բառերը. «աղբյուր|բառ» → քանի անգամ են փնտրել։ */
export type Misses = Record<string, number>;

/** Օրվա ամենաշատ պահվող տարբեր բառերը. սրանից ավելին՝ կամ ռոբոտ է, կամ չարաշահում։ */
const MOST = 500;
/** Երևանի կեսգիշերը UTC-ով (UTC+4)։ */
const MIDNIGHT_UTC = 20;

/** Ավելացնում է բառը օրվա ցուցակում։ Նույն բառը չի կրկնվում, միայն թիվն է աճում։ `fresh`՝ բառը նոր է (պետք է պահել)։ */
export function addMiss(misses: Misses, query: string, source: MissSource) {
  const word = missKey(query);
  if (word.length < 2) return { fresh: false };
  const key = `${source}|${word}`;
  const fresh = !(Object.hasOwn(misses, key));
  if (fresh && Object.keys(misses).length >= MOST) return { fresh: false };
  misses[key] = (fresh ? 0 : misses[key]) + 1;
  return { fresh };
}

/** Հաջորդ կեսգիշերը Երևանում (մվրկ)։ */
export function nextMidnight(now = Date.now()) {
  const at = new Date(now);
  at.setUTCHours(MIDNIGHT_UTC, 0, 0, 0);
  return at.getTime() > now ? at.getTime() : at.getTime() + 86_400_000;
}

// Ինչ է անում այս ֆայլը. օրվա չգտնված բառերի ցուցակի կանոնները (նույն բառը մեկ անգամ, օրվա սահման, կեսգիշեր)։
// Կանչում են workers/clock.ts-ը և app/data/search-misses.server.ts-ը։
