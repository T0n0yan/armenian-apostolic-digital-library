import { DurableObject } from "cloudflare:workers";

import { nextReminderTime, sendDueReminders } from "../app/data/reminders.server";
import { pushKeysFrom } from "../app/data/web-push.server";
import { dispatchCloudSync } from "../app/data/site-refresh.server";
import { sendSundayBatch } from "../app/data/sunday-notify.server";
import { checkSite, collectLinks, notifyNewProblems, saveCheck, saveLinks, SITES_PER_RUN } from "../app/data/link-guard.server";
import { sendDailyReading, sendsDailyReadings } from "../app/data/daily-readings.server";
import { nextDailySend } from "../app/utils/daily-readings";
import { notifyOwner } from "../app/data/telegram-bot-replies/telegram.server";
import { writeMisses } from "../app/data/search-misses.server";
import { addMiss, nextMidnight, type Misses, type MissSource } from "../app/utils/search-misses";
import { sundayToAsk, yerevanDay } from "../app/utils/liturgy";

/** How long after the last new post in the group the sync starts (posts often come in a row). */
export const SYNC_DELAY_MS = 15 * 60_000;
const RETRY_MS = 60_000;

type ClockEnv = {
  DB: D1Database;
  TELEGRAM_BOT_TOKEN?: string;
  PUBLIC_URL?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_JWK?: string;
  VAPID_SUBJECT?: string;
  GITHUB_SYNC_TOKEN?: string;
  GITHUB_SYNC_REPO?: string;
};

/**
 * The site's alarm clock, in place of a cron that woke the Worker every minute. Two instances:
 * - "sync": a new post in the group sets it 15 minutes ahead (each further post moves it again),
 *   then the Telegram → cloud sync starts once for the whole batch;
 * - "reminders": set to the next reminder's minute; it sends what is due and sets itself again;
 * - "sunday": կիրակի 15:00-ին ուղարկում է կիրակնօրյա ծանուցումը խմբերով (sendSundayBatch)։
 * - "links": կիրակի օրը ստուգում է արտաքին հղումների կայքերը, 6-ական (app/data/link-guard.server.ts)։
 * - "misses": «փնտրեցին ու չգտան» բառերը մեկ օր հավաքվում են այստեղ և կեսգիշերին (Երևան) մեկ խմբով գնում բազա։
 * - "daily": ամեն օր 23:00-ին (Երևան) տիրոջը ուղարկում է վաղվա ընթերցումները (app/data/daily-readings.server.ts)։
 */
export class Clock extends DurableObject<ClockEnv> {
  private misses: Misses | null = null;

  /** Չգտնված բառ։ Պահում ենք միայն նոր բառի դեպքում. կրկնվածի թիվն աճում է հիշողության մեջ։ */
  async noteMiss(query: string, source: MissSource) {
    this.misses ??= await this.ctx.storage.get<Misses>("misses") ?? {};
    if (!addMiss(this.misses, query, source).fresh) return;
    await this.ctx.storage.put("misses", this.misses);
    if (await this.ctx.storage.getAlarm() !== null) return;
    await this.ctx.storage.put("job", "misses");
    await this.ctx.storage.setAlarm(nextMidnight());
  }

  /** Starts the sync 15 minutes after the latest call. */
  async syncSoon() {
    await this.ctx.storage.put("job", "sync");
    const first = await this.ctx.storage.get<number>("syncFirst") ?? Date.now();
    await this.ctx.storage.put("syncFirst", first);
    await this.ctx.storage.put("syncAttempts", 0);
    await this.ctx.storage.setAlarm(Math.min(Date.now() + SYNC_DELAY_MS, first + 30 * 60_000));
  }

  /** Sets the alarm to the next reminder's time (after a reminder is set, moved or snoozed). */
  async scheduleReminders() {
    await this.ctx.storage.put("job", "reminders");
    const next = await nextReminderTime(this.env.DB);
    if (next === null) { await this.ctx.storage.deleteAlarm(); return null; }
    const at = Math.max(Date.now() + 1_000, next);
    const current = await this.ctx.storage.getAlarm();
    if (current === null || at < current || current < Date.now()) await this.ctx.storage.setAlarm(at);
    return at;
  }

  /** Կիրակնօրյա ծանուցման սկիզբը (cron-ից)։ */
  async startSunday() {
    const day = sundayToAsk();
    if (!day || await this.ctx.storage.get<string>("sundayDone") === day) return;
    await this.ctx.storage.put("job", "sunday");
    await this.ctx.storage.put("sundayDay", day);
    await this.ctx.storage.put("sundayCursor", "");
    await this.ctx.storage.setAlarm(Date.now() + 1_000);
  }

  /** Արտաքին հղումների ստուգման սկիզբը (կիրակնօրյա cron-ից կամ /admin/links էջից)։ */
  async startLinkCheck() {
    await this.ctx.storage.put("job", "links");
    await this.ctx.storage.delete("linkQueue");
    await this.ctx.storage.setAlarm(Date.now() + 1_000);
  }

  /** Օրվա ընթերցումների հաջորդ 23:00-ն։ Կանչում են գիշերային cron-ը և /admin/readings-ը. դրվածը չի տեղաշարժվում։ */
  async startDaily() {
    const current = await this.ctx.storage.getAlarm();
    if (current !== null && current > Date.now()) return;
    await this.planDaily();
  }

  private async planDaily() {
    const { at, day } = nextDailySend();
    await this.ctx.storage.put({ job: "daily", dailyDay: day, dailyAttempts: 0 });
    await this.ctx.storage.setAlarm(at);
  }

