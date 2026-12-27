import type { Misses, MissSource } from "../utils/search-misses";
import { noteMiss } from "./clock.server";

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
