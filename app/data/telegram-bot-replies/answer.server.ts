import { CONTACT_EMAIL, SUPPORT_EMAIL } from "../../utils/contact";

import { answerPlaceCallback, continuePlace, startPlace } from "../place-intake.server";
import { isLibraryPath } from "../../utils/material-path";
import { hasReaderContent, readerIdFrom, registeredHeader, relayedText, SUPPORT_PROMPTS, supportHeader, supportKindFor } from "../../utils/support-relay";
import { callTelegram, settings, type Message, type Update } from "./telegram.server";

/**
 * Replies in the bot's private chat: /start greets the reader with a button that opens the
 * library (or the material a link pointed to, /start psalm_169), /help explains what the bot
 * does and where to ask for help. Anything else gets the same short help.
 */
export async function answerUpdate(update: Update) {
  const { token, site, support, relay, db } = settings();
  const call = (method: string, body: unknown) => callTelegram(token ?? "", method, body);
  const places = relay ? { chat_id: relay.chat, message_thread_id: relay.places } : null;
  if (token && places && db && update.callback_query?.data?.startsWith("place:")) {
    await answerPlaceCallback(call, db, places, update.callback_query);
    return;
  }
  // The buttons under /start and /help: the same as /contact, /support and /place.
  const pressed = update.callback_query;
  if (token && relay && pressed?.data?.startsWith("menu:")) {
    await call("answerCallbackQuery", { callback_query_id: pressed.id });
    const chat = pressed.message?.chat.id ?? pressed.from.id;
    if (pressed.data === "menu:place" && places && db) await startPlace(call, db, chat, pressed.from);
    else if (pressed.data === "menu:contact" || pressed.data === "menu:support") {
      await call("sendMessage", {
        chat_id: chat, text: SUPPORT_PROMPTS[pressed.data === "menu:support" ? "support" : "contact"],
        reply_markup: { force_reply: true, input_field_placeholder: "Ձեր հաղորդագրությունը…" },
      });
    }
    return;
  }
  const message = update.message;
  if (!token || !message) return;
  if (message.chat.type === "group" || message.chat.type === "supergroup") return answerGroup(token, relay, message);
  if (message.chat.type !== "private") return;
  const text = (message.text ?? "").trim();
  const [command, payload = ""] = text.split(/\s+/u, 2);
  const name = message.from?.first_name?.trim();

  // /place: a reader sends a church or shrine for the map; their messages go to the places topic
  // until they press «Ավարտել».
  if (places && db && message.from && (command === "/place" || (command === "/start" && payload === "place"))) {
    await startPlace(call, db, message.chat.id, message.from);
    return;
  }
  if (places && db && message.from && !text.startsWith("/") && await continuePlace(call, db, places, { ...message, from: message.from })) return;
  // /support, /contact, or the group welcome's «Գրել մեզ» button (t.me/bot?start=contact).
  const asks = command === "/start" && (payload === "contact" || payload === "support") ? `/${payload}` : command;
  if (relay && (asks === "/support" || asks === "/contact")) {
    await callTelegram(token, "sendMessage", {
      chat_id: message.chat.id,
      text: SUPPORT_PROMPTS[asks === "/support" ? "support" : "contact"],
      reply_markup: { force_reply: true, input_field_placeholder: "Ձեր հաղորդագրությունը…" },
    });
    return;
  }
  // Մարդը մուտք է գործել կայք կամ Mini App Telegram-ով. Telegram-ը բոտին ուղարկում է ծառայողական
  // նշան՝ Mini App-ից write_access_allowed, կայքից (oauth)՝ connected_website։ Դա հարց չէ. գնում է
  // «Գրանցվածներ» բաժին (եթե id-ն դեռ չկա՝ General), մարդուն ոչինչ չենք գրում։
  if (message.write_access_allowed || message.connected_website) {
    if (!relay || !message.from) return;
    const text = registeredHeader(message.write_access_allowed ?? {}, message.from);
    const posted = await callTelegram(token, "sendMessage", { chat_id: relay.chat, message_thread_id: relay.registered, text });
    if (!posted.ok && relay.registered) await callTelegram(token, "sendMessage", { chat_id: relay.chat, text });
    return;
  }
  // Anything that isn't a command is a message for the team. Ծառայողական նշանները (առանց տեքստի և
  // մեդիայի) չեն ուղարկվում. դրանք դատարկ «Հարց կամ առաջարկ» էին դառնում։
  if (relay && message.from && !text.startsWith("/") && hasReaderContent(message)) {
    const kind = supportKindFor(message.reply_to_message?.text);
    const header = supportHeader(kind, message.from);
    const target = { chat_id: relay.chat, message_thread_id: relay.topics[kind] };
    const captioned = message.photo || message.video || message.document || message.audio || message.voice || message.animation;
    const sent = message.text
      ? await callTelegram(token, "sendMessage", { ...target, text: relayedText(header, message.text, 4096) })
      : captioned
        ? await callTelegram(token, "copyMessage", { ...target, from_chat_id: message.chat.id, message_id: message.message_id, caption: relayedText(header, message.caption ?? "", 1024) })
        // Stickers, locations… can't carry a caption: the header goes first, the message under it.
        : await callTelegram(token, "sendMessage", { ...target, text: header }).then(async (posted) => posted.ok
          ? callTelegram(token, "copyMessage", { ...target, from_chat_id: message.chat.id, message_id: message.message_id, reply_parameters: { message_id: (posted.result as { message_id: number }).message_id } })
          : posted);
    await callTelegram(token, "sendMessage", {
      chat_id: message.chat.id,
      text: sent.ok ? "Ստացանք ✅ Կպատասխանենք այստեղ՝ որքան հնարավոր է շուտ։" : `Չհաջողվեց ուղարկել 😔 Խնդրում ենք գրել ${SUPPORT_EMAIL}`,
    });
    return;
  }

  if (command === "/start") {
    // A deep link (t.me/bot?start=psalm_169) opens that material.
    // Start parameters can't hold "/": "psalms_22" stands for /psalms/22; old "psalm_169" works too.
    const candidate = `/${payload.replace(/^([a-z-]+)_(?=[0-9])/u, "$1/")}`;
    const path = /^[a-z0-9_-]{1,64}$/u.test(payload) && isLibraryPath(candidate) ? candidate : /^[a-z]+_\d{1,12}$/u.test(payload) && isLibraryPath(`/${payload}`) ? `/${payload}` : "/";
    await callTelegram(token, "sendMessage", {
      chat_id: message.chat.id,
      text: [
        `Բարի գալուստ${name ? `, ${name}` : ""} ✠`,
        "",
        "Apostolic.am-ը նվիրված է Հայաստանյայց Առաքելական Սուրբ Եկեղեցուն. այստեղ կգտնեք՝",
        "• աղոթքներ՝ ըստ օրվա ժամի և առիթի",
        "• սաղմոսներ՝ ձայնագրությամբ",
        "• սրբերի վարքեր և Ավետարանի ուսուցում",
        "• օրվա ընթերցումներ և հարցեր Աստվածաշնչից",
        "",
        "Սեղմեք ներքևի կոճակը՝ գրադարանը բացելու համար։ Կարող եք պահել նյութեր, դնել հիշեցումներ և նշել կարդացածը։",
      ].join("\n"),
      reply_markup: { inline_keyboard: [[{ text: path === "/" ? "📖 Բացել գրադարանը" : "📖 Բացել նյութը", web_app: { url: `${site}${path}` } }], ...(relay ? MENU_ROWS : [])] },
    });
    return;
  }

  await callTelegram(token, "sendMessage", {
    chat_id: message.chat.id,
    text: [
      command === "/help" ? "Ինչով կարող եմ օգնել" : "Ես կարդում եմ միայն հրամաններ 🙂",
      "",
      "📖 Գրադարանը բացելու համար սեղմեք «Գրադարան» կոճակը կամ ներքևի կոճակը։",
      "🔔 Հիշեցումները գալիս են այստեղ՝ ձեր դրած ժամին։",
      "🌐 Կայքը՝ " + site.replace(/^https?:\/\//u, ""),
      "",
      ...(relay
        ? ["✉️ Հարց կամ առաջարկ՝ /contact", "🛠 Տեխնիկական խնդիր՝ /support", "📍 Ուղարկել սրբավայր՝ /place", "", `Էլ. փոստ՝ ${CONTACT_EMAIL}, ${SUPPORT_EMAIL}`]
        : [support ? `Հարցերի և առաջարկների համար՝ ${support}` : `Հարցերի և առաջարկների համար՝ ${CONTACT_EMAIL}`, `Տեխնիկական խնդիրների համար՝ ${SUPPORT_EMAIL}`]),
    ].join("\n"),
    link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[{ text: "📖 Բացել գրադարանը", web_app: { url: `${site}/` } }], ...(relay ? MENU_ROWS : [])] },
  });
}