  /** Ուղարկում է. չհասավ՝ կրկնում է 1, 2, 4, 8, 16 րոպեից, հետո անցնում հաջորդ օրվան։ */
  private async dailyStep() {
    // Այս կայքում անջատված է (DAILY_READINGS)՝ հին զարթուցիչը այլևս չի կրկնվում։
    if (!sendsDailyReadings()) { await this.ctx.storage.deleteAll(); return; }
    const day = await this.ctx.storage.get<string>("dailyDay");
    const failed = day ? await sendDailyReading(this.env.DB, day).catch((error: unknown) => { console.error("daily readings", error); return "error"; }) : null;
    const attempts = (await this.ctx.storage.get<number>("dailyAttempts") ?? 0) + 1;
    if (!failed || attempts > 5) { await this.planDaily(); return; }
    await this.ctx.storage.put("dailyAttempts", attempts);
    await this.ctx.storage.setAlarm(Date.now() + RETRY_MS * 2 ** (attempts - 1));
  }

  /** Մեկ քայլ. առաջինը հավաքում է հղումները, հետո ամեն ալարմ՝ 6 կայք, վերջում՝ նամակ տիրոջը։ */
  private async linkStep() {
    let queue = await this.ctx.storage.get<string[]>("linkQueue");
    if (!queue) {
      queue = await saveLinks(this.env.DB, await collectLinks(this.env.DB));
      await this.ctx.storage.put("linkQueue", queue);
      await this.ctx.storage.setAlarm(Date.now() + 1_000);
      return;
    }
    for (const domain of queue.slice(0, SITES_PER_RUN)) await saveCheck(this.env.DB, domain, await checkSite(domain));
    const rest = queue.slice(SITES_PER_RUN);
    if (rest.length) { await this.ctx.storage.put("linkQueue", rest); await this.ctx.storage.setAlarm(Date.now() + 2_000); return; }
    await this.ctx.storage.delete("linkQueue");
    await notifyNewProblems(this.env.DB, (this.env.PUBLIC_URL ?? "https://apostolic.am").replace(/\/$/u, ""), notifyOwner);
  }

  async alarm() {
    const job = await this.ctx.storage.get<string>("job");
    if (job === "links") { await this.linkStep(); return; }
    if (job === "daily") { await this.dailyStep(); return; }
    if (job === "misses") {
      // Եթե բազան չպատասխանի, alarm-ը սխալից հետո ինքը կկրկնվի. ցուցակը ջնջվում է միայն գրվելուց հետո
      const day = this.misses ?? await this.ctx.storage.get<Misses>("misses") ?? {};
      this.misses = {};
      try { await writeMisses(this.env.DB, day, yerevanDay(Date.now() - 60 * 60_000)); } catch (error) { this.misses = day; throw error; }
      await this.ctx.storage.put("misses", this.misses);
      if (Object.keys(this.misses).length) await this.ctx.storage.setAlarm(nextMidnight());
      return;
    }
    if (job === "sunday") {
      const day = await this.ctx.storage.get<string>("sundayDay");
      if (!day || !this.env.PUBLIC_URL) return;
      const next = await sendSundayBatch(this.env.DB, day, await this.ctx.storage.get<string>("sundayCursor") ?? "", {
        token: this.env.TELEGRAM_BOT_TOKEN?.trim() || null,
        publicUrl: this.env.PUBLIC_URL.replace(/\/$/u, ""),
        pushKeys: pushKeysFrom(this.env),
      });
      // Հաջորդ խումբը՝ 2 վայրկյանից, մինչև բոլորը ստանան։
      if (next !== null) { await this.ctx.storage.put("sundayCursor", next); await this.ctx.storage.setAlarm(Date.now() + 2_000); }
      else await this.ctx.storage.put("sundayDone", day);
      return;
    }
    if (job === "sync") {
      const started = await dispatchCloudSync(this.env).catch(() => false);
      // Bounded retry: 1, 2, 4, 8, 16 minutes. Nightly reconciliation remains the fallback.
      const attempts = (await this.ctx.storage.get<number>("syncAttempts") ?? 0) + 1;
      if (!started && this.env.GITHUB_SYNC_TOKEN?.trim() && attempts <= 5) {
        await this.ctx.storage.put("syncAttempts", attempts);
        await this.ctx.storage.setAlarm(Date.now() + RETRY_MS * 2 ** (attempts - 1));
      } else {
        await this.ctx.storage.delete("syncFirst");
        await this.ctx.storage.delete("syncAttempts");
        if (!started) console.error("Cloud sync not started; retry budget exhausted or token missing");
      }
      return;
    }
    if (job !== "reminders" || !this.env.PUBLIC_URL) return;
    const { remaining } = await sendDueReminders(this.env.DB, {
      token: this.env.TELEGRAM_BOT_TOKEN?.trim() || null,
      publicUrl: this.env.PUBLIC_URL.replace(/\/$/u, ""),
      pushKeys: pushKeysFrom(this.env),
    });
    // More were due than one run may send, or a send failed: come back shortly.
    if (remaining) { await this.ctx.storage.setAlarm(Date.now() + (remaining === "retry" ? RETRY_MS : 1_000)); return; }
    const next = await nextReminderTime(this.env.DB);
    if (next !== null) await this.ctx.storage.setAlarm(Math.max(Date.now() + 1_000, next));
  }
}

// Ինչ է անում այս ֆայլը. կայքի զարթուցիչը (Durable Object). համաժամեցում, հիշեցումներ, կիրակնօրյա ծանուցում, օրվա ընթերցումներ 23:00-ին, չգտնված բառերի գիշերային գրանցում։
