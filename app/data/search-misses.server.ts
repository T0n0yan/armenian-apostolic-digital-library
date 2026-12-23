import { missKey } from "../utils/questions";
import { noteMiss } from "./clock.server";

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

/** Կեսգիշերին՝ օրվա բոլոր բառերը բազա, մեկ խմբով։ */
export async function writeMisses(db: D1Database, misses: Misses, day: string) {
  const insert = db.prepare(`INSERT INTO search_misses (query, day, source, count) VALUES (?, ?, ?, ?)
    ON CONFLICT(query, day, source) DO UPDATE SET count = count + excluded.count`);
  const rows = Object.entries(misses).map(([key, count]) => {
    const [source, ...word] = key.split("|");
    return insert.bind(word.join("|"), day, source, count);
  });
  if (rows.length) await db.batch(rows);
}

/** Ոչինչ չգտած որոնում՝ միայն բառը, առանց հաշվի կամ IP-ի։ Բազա է գնում օրը մեկ անգամ (workers/clock.ts, «misses»)։ */
export const recordMiss = (query: string, source: MissSource) => noteMiss(query, source).catch(() => undefined);

// Ինչ է անում այս ֆայլը. հավաքում է «փնտրեցին ու չգտան» բառերը և կեսգիշերին գրում բազա. կանչում են workers/clock.ts-ը, routes/search.tsx-ը, church-index-api.ts-ը։
