import { env } from "cloudflare:workers";

import { dailyMessage, type DailyReading } from "../utils/daily-readings";
import { todayLine } from "../utils/church-calendar";
import { listOverrides } from "./calendar.server";
import { callTelegram, ownerChats, settings } from "./telegram-bot-replies/telegram.server";

const COLUMNS = "day, name, title, readings, note";

export function getDailyReading(db: D1Database, day: string) {
  return db.prepare(`SELECT ${COLUMNS} FROM daily_readings WHERE day = ?`).bind(day).first<DailyReading>();
}

/** Ամսվա բոլոր օրերը (month՝ YYYY-MM)։ */
export async function listDailyReadings(db: D1Database, month: string) {
  const { results } = await db.prepare(`SELECT ${COLUMNS} FROM daily_readings WHERE day >= ? AND day <= ? ORDER BY day`)
    .bind(`${month}-01`, `${month}-31`).all<DailyReading>();
  return results;
}

/** Տիրոջ ուղղումը. գրվում է նաև բազայում չեղած օրը։ */
export function saveDailyReading(db: D1Database, input: Pick<DailyReading, "day" | "title" | "readings" | "note">, userId: string) {
  return db.prepare(`INSERT INTO daily_readings (day, title, readings, note, updated_by) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (day) DO UPDATE SET title = excluded.title, readings = excluded.readings, note = excluded.note,
      updated_by = excluded.updated_by, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`)
    .bind(input.day, input.title, input.readings, input.note, userId).run();
}

/** Օրվա ընթերցումները՝ միայն տիրոջ անձնական չատին (խումբ ոչինչ չի գնում)։ null՝ հասավ գոնե մեկին, հակառակ դեպքում՝ պատճառը։ */
export async function sendDailyReading(db: D1Database, day: string): Promise<string | null> {
  const { token } = settings();
  const owners = ownerChats();
  if (!token || !owners.length) return "բոտի բանալին կամ տիրոջ Telegram հաշիվը կարգավորված չէ";
  const [row, overrides] = await Promise.all([getDailyReading(db, day), listOverrides(db, Number(day.slice(0, 4)))]);
  const text = dailyMessage(day, row, todayLine(day, overrides));
  const results = await Promise.all(owners.map((chat) => callTelegram(token, "sendMessage", { chat_id: chat, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } })));
  if (results.some((posted) => posted.ok)) return null;
  const reason = results[0]?.description ?? "Telegram-ը չպատասխանեց";
  console.error("daily readings failed", reason);
  return reason;
}

/** Այս կայքի բոտը ուղարկո՞ւմ է (DAILY_READINGS="1", wrangler.jsonc), որ երկու բոտը նույնը չուղարկեն։ */
export const sendsDailyReadings = () => (env as unknown as { DAILY_READINGS?: string }).DAILY_READINGS === "1";

// Ինչ է անում այս ֆայլը. օրվա ընթերցումների բազան (daily_readings)՝ կարդալ, ուղղել, և ուղարկել տիրոջը բոտով։
// Կանչում են workers/clock.ts-ը (ամեն օր 23:00) և /admin/readings էջը։
