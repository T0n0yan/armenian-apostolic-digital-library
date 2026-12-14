import { insideArmenia } from "../../utils/places";
import { ACCESS_BUTTONS, accessValue, addServant, setAccessPart } from "../../utils/place-answers";
import { PLACE_CHOICES, PLACE_TEXT } from "../../utils/support-relay";
import { normalizeRegion } from "../../utils/place-regions";
import { discard, isUnknown, MAX_PICTURES, MAX_TEXT, noKeyboard, readDraft, readSubmission, replyKeyboard, TEXTS, writeDraft, type Call, type Draft, type Incoming, type Target } from "./model.server";
import { pointFromText, regionFor } from "./location.server";
import { advance, ask, showReview } from "./questions.server";

const BUTTONS = new Set<string>([
  PLACE_TEXT.cancel, PLACE_TEXT.next, PLACE_TEXT.done, PLACE_TEXT.skip, PLACE_TEXT.unknown, PLACE_TEXT.noPhotos, PLACE_TEXT.ready,
  PLACE_TEXT.clearPhotos, PLACE_TEXT.anonymous, PLACE_TEXT.shareLocation, PLACE_TEXT.back, ...PLACE_TEXT.legacy,
  ...PLACE_CHOICES.kind.map(([label]) => label), ...PLACE_CHOICES.active.map(([label]) => label), ...ACCESS_BUTTONS,
  ...PLACE_CHOICES.clergy, ...Object.values(TEXTS).flatMap((question) => question.quick),
]);

/**
 * A message in the bot's chat while a /place draft is open: the answer to the current question.
 * Returns false when no draft is open (the message is an ordinary one) — except a press of one of
 * /place's own buttons left on the keyboard, which is answered here and never reaches the team.
 */
