// Cloudflare Worker-ի մուտքը (wrangler.jsonc «main»). մասերը՝ workers/app/ թղթապանակում (`handle`, `edge-cache`, `media`, `security`, `retry`)։
import { dispatchCloudSync } from "../app/data/site-refresh.server";
import { sendsDailyReadings } from "../app/data/daily-readings.server";
import { ensureWebhookUpdates } from "../app/data/telegram-bot-replies.server";
import { removeOldData } from "../app/data/retention.server";
import { removeOldChurches } from "../app/data/workshop.server";
import { removeOldStories } from "../app/data/stories.server";
import { removeStalePendingPhotos } from "../app/data/place-web.server";
import { openChatSocket, readChatBackground, readChatFile, uploadChatFile } from "../app/data/private-chat.server";
import { CHAT_BACKGROUND_PATH, CHAT_SOCKET_PATH, CHAT_UPLOAD_PATH, PRIVATE_CHAT_OPEN } from "../app/utils/private-chat";
import { detectBot } from "../app/utils/bots";
import { recordBotHit } from "../app/data/visitors.server";
import { secure } from "./app/security";
import { failurePage, handleWithRetry } from "./app/retry";

export { Clock } from "./clock";
export { ChatRoom } from "./chat-room";

/** Կիրակի 11:07 UTC = 15:07 Երևան։ */
const SUNDAY_CRON = "7 11 * * SUN";

type SyncEnv = { GITHUB_SYNC_TOKEN?: string; GITHUB_SYNC_REPO?: string; SYNC_ON_POSTS?: string };
type ClockEnv = { CLOCK?: DurableObjectNamespace<import("./clock").Clock> };

// Nothing wakes the Worker every minute any more (each wake-up counts against the free plan):
// new posts start the sync through the bot's webhook and the Clock, reminders wake the Clock at
// their own minute, and a cron once a night does what no event announces (workers/clock.ts).

export default {
  async scheduled(controller, env, context) {
    // Կիրակի 15:07 (Երևան)՝ կիրակնօրյա ծանուցում (առանձին cron, wrangler.jsonc)։
    if (controller.cron === SUNDAY_CRON) {
      const clock = (env as unknown as ClockEnv).CLOCK;
      if (clock) context.waitUntil(clock.get(clock.idFromName("sunday")).startSunday().catch((error: unknown) => console.error("sunday clock", error)));
      // Շաբաթը մեկ՝ արտաքին հղումների ստուգում (app/data/link-guard.server.ts)։
      if (clock) context.waitUntil(clock.get(clock.idFromName("links")).startLinkCheck().catch((error: unknown) => console.error("link check", error)));
      return;
    }
    // Once a night: posts deleted in Telegram send no update, so a full sync takes them down;
    // the reminders' clock is set again in case it was lost; the webhook asks for every update; old
    // data is removed (app/data/retention.server.ts).
    const sync = env as unknown as SyncEnv;
    if (sync.SYNC_ON_POSTS === "1") context.waitUntil(dispatchCloudSync(sync));
    const clock = (env as unknown as ClockEnv).CLOCK;
    if (clock) context.waitUntil(clock.get(clock.idFromName("reminders")).scheduleReminders().catch((error: unknown) => console.error("reminder clock", error)));
    // Օրվա ընթերցումների 23:00-ի զարթուցիչը. դրված է՝ ոչինչ չի փոխվում (DAILY_READINGS, wrangler.jsonc)։
    startDailyReadings(env, context);
    context.waitUntil(ensureWebhookUpdates().catch((error: unknown) => console.error("webhook", error)));
    const data = env as unknown as { DB: D1Database; TEST_DATA_DAYS?: string; MEDIA: R2Bucket };
    context.waitUntil(removeOldData(data.DB, data.TEST_DATA_DAYS).catch((error: unknown) => console.error("clean-up", error)));
    // Mini App-ի story-ի ժամանակավոր նկարները (app/data/stories.server.ts)։
    context.waitUntil(removeOldStories(data.MEDIA).catch((error: unknown) => console.error("stories clean-up", error)));
    // «Ավելացնել սրբավայր»-ում ընտրված, բայց չուղարկված նկարները (app/data/place-web.server.ts)։
    context.waitUntil(removeStalePendingPhotos(data.MEDIA).catch((error: unknown) => console.error("pending photos clean-up", error)));
    // Արհեստանոցում 30 օրից վաղ ջնջված եկեղեցիները։
    context.waitUntil(removeOldChurches({ db: data.DB, files: data.MEDIA }).catch((error: unknown) => console.error("workshop clean-up", error)));
  },
  async fetch(request, env, context) {
    // Անձնական չատի socket-ը (101 պատասխանը չպետք է վերափաթաթվի secure()-ով)։
    const chatPath = new URL(request.url).pathname;
    countBotPage(request, chatPath, env, context);
    if (!dailyChecked) startDailyReadings(env, context);
    if (chatPath === CHAT_SOCKET_PATH) return openChatSocket(request);
    // Չատը փակ է (PRIVATE_CHAT_OPEN). ֆայլերն ու ֆոնը՝ 404։
    if (!PRIVATE_CHAT_OPEN && chatPath.startsWith("/namak/") && chatPath !== CHAT_SOCKET_PATH) return new Response("Not found.", { status: 404 });
    if (chatPath === CHAT_UPLOAD_PATH) return uploadChatFile(request);
    if (chatPath === CHAT_BACKGROUND_PATH) return readChatBackground(request);
    const chatFile = /^\/namak\/file\/(\d{1,12})$/u.exec(chatPath);
    if (chatFile) return readChatFile(request, Number(chatFile[1]));
    // A failure outside the app's own error pages (the database or the platform) still gets a
    // calm page in Armenian instead of the platform's English one.
    const response = secure(await handleWithRetry(request, env, context).catch((error: unknown) => {
      console.error("request failed twice", request.method, new URL(request.url).pathname, error);
      return failurePage(request);
    }), env);
    // Only the real address is indexed; staging and old addresses stay out of search results.
    // Վերահղմանը (www → apostolic.am) noindex չենք դնում. 301-ը բավական է, իսկ noindex-ը շփոթեցնում էր Search Console-ին։
    // /admin/links-ի «Նայել»-ը ցույց է տալիս արտաքին կայքը iframe-ում (միայն տիրոջ էջ, sandbox-ով)։
    if (chatPath === "/admin/links") response.headers.set("Content-Security-Policy", (response.headers.get("Content-Security-Policy") ?? "").replace(/frame-src [^;]*/u, "frame-src https:"));
    const isRedirect = response.status >= 300 && response.status < 400;
    if (new URL(request.url).hostname !== "apostolic.am" && !isRedirect) response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  },
} satisfies ExportedHandler<Env>;