/** Buttons for writing to the team, under /start and /help (answered in answerUpdate). */
const MENU_ROWS = [
  [{ text: "✉️ Հարց կամ առաջարկ", callback_data: "menu:contact" }, { text: "🛠 Տեխնիկական խնդիր", callback_data: "menu:support" }],
  [{ text: "📍 Ուղարկել սրբավայր", callback_data: "menu:place" }],
];

/**
 * In groups the bot answers only two things: /chatid (so the owner can find the support group's
 * and topics' ids) and, in the support group, an admin's reply to a relayed message, which is
 * copied to that reader.
 */
async function answerGroup(token: string, relay: ReturnType<typeof settings>["relay"], message: Message) {
  const text = (message.text ?? "").trim();
  if (/^\/chatid(@\w+)?$/u.test(text)) {
    await callTelegram(token, "sendMessage", {
      chat_id: message.chat.id,
      message_thread_id: message.is_topic_message ? message.message_thread_id : undefined,
      text: [`chat: ${message.chat.id}`, message.is_topic_message ? `topic: ${message.message_thread_id}` : "topic: General"].join("\n"),
    });
    return;
  }
  const replied = message.reply_to_message;
  const botId = Number(token.split(":")[0]);
  if (!relay || message.chat.id !== relay.chat || !replied || replied.from?.id !== botId || text.startsWith("/")) return;
  const reader = readerIdFrom(replied.text ?? replied.caption);
  if (!reader) return;
  const sent = await callTelegram(token, "copyMessage", { chat_id: reader, from_chat_id: message.chat.id, message_id: message.message_id });
  if (sent.ok) {
    await callTelegram(token, "setMessageReaction", { chat_id: message.chat.id, message_id: message.message_id, reaction: [{ type: "emoji", emoji: "👍" }] });
  } else {
    await callTelegram(token, "sendMessage", {
      chat_id: message.chat.id,
      message_thread_id: message.is_topic_message ? message.message_thread_id : undefined,
      reply_parameters: { message_id: message.message_id },
      text: "❌ Չհաջողվեց ուղարկել. հավանաբար մարդը արգելափակել է բոտը։",
    });
  }
}

// Ինչ է անում այս ֆայլը. բոտի պատասխանները անձնական չատում (/start, /help, /contact, /support, /place, կոճակներ)
// և խմբերում (/chatid, ադմինի պատասխանը ընթերցողին)։ Կանչում է telegram-bot-replies.server.ts մուտքը (webhook-ի route-ը)։
