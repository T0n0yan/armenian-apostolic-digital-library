import { callTelegram, settings, webhookSecret } from "./telegram.server";

export const WEBHOOK_UPDATES = ["message", "edited_message", "callback_query"];

/** Points the bot's webhook at this site and sets its command list. */
export async function connectBot() {
  const { token, site } = settings();
  if (!token) return { ok: false, description: "TELEGRAM_BOT_TOKEN չկա" };
  const hook = await callTelegram(token, "setWebhook", {
    url: `${site}/telegram/webhook`,
    secret_token: await webhookSecret(token),
    // Edited posts too: an edit in the group syncs like a new post.
    allowed_updates: WEBHOOK_UPDATES,
    drop_pending_updates: true,
  });
  if (!hook.ok) return hook;
  await callTelegram(token, "setMyCommands", {
    commands: [
      { command: "start", description: "Բացել գրադարանը" },
      { command: "help", description: "Օգնություն և կապ" },
      ...(settings().relay ? [
        { command: "contact", description: "Հարց կամ առաջարկ" },
        { command: "support", description: "Տեխնիկական խնդիր" },
        { command: "place", description: "Ուղարկել սրբավայր քարտեզի համար" },
      ] : []),
    ],
  });
  return hook;
}

/**
 * Re-points the webhook when it doesn't yet ask for every update the site needs (once a day, from
 * the cron): a deploy that adds an update type then takes effect without a visit to /admin.
 */
export async function ensureWebhookUpdates() {
  const { token, site } = settings();
  if (!token) return;
  const info = await callTelegram(token, "getWebhookInfo", {});
  const result = info.result as { url?: string; allowed_updates?: string[] } | undefined;
  if (!info.ok || result?.url !== `${site}/telegram/webhook`) return;
  const allowed = result.allowed_updates ?? ["message"];
  if (WEBHOOK_UPDATES.every((type) => allowed.includes(type))) return;
  await callTelegram(token, "setWebhook", { url: `${site}/telegram/webhook`, secret_token: await webhookSecret(token), allowed_updates: WEBHOOK_UPDATES });
}

export async function botStatus() {
  const { token, site } = settings();
  if (!token) return null;
  const info = await callTelegram(token, "getWebhookInfo", {});
  const result = info.result as { url?: string; last_error_message?: string; pending_update_count?: number } | undefined;
  return { connected: result?.url === `${site}/telegram/webhook`, url: result?.url ?? "", lastError: result?.last_error_message ?? null };
}

// Ինչ է անում այս ֆայլը. բոտի webhook-ը կայքին միացնելը, հրամանների ցանկը, օրական ստուգումը և բոտի վիճակը ադմինի համար։
// Կանչում է telegram-bot-replies.server.ts մուտքը (ադմինի էջը, workers/app.ts-ի cron-ը)։
