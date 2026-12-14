import { PLACE_TEXT, relayHeader } from "../../utils/support-relay";
import { applies, discard, FIELD_LABELS, isTextStep, list, MAX_PICTURES, noKeyboard, readDraft, readSubmission, replyKeyboard, TEXTS, writeDraft, type Call, type Draft, type Mode, type Query, type Reader, type Step, type Submission, type Target } from "./model.server";
import { advance, ask, describeSubmission, reviewButtons, short, teamSummary } from "./questions.server";

// A photo's caption may hold 1024 characters.
const CAPTION_LIMIT = 1024;

/**
 * Posts a sent submission in the team's places topic as one message: the photos as an album whose
 * caption is the summary (or the summary alone when there are none). An admin's reply to it reaches
 * the sender (#u… in the text).
 */
async function deliver(call: Call, target: Target, row: Submission, from: Reader) {
  const hint = "↩️ Պատասխանելու համար՝ Reply արեք այս հաղորդագրությանը։";
  const full = `${relayHeader("📍 Սրբավայր", from)}\n\n${teamSummary(row, 400)}\n\n${hint}`;
  const media = [...list(row.photos_json).map((media) => ({ type: "photo", media })), ...list(row.videos_json).map((media) => ({ type: "video", media }))].slice(0, MAX_PICTURES);
  const caption = full.length <= CAPTION_LIMIT ? full
    : `${relayHeader("📍 Սրբավայր", from)}\n\n${short(teamSummary(row, 120), CAPTION_LIMIT - hint.length - 40)}\n\nԱմբողջը՝ /admin/places\n${hint}`;
  const send = (to: Target) => media.length === 0 ? call("sendMessage", { ...to, text: short(full, 4096), link_preview_options: { is_disabled: true } })
    : media.length === 1 ? call(media[0].type === "photo" ? "sendPhoto" : "sendVideo", { ...to, [media[0].type]: media[0].media, caption })
    : call("sendMediaGroup", { ...to, media: media.map((item, index) => (index === 0 ? { ...item, caption } : item)) });
  const posted = await send(target);
  // The places topic may be missing (deleted, or not made yet): then the group's General topic.
  if (!posted.ok && target.message_thread_id) await send({ chat_id: target.chat_id });
}

