/** Հիշեցման տիպերը, ժամի ստուգումը, կրկնության հաջորդ ժամը (մաքուր ֆունկցիաներ, առանց բազայի)։ */

export type ReminderRepeat = "none" | "daily" | "weekly" | "monthly" | "yearly";
/** "push": the server sends it (bot, notification); "calendar": the phone's calendar rings it. */
export type ReminderChannel = "push" | "calendar";
export type Reminder = { materialId: string; remindAt: string; repeat: ReminderRepeat; channel?: ReminderChannel };
export type UpcomingReminder = Reminder & { at: string; title: string; categoryName: string | null };

export const MINUTE = 60_000;
const DAY = 86_400_000;
const MAX_AHEAD_MS = 366 * DAY;
const REPEATS: ReminderRepeat[] = ["none", "daily", "weekly", "monthly", "yearly"];

export function isReminderRepeat(value: unknown): value is ReminderRepeat {
  return REPEATS.includes(value as ReminderRepeat);
}

export function isReminderChannel(value: unknown): value is ReminderChannel {
  return value === "push" || value === "calendar";
}

/** A reminder time is valid from a minute ahead (with a little slack) to a year ahead. */
export function validReminderTime(value: unknown, now = Date.now()) {
  if (typeof value !== "string") return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time) || time < now + MINUTE / 2 || time > now + MAX_AHEAD_MS) return null;
  return new Date(time).toISOString();
}

/** The repeat's next time after `now` (calendar months and years keep the same day and hour). */
export function nextOccurrence(remindAt: string, repeat: Exclude<ReminderRepeat, "none">, now = Date.now()) {
  const date = new Date(remindAt);
  let steps = 0;
  while (date.getTime() <= now && steps < 2_000) {
    steps += 1;
    if (repeat === "daily") date.setTime(date.getTime() + DAY);
    else if (repeat === "weekly") date.setTime(date.getTime() + 7 * DAY);
    else if (repeat === "monthly") date.setUTCMonth(date.getUTCMonth() + 1);
    else date.setUTCFullYear(date.getUTCFullYear() + 1);
  }
  return date.toISOString();
}

/** Telegram accounts have numeric ids; Google accounts ("google:…") can't get bot messages. */
export function canMessage(telegramId: string) {
  return /^\d+$/u.test(telegramId);
}

// Ինչ է անում այս ֆայլը. հիշեցման տիպերը, կրկնության տեսակների և ժամի ստուգումը, կրկնության հաջորդ ժամը,
// և արդյոք մարդուն կարելի է բոտով գրել։ Կանչում են `store.server.ts`-ը, `send.server.ts`-ը և `reminders.server.ts` մուտքը։