export async function continuePlace(call: Call, db: D1Database, _target: Target, message: Incoming, fetcher: typeof fetch = fetch) {
  const reader = message.from;
  const chat = message.chat.id;
  const text = message.text?.trim() ?? "";
  const draft = await readDraft(db, reader.id);
  if (!draft) {
    if (!BUTTONS.has(text) && !text.startsWith("Այո՝ «")) return false;
    await call("sendMessage", { chat_id: chat, text: PLACE_TEXT.stale, reply_markup: noKeyboard });
    return true;
  }
  if (text === PLACE_TEXT.cancel) {
    await discard(db, reader.id, draft);
    await call("sendMessage", { chat_id: chat, text: PLACE_TEXT.cancelled, reply_markup: noKeyboard });
    return true;
  }
  if (text === PLACE_TEXT.back && draft.mode !== null) {
    await advance(call, db, chat, reader, draft, "↩️ Առանց փոփոխության։");
    return true;
  }
  const update = (sql: string, ...values: unknown[]) => db.prepare(`UPDATE place_submissions SET ${sql} WHERE id = ?`).bind(...values, draft.submission).run();
  const again = (reply: string) => call("sendMessage", { chat_id: chat, text: reply }).then(() => true);
  const next = (prefix?: string) => advance(call, db, chat, reader, draft, prefix).then(() => true);

  switch (draft.step) {
    case "name": {
      if (isUnknown(text)) return again(PLACE_TEXT.nameUnknown);
      if (!text || BUTTONS.has(text)) return ask(call, db, chat, reader, draft).then(() => true);
      await update("place_name = ?", text.slice(0, 120));
      return next();
    }
    case "kind": {
      // A button, «Չգիտեմ», or the reader's own words («Հեթանոսական տաճար») for the team to sort out.
      const kind = PLACE_CHOICES.kind.find(([label]) => label === text)?.[1];
      if (!kind && !text) return again(PLACE_TEXT.kindHelp);
      const note = kind || isUnknown(text) ? "" : text.slice(0, 120);
      await update("kind = ?, kind_note = ?", kind ?? "", note);
      return next();
    }
    case "location": {
      let point = message.location ?? (text ? await pointFromText(text, fetcher) : null);
      if (!point) return again(PLACE_TEXT.locationHelp);
      // Coordinates typed the other way round («44.29, 40.16»).
      if (!insideArmenia(point.latitude, point.longitude) && insideArmenia(point.longitude, point.latitude)) point = { latitude: point.longitude, longitude: point.latitude };
      if (!insideArmenia(point.latitude, point.longitude)) return again(PLACE_TEXT.outside);
      const region = await regionFor(point, fetcher);
      await update("latitude = ?, longitude = ?, region = CASE WHEN ? = '' THEN region ELSE ? END", point.latitude, point.longitude, region, region);
      return next(region ? `${PLACE_TEXT.locationDone} ${region}` : PLACE_TEXT.locationDone);
    }
    case "region": {
      if (isUnknown(text)) return next();
      const words = text.slice(0, 120);
      if (!words || BUTTONS.has(words)) return again(PLACE_TEXT.textHelp);
      // Միայն 11 մարզերից մեկը (կոճակով կամ գրելով)։ «Գ. Առինջ»-ի պես տեքստն առանց մարզի չի պահվում։
      const region = normalizeRegion(words);
      if (!region) return again(PLACE_TEXT.regionHelp);
      await update("region = ?", region);
      return next();
    }
    case "photos": {
      if (text === PLACE_TEXT.next || text === PLACE_TEXT.noPhotos || text === PLACE_TEXT.ready) return next();
      if (text === PLACE_TEXT.clearPhotos) {
        await update("photos_json = '[]', videos_json = '[]'");
        return again("🗑 Լուսանկարները ջնջված են։ Ուղարկեք նորերը կամ սեղմեք «✔️ Պատրաստ է»։");
      }
      const photo = message.photo?.length ? message.photo[message.photo.length - 1].file_id : null;
      const video = message.video?.file_id ?? null;
      if (!photo && !video) return again(PLACE_TEXT.photosHelp);
      // Atomic, since an album arrives as several messages at once: no row back means the limit is reached.
      const row = await db.prepare(
        `UPDATE place_submissions SET
           photos_json = CASE WHEN ?1 IS NULL THEN photos_json ELSE json_insert(photos_json, '$[#]', ?1) END,
           videos_json = CASE WHEN ?2 IS NULL THEN videos_json ELSE json_insert(videos_json, '$[#]', ?2) END
         WHERE id = ?4 AND json_array_length(photos_json) + json_array_length(videos_json) < ?3
         RETURNING json_array_length(photos_json) + json_array_length(videos_json) AS count`,
      ).bind(photo, video, MAX_PICTURES, draft.submission).first<{ count: number }>();
      if (!row) return true;
      // Only the first picture and the last one allowed get an answer, not every picture of an album.
      if (row.count === 1) await call("sendMessage", {
        chat_id: chat, text: PLACE_TEXT.photoReceived,
        reply_markup: draft.mode ? replyKeyboard([[PLACE_TEXT.ready], [PLACE_TEXT.clearPhotos]]) : replyKeyboard([[PLACE_TEXT.next]]),
      });
      if (row.count === MAX_PICTURES) await again(PLACE_TEXT.tooMany);
      await writeDraft(db, reader.id, draft);
      return true;
    }
    case "active": {
      const active = isUnknown(text) ? "" : PLACE_CHOICES.active.find(([label]) => label === text)?.[1];
      if (active === undefined) return again(PLACE_TEXT.kindHelp);
      await update("active = ?", active);
      return next();
    }
    case "clergy": {
      if (!draft.pending && (text === PLACE_TEXT.done || isUnknown(text))) return next();
      // A role, also instead of the one picked before: its person's name comes next.
      if ((PLACE_CHOICES.clergy as readonly string[]).includes(text)) {
        const picked: Draft = { ...draft, pending: text };
        await writeDraft(db, reader.id, picked);
        await ask(call, db, chat, reader, picked);
        return true;
      }
      const words = (message.text ?? "").trim();
      if (!words || BUTTONS.has(words)) return again(PLACE_TEXT.clergyHelp);
      const row = await readSubmission(db, draft.submission);
      const clergy = addServant(row?.clergy ?? "", draft.pending, words.slice(0, 160));
      await update("clergy = ?", clergy.slice(0, MAX_TEXT));
      const added: Draft = { ...draft, pending: null };
      await writeDraft(db, reader.id, added);
      await ask(call, db, chat, reader, added, `✅ Ավելացվեց։\n\n${clergy}`);
      return true;
    }
    case "access":
    case "road":
    case "ramp":
    case "entrance": {
      if (isUnknown(text)) return next();
      const words = (message.text ?? "").trim();
      if (!words) return again(PLACE_TEXT.textHelp);
      const row = await readSubmission(db, draft.submission);
      await update("accessibility = ?", setAccessPart(row?.accessibility ?? "", draft.step, accessValue(draft.step, words.slice(0, 300))));
      return next();
    }
    case "credit": {
      const words = text.slice(0, 60);
      if (!words) return ask(call, db, chat, reader, draft).then(() => true);
      const named = words !== PLACE_TEXT.anonymous;
      const name = /^Այո՝ «(.+)»$/u.exec(words)?.[1] ?? words;
      await update("credit = ?, credit_name = ?", named ? 1 : 0, named ? name : "");
      return next(PLACE_TEXT.reviewIntro);
    }
    case "review": {
      // The review waits for its buttons; anything typed shows it again.
      const row = await readSubmission(db, draft.submission);
      if (row) await showReview(call, chat, row);
      return true;
    }
    default: {
      const question = TEXTS[draft.step];
      const column = question.column;
      if (text === PLACE_TEXT.skip || text === PLACE_TEXT.next || isUnknown(text)) return next();
      if (draft.step === "services" && !draft.mode && !draft.pending) {
        if (text === PLACE_TEXT.no) {
          await update("services = ?", PLACE_TEXT.noServices);
          return next();
        }
        if (text === PLACE_TEXT.yes) {
          const when: Draft = { ...draft, pending: "when" };
          await writeDraft(db, reader.id, when);
          await ask(call, db, chat, reader, when);
          return true;
        }
      }
      // A ready answer («Ամեն կիրակի») is the whole answer.
      if (question.quick.includes(text)) {
        await update(`${column} = ?`, text);
        return next();
      }
      const words = (message.text ?? message.caption ?? "").trim();
      if (!words || BUTTONS.has(words)) return again(PLACE_TEXT.textHelp);
      if (draft.mode === "replace") await update(`${column} = substr(?, 1, ${MAX_TEXT})`, words);
      else await update(`${column} = substr(CASE WHEN ${column} = '' THEN ? ELSE ${column} || char(10) || ? END, 1, ${MAX_TEXT})`, words, words);
      // One message answers the question (more can be added from the review).
      return next(draft.mode ? "✍️ Պահպանված է։" : undefined);
    }
  }
}

// Ինչ է անում այս ֆայլը. ընթերցողի հաղորդագրությունը /place-ի ընթացքում՝ որպես ընթացիկ հարցի պատասխան (տեքստ, տեղ, նկար, կոճակ)։
// Կանչում է place-intake.server.ts մուտքը (բոտի պատասխանները՝ telegram-bot-replies.server.ts)։