/** The review's buttons (place:send, place:edit, place:cancel, place:back, place:field:<step>, place:text:<mode>). */
export async function answerPlaceCallback(call: Call, db: D1Database, target: Target, query: Query) {
  const data = query.data ?? "";
  const chat = query.message?.chat.id ?? query.from.id;
  const messageId = query.message?.message_id;
  const draft = await readDraft(db, query.from.id);
  const edit = (text: string, reply_markup?: unknown) => messageId
    ? call("editMessageText", { chat_id: chat, message_id: messageId, text, ...(reply_markup ? { reply_markup } : {}) })
    : Promise.resolve();
  if (!draft) {
    await call("answerCallbackQuery", { callback_query_id: query.id, text: PLACE_TEXT.stale, show_alert: true });
    if (messageId) await call("editMessageReplyMarkup", { chat_id: chat, message_id: messageId, reply_markup: { inline_keyboard: [] } });
    return;
  }
  await call("answerCallbackQuery", { callback_query_id: query.id });
  const row = await readSubmission(db, draft.submission);
  if (!row) return;

  if (data === "place:cancel") {
    await discard(db, query.from.id, draft);
    await edit("✖️ Չեղարկված է։");
    await call("sendMessage", { chat_id: chat, text: PLACE_TEXT.cancelled, reply_markup: noKeyboard });
    return;
  }
  if (data === "place:send") {
    if (draft.step !== "review") return;
    await db.prepare("UPDATE place_submissions SET submitted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(row.id).run();
    await db.prepare("DELETE FROM bot_place_drafts WHERE telegram_id = ?").bind(query.from.id).run();
    await edit(`✅ Ուղարկված է\n\n${describeSubmission(row)}`);
    await call("sendMessage", { chat_id: chat, text: PLACE_TEXT.sent, reply_markup: noKeyboard });
    await deliver(call, target, row, query.from);
    return;
  }
  if (data === "place:edit") {
    const fields = FIELD_LABELS.filter(([step]) => step === "region" || applies(step, row));
    const rows = [];
    for (let index = 0; index < fields.length; index += 2) {
      rows.push(fields.slice(index, index + 2).map(([step, label]) => ({ text: label, callback_data: `place:field:${step}` })));
    }
    await edit(PLACE_TEXT.chooseField, { inline_keyboard: [...rows, [{ text: "← Հետ", callback_data: "place:back" }]] });
    return;
  }
  if (data === "place:back") {
    await writeDraft(db, query.from.id, { ...draft, step: "review", mode: null, pending: null });
    await edit(`${PLACE_TEXT.reviewTitle}\n\n${describeSubmission(row)}`, reviewButtons);
    return;
  }
  const field = /^place:field:([a-z]+)$/u.exec(data)?.[1] as Step | undefined;
  if (field && FIELD_LABELS.some(([step]) => step === field) && (field === "region" || applies(field, row))) {
    await edit(`✏️ ${FIELD_LABELS.find(([step]) => step === field)?.[1]}`);
    const current = isTextStep(field) ? String(row[TEXTS[field].column] ?? "") : field === "clergy" ? row.clergy : "";
    if ((isTextStep(field) || field === "clergy") && current) {
      // Something is written already: add to it, write it anew, or clear it.
      await writeDraft(db, query.from.id, { ...draft, step: field, mode: "edit", pending: null });
      await call("sendMessage", {
        chat_id: chat, text: `${PLACE_TEXT.editText}\n\n${short(current, 3500)}`,
        reply_markup: { inline_keyboard: [
          [{ text: "➕ Ավելացնել", callback_data: "place:text:append" }, { text: "✏️ Գրել նորից", callback_data: "place:text:replace" }],
          [{ text: "🗑 Ջնջել", callback_data: "place:text:clear" }, { text: "← Հետ", callback_data: "place:back" }],
        ] },
      });
      return;
    }
    const next: Draft = { ...draft, step: field, mode: isTextStep(field) ? "append" : "edit", pending: null };
    await writeDraft(db, query.from.id, next);
    await ask(call, db, chat, query.from, next);
    return;
  }
  const textMode = /^place:text:(append|replace|clear)$/u.exec(data)?.[1];
  if (textMode && (isTextStep(draft.step) || draft.step === "clergy")) {
    const column = draft.step === "clergy" ? "clergy" : TEXTS[draft.step].column;
    if (messageId) await call("editMessageReplyMarkup", { chat_id: chat, message_id: messageId, reply_markup: { inline_keyboard: [] } });
    if (textMode === "clear" || (textMode === "replace" && draft.step === "clergy")) {
      await db.prepare(`UPDATE place_submissions SET ${column} = '' WHERE id = ?`).bind(draft.submission).run();
    }
    if (textMode === "clear") {
      await advance(call, db, chat, query.from, { ...draft, mode: "edit" }, "🗑 Ջնջված է։");
      return;
    }
    if (draft.step === "clergy") {
      // The people serving are added by role again, until «Վերջ».
      const next: Draft = { ...draft, mode: "edit", pending: null };
      await writeDraft(db, query.from.id, next);
      await ask(call, db, chat, query.from, next);
      return;
    }
    const next: Draft = { ...draft, mode: textMode as Mode };
    await writeDraft(db, query.from.id, next);
    await call("sendMessage", { chat_id: chat, text: textMode === "append" ? PLACE_TEXT.writeAppend : PLACE_TEXT.writeReplace, reply_markup: replyKeyboard([[PLACE_TEXT.back]]) });
  }
}

// Ինչ է անում այս ֆայլը. ամփոփման կոճակները (ուղարկել, փոխել, չեղարկել) և ուղարկված լրացումը թիմի խմբին հասցնելը։
// Կանչում է place-intake.server.ts մուտքը (բոտի պատասխանները՝ telegram-bot-replies.server.ts)։