/** Worker-ի այս օրինակը զարթուցիչն արդեն ստուգե՞լ է (ամեն հարցման ժամանակ չկանչելու համար)։ */
let dailyChecked = false;

/** 23:00-ի ընթերցումների զարթուցիչը (Clock «daily»). դրված է՝ ոչինչ չի փոխվում։ Միայն DAILY_READINGS="1" կայքում։ */
function startDailyReadings(env: Env, context: ExecutionContext) {
  dailyChecked = true;
  const clock = (env as unknown as ClockEnv).CLOCK;
  if (clock && sendsDailyReadings()) context.waitUntil(clock.get(clock.idFromName("daily")).startDaily().catch((error: unknown) => console.error("daily clock", error)));
}

/**
 * Ռոբոտների «ման գալը». ամեն էջ (ոչ նկար, ոչ API), որ բացում է ռոբոտը (Google, Bing, GPTBot…), մեկ հաշիվ
 * bot_hits-ում։ Մարդու բրաուզերի հարցումները չեն գրվում։ Քեշից առաջ, որ քեշից տրված էջերն էլ հաշվվեն։
 */
function countBotPage(request: Request, path: string, env: Env, context: ExecutionContext) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  if (/^\/(api|media|assets|og|help-media|thumbs|namak|__)\//u.test(path) || path.endsWith(".data")) return;
  // Ֆայլեր (նկար, js, css)՝ ոչ. robots.txt-ը, sitemap-ը և RSS-ը՝ այո (ռոբոտների համար են)։
  if (/\.[a-z0-9]{2,5}$/iu.test(path) && !/\.(xml|txt)$/iu.test(path)) return;
  const bot = detectBot(request.headers.get("user-agent"));
  if (!bot) return;
  const database = (env as unknown as { DB?: D1Database }).DB;
  if (database) context.waitUntil(recordBotHit(database, bot.id).catch(() => undefined));
}

// Ինչ է անում այս ֆայլը. Worker-ի մուտքը. ամեն հարցում (fetch) և cron (scheduled) այստեղից է անցնում. անձնական չատի հասցեները,
// ռոբոտների հաշվարկը, անվտանգության գլխագրերը, noindex-ը staging-ում։ Մնացածը՝ workers/app/ մասերում։ Cloudflare-ն է կանչում (wrangler.jsonc)։
