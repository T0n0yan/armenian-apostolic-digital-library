import { callTelegram, settings } from "./telegram.server";

/** The welcome the bot posts and pins in the main group, until the owner writes their own in /admin. */
export const GROUP_WELCOME = [
  "Բարև, սիրելի՛ քրիստոնյա ☺️🙏",
  "",
  "Խմբում հրապարակվող 📿 աղոթքները, 🎧 ձայնագրված սաղմոսները, 🕊 սրբերի վարքերը, 📖 Ավետարանի ուսուցումները և 🗓 օրվա ընթերցումները հասանելի են նաև մեր թվային գրադարանում ✨",
  "",
  "Գրադարանում կարող ես՝",
  "🔍 արագ որոնել անհրաժեշտ նյութը,",
  "🔖 պահպանել նախընտրած նյութերը,",
  "📝 ստեղծել անձնական նշումներ և 🔔 հիշեցումներ։",
  "",
  "📱 Գրադարանը բացվում է անմիջապես Telegram-ում՝ ներքևի կոճակով 👇",
  "",
  "💬 Հարցերի և առաջարկների համար կարող ես գրել մեզ՝ «Կապ մեզ հետ» կոճակով։",
].join("\n");

/**
 * Posts the welcome with its buttons, without a sound. With `pin`, it is also pinned, again
 * without notifying anyone. Buttons in groups can't open a Mini App directly, so «Բացել
 * Telegram-ում» is the bot's ?startapp link, which opens the library inside Telegram.
 */
/** The welcome text as saved in /admin (site_settings), or the default above. */
export async function readGroupWelcome(db: D1Database) {
  const row = await db.prepare("SELECT value FROM site_settings WHERE key = 'group_welcome'").first<{ value: string }>().catch(() => null);
  return row?.value?.trim() || GROUP_WELCOME;
}

/** Saves the owner's welcome text; an empty text brings the default back. */
export async function saveGroupWelcome(db: D1Database, text: string) {
  const value = text.replace(/\r\n/gu, "\n").trim();
  if (!value || value === GROUP_WELCOME) {
    await db.prepare("DELETE FROM site_settings WHERE key = 'group_welcome'").run();
    return;
  }
  await db.prepare("INSERT INTO site_settings (key, value) VALUES ('group_welcome', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')").bind(value.slice(0, 4000)).run();
}

export async function postGroupWelcome(chatId: string | number, pin: boolean, text = GROUP_WELCOME) {
  const { token, site } = settings();
  if (!token) return { ok: false, description: "TELEGRAM_BOT_TOKEN չկա" };
  const me = await callTelegram(token, "getMe", {});
  const username = (me.result as { username?: string } | undefined)?.username;
  if (!username) return { ok: false, description: me.description ?? "getMe failed" };
  const buttons = { inline_keyboard: [
      [{ text: "📱 Բացել Telegram-ում", url: `https://t.me/${username}?startapp` }],
      [{ text: "🌐 Բացել բրաուզերում", url: site }, { text: "✉️ Կապ մեզ հետ", url: `https://t.me/${username}?start=contact` }],
  ] };
  // With the library's picture (dove and name) on top; a caption holds at most 1024 characters, so
  // a longer text goes as a plain message.
  const sent = text.length <= 1024
    ? await callTelegram(token, "sendPhoto", { chat_id: chatId, photo: `${site}/og-image.png?v=4`, caption: text, disable_notification: true, reply_markup: buttons })
    : await callTelegram(token, "sendMessage", { chat_id: chatId, text, disable_notification: true, link_preview_options: { is_disabled: true }, reply_markup: buttons });
  if (!sent.ok || !pin) return sent;
  const messageId = (sent.result as { message_id: number }).message_id;
  const pinned = await callTelegram(token, "pinChatMessage", { chat_id: chatId, message_id: messageId, disable_notification: true });
  return pinned.ok ? sent : { ok: false, description: `Ուղարկվեց, բայց չամրացվեց. ${pinned.description ?? ""}` };
}

// Ինչ է անում այս ֆայլը. գլխավոր խմբի ողջույնի տեքստը (կարդալ, պահել) և այն խմբում հրապարակելը/ամրացնելը։
// Կանչում է telegram-bot-replies.server.ts մուտքը (ադմինի էջը)։
