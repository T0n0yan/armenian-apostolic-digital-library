import type { BotStats } from "../utils/bots";
import type { RealVisitorStats } from "../utils/visitor-geo";

/** Երևանի օրը (UTC+4) SQL-ում։ */
const YEREVAN_DAY = "date('now', '+4 hours')";

/** Ռոբոտի մեկ էջ (workers/app.ts, ամեն HTML էջի համար)։ */
export async function recordBotHit(database: D1Database, bot: string) {
  await database.prepare(
    `INSERT INTO bot_hits (day, bot, hits) VALUES (${YEREVAN_DAY}, ?, 1)
     ON CONFLICT (day, bot) DO UPDATE SET hits = hits + 1`,
  ).bind(bot).run();
}

/** Իրական այցելու՝ այսօր (օրը մեկ տող ամեն սարքից)։ */
export async function recordVisitorDay(database: D1Database, visitorId: string) {
  await database.prepare(`INSERT OR IGNORE INTO visitor_days (visitor_id, day) VALUES (?, ${YEREVAN_DAY})`).bind(visitorId).run();
}


/** Իրական այցելուներ. եզակի սարքեր ամբողջ ժամանակում, 30 օր, 7 օր, այսօր, վերադարձողներ, ամիսներով։ */
export async function realVisitorStats(database: D1Database): Promise<RealVisitorStats> {
  const [counts, returning, months] = await Promise.all([
    database.prepare(`SELECT COUNT(DISTINCT visitor_id) AS total,
        COUNT(DISTINCT CASE WHEN day >= date('now', '+4 hours', '-29 days') THEN visitor_id END) AS month,
        COUNT(DISTINCT CASE WHEN day >= date('now', '+4 hours', '-6 days') THEN visitor_id END) AS week,
        COUNT(DISTINCT CASE WHEN day = ${YEREVAN_DAY} THEN visitor_id END) AS today,
        MIN(day) AS since
      FROM visitor_days`).first<{ total: number; month: number; week: number; today: number; since: string | null }>(),
    // «returning»-ը SQLite-ում բանալի բառ է, ուստի անունը՝ «back»։
    database.prepare(`SELECT COUNT(*) AS back FROM (SELECT visitor_id FROM visitor_days GROUP BY visitor_id HAVING COUNT(*) >= 2)`)
      .first<{ back: number }>(),
    database.prepare(`SELECT substr(day, 1, 7) AS month, COUNT(DISTINCT visitor_id) AS visitors FROM visitor_days
      WHERE day >= date('now', '+4 hours', 'start of month', '-11 months') GROUP BY month ORDER BY month`).all<{ month: string; visitors: number }>(),
  ]);
  return {
    total: counts?.total ?? 0, month: counts?.month ?? 0, week: counts?.week ?? 0, today: counts?.today ?? 0,
    returning: returning?.back ?? 0, since: counts?.since ?? null, months: months.results,
  };
}

/** Ռոբոտների թվերը ադմինի համար։ */
export async function botStats(database: D1Database): Promise<BotStats> {
  const [rows, days, since] = await Promise.all([
    database.prepare(`SELECT bot,
        SUM(CASE WHEN day = ${YEREVAN_DAY} THEN hits ELSE 0 END) AS today,
        SUM(CASE WHEN day >= date('now', '+4 hours', '-6 days') THEN hits ELSE 0 END) AS week,
        SUM(CASE WHEN day >= date('now', '+4 hours', '-29 days') THEN hits ELSE 0 END) AS month,
        SUM(hits) AS total, MAX(day) AS lastDay
      FROM bot_hits GROUP BY bot ORDER BY total DESC`).all<BotStats["rows"][number]>(),
    database.prepare(`SELECT day, SUM(hits) AS hits FROM bot_hits WHERE day >= date('now', '+4 hours', '-29 days') GROUP BY day ORDER BY day`)
      .all<{ day: string; hits: number }>(),
    database.prepare(`SELECT MIN(day) AS since FROM bot_hits`).first<{ since: string | null }>(),
  ]);
  return { rows: rows.results, days: days.results, since: since?.since ?? null };
}
