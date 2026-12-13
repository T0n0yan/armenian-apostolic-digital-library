import { ACTIVE_LABELS, isPlaceKind, PLACE_KINDS } from "../../utils/places";
import { clergyExample } from "../../utils/clergy-titles";
import { ACCESS_HINT, ACCESS_PARTS, accessButton, accessText, OTHER_ROLE } from "../../utils/place-answers";
import { PLACE_CHOICES, PLACE_TEXT } from "../../utils/support-relay";
import { applies, cancelRow, discard, list, noKeyboard, ORDER, readDraft, readSubmission, replyKeyboard, senderName, TEXTS, writeDraft, type Call, type Draft, type Reader, type Step, type Submission } from "./model.server";
import { REGION_ROWS } from "./location.server";

function clergyKeyboard(any: boolean, editing: boolean) {
  const roles: string[] = [...PLACE_CHOICES.clergy];
  // Two ranks a row, «Այլ ծառայող» on its own.
  const rows = Array.from({ length: Math.ceil((roles.length - 1) / 2) }, (_, index) => roles.slice(index * 2, Math.min(index * 2 + 2, roles.length - 1)));
  return replyKeyboard([...rows, [OTHER_ROLE], [any ? PLACE_TEXT.done : PLACE_TEXT.unknown], ...(editing && !any ? [[PLACE_TEXT.back]] : [])]);
}

/** Asks the question of a step, with the buttons that step takes. */
export async function ask(call: Call, db: D1Database, chat: number, reader: Reader, draft: Draft, prefix?: string) {
  const row = await readSubmission(db, draft.submission);
  if (!row) return;
  // Questions are numbered among those this place gets (a chapel isn't asked about the Liturgy).
  const number = draft.mode === null ? ORDER.filter((step) => step !== "credit" && step !== "review" && applies(step, row)).indexOf(draft.step) + 1 : 0;
  const say = (text: string, reply_markup: unknown) => call("sendMessage", {
    chat_id: chat, text: [prefix, number ? `${number} · ${text}` : text].filter(Boolean).join("\n\n"), reply_markup,
  });
  const editing = draft.mode !== null;
  // Changing one answer from the review: «Հետ» returns to it unchanged instead of skipping on.
  const back = editing ? [[PLACE_TEXT.back]] : [];
  switch (draft.step) {
    case "name": return say(PLACE_TEXT.askName, replyKeyboard(back, "Անունը…"));
    case "kind": {
      const [church, monastery, chapel, complex, shrine] = PLACE_CHOICES.kind.map(([label]) => label);
      return say(PLACE_TEXT.askKind, replyKeyboard([[church, monastery], [chapel, complex], [shrine, PLACE_TEXT.unknown], ...back], "Կամ գրեք ձեր բառերով…"));
    }
    case "location": return say(PLACE_TEXT.askLocation, {
      keyboard: [[{ text: PLACE_TEXT.shareLocation, request_location: true }], ...back.map((line) => line.map((text) => ({ text }))), cancelRow],
      resize_keyboard: true, is_persistent: true,
    });
    case "region": return say(PLACE_TEXT.askRegion, replyKeyboard([...REGION_ROWS, ...(editing ? back : [[PLACE_TEXT.unknown]])], "Մարզը, բնակավայրը…"));
    case "photos": return editing
      ? say(PLACE_TEXT.editPhotos, replyKeyboard([[PLACE_TEXT.ready], [PLACE_TEXT.clearPhotos]]))
      : say(PLACE_TEXT.askPhotos, replyKeyboard([[PLACE_TEXT.next], [PLACE_TEXT.noPhotos]]));
    case "active": {
      const [yes, no, renovation] = PLACE_CHOICES.active.map(([label]) => label);
      return say(PLACE_TEXT.askActive, replyKeyboard([[yes], [no, renovation], [PLACE_TEXT.unknown], ...back]));
    }
    case "clergy": {
      if (draft.pending) {
        return say(draft.pending === OTHER_ROLE ? PLACE_TEXT.askClergyOther : `${draft.pending}. ${clergyExample(draft.pending) || PLACE_TEXT.askClergyName}`, replyKeyboard([], "Անունը…"));
      }
      return say(row.clergy ? PLACE_TEXT.askClergyMore : PLACE_TEXT.askClergy, clergyKeyboard(Boolean(row.clergy), editing));
    }
    case "access":
    case "road":
    case "ramp":
    case "entrance": {
      // Ամեն տարբերակ՝ իր տողում, «Թեքահարթակ»-ի երկուսը՝ կողք կողքի։
      const part = ACCESS_PARTS.find((item) => item.key === draft.step)!;
      const buttons = part.options.map(accessButton);
      const rows = buttons.length === 2 ? [buttons] : buttons.map((button) => [button]);
      return say(`${part.ask}\n${ACCESS_HINT}`, replyKeyboard([...rows, [PLACE_TEXT.unknown], ...back], "Կամ նկարագրեք…"));
    }
    case "credit": {
      const name = senderName(reader);
      return say(PLACE_TEXT.askCredit, replyKeyboard([...(name ? [[`Այո՝ «${name}»`]] : []), [PLACE_TEXT.anonymous], ...back], "Կամ գրեք անունը…"));
    }
    case "review": return showReview(call, chat, row);
    default: {
      // Services: first whether there are any, then (if so) when.
      if (draft.step === "services" && !editing && !draft.pending) {
        return say(PLACE_TEXT.askServicesHeld, replyKeyboard([[PLACE_TEXT.yes, PLACE_TEXT.no], [PLACE_TEXT.unknown]]));
      }
      const question = TEXTS[draft.step];
      const finish = draft.step === "history" ? PLACE_TEXT.skip : PLACE_TEXT.unknown;
      return say(question.ask, replyKeyboard(editing ? back : [...question.quick.map((answer) => [answer]), [finish]], question.placeholder));
    }
  }
}

/** Moves to the next question that applies, or back to the review when an answer was being changed. */
export async function advance(call: Call, db: D1Database, chat: number, reader: Reader, draft: Draft, prefix?: string) {
  let step: Step = "review";
  if (draft.mode === null && draft.step !== "review") {
    const row = await readSubmission(db, draft.submission);
    if (!row) return;
    step = ORDER.slice(ORDER.indexOf(draft.step) + 1).find((candidate) => applies(candidate, row)) ?? "review";
  }
  const next: Draft = { ...draft, step, mode: step === "review" ? null : draft.mode, pending: null };
  await writeDraft(db, reader.id, next);
  if (step === "review") await call("sendMessage", { chat_id: chat, text: prefix ?? PLACE_TEXT.reviewIntro, reply_markup: noKeyboard });
  await ask(call, db, chat, reader, next, step === "review" ? undefined : prefix);
}

export const short = (text: string, limit: number) => (text.length > limit ? `${text.slice(0, limit - 1)}…` : text);

/** The whole submission as text: for the reader's review and for the team. */
export function describeSubmission(row: Submission, limit = 700, forTeam = false) {
  const photos = list(row.photos_json).length;
  const videos = list(row.videos_json).length;
  const value = (text: string) => (text ? short(text, limit) : "—");
  if (forTeam) return teamSummary(row, limit);
  const lines = [
    `📍 «${row.place_name}»`,
    `🏛 Տեսակը՝ ${isPlaceKind(row.kind) ? PLACE_KINDS[row.kind] : row.kind_note || "—"}`,
    row.latitude === null || row.longitude === null ? "🗺 Տեղը՝ նշված չէ" : forTeam ? `🗺 Տեղը՝ ${row.latitude.toFixed(5)}, ${row.longitude.toFixed(5)}` : "🗺 Տեղը՝ նշված է ✓",
    `🏞 Մարզը՝ ${row.region || "—"}`,
    `📷 Լուսանկարներ՝ ${photos}${videos ? `, տեսանյութ՝ ${videos}` : ""}`,
    applies("active", row) ? `✝️ Կարգավիճակը՝ ${ACTIVE_LABELS[row.active] ?? "—"}` : "",
    applies("liturgy", row) ? `🕊 Սուրբ Պատարագ՝ ${value(row.liturgy)}` : "",
    applies("services", row) ? `🕯 Ժամերգություններ՝ ${value(row.services)}` : "",
    applies("clergy", row) ? `🙏 Ծառայողներ՝${row.clergy ? `\n${short(row.clergy, limit)}` : " —"}` : "",
    applies("hours", row) ? `🕘 Բաց է՝ ${value(row.open_hours)}` : "",
    `♿ Ճանապարհը և մուտքը՝${row.accessibility ? `\n${accessText(row.accessibility)}` : " —"}`,
    `📜 Պատմությունը՝ ${value(row.notes)}`,
    `👤 Անունը կայքում՝ ${row.credit && row.credit_name ? `«${row.credit_name}»` : "չի նշվի (անանուն)"}`,
  ];
  return lines.filter(Boolean).join("\n\n");
}

export const reviewButtons = {
  inline_keyboard: [
    [{ text: "✅ Ուղարկել", callback_data: "place:send" }],
    [{ text: "✏️ Փոխել կամ լրացնել", callback_data: "place:edit" }],
    [{ text: "✖️ Չեղարկել", callback_data: "place:cancel" }],
  ],
};

export function showReview(call: Call, chat: number, row: Submission) {
  return call("sendMessage", { chat_id: chat, text: `${PLACE_TEXT.reviewTitle}\n\n${describeSubmission(row)}`, reply_markup: reviewButtons });
}

/** /place: starts again from the first question. */
export async function startPlace(call: Call, db: D1Database, chat: number, reader: Reader | number) {
  const from = typeof reader === "number" ? { id: reader } : reader;
  await discard(db, from.id, await readDraft(db, from.id));
  const created = await db.prepare("INSERT INTO place_submissions (telegram_id, sender_name) VALUES (?, ?) RETURNING id")
    .bind(from.id, senderName(from) || "Անանուն").first<{ id: number }>();
  if (!created) return;
  const draft: Draft = { step: "name", mode: null, submission: created.id, pending: null };
  await writeDraft(db, from.id, draft);
  await call("sendMessage", { chat_id: chat, text: PLACE_TEXT.start });
  await ask(call, db, chat, from, draft);
}
/** Posts a sent submission in the team's places topic: the details, the pin, then the pictures. */
/** The team's copy: only what was answered, one line each, the place as a map link. */
export function teamSummary(row: Submission, limit: number) {
  const field = (label: string, text: string) => (text ? `${label}՝ ${short(text, limit)}` : "");
  return [
    `📍 «${row.place_name}»`,
    field("🏛 Տեսակը", isPlaceKind(row.kind) ? PLACE_KINDS[row.kind] : row.kind_note),
    field("🏞 Մարզը", row.region),
    row.latitude !== null && row.longitude !== null ? `🗺 https://maps.google.com/?q=${row.latitude.toFixed(5)},${row.longitude.toFixed(5)}` : "",
    applies("active", row) ? field("✝️ Կարգավիճակը", ACTIVE_LABELS[row.active] ?? "") : "",
    applies("liturgy", row) ? field("🕊 Սուրբ Պատարագ", row.liturgy) : "",
    applies("services", row) ? field("🕯 Ժամերգություններ", row.services) : "",
    applies("clergy", row) && row.clergy ? `🙏 Ծառայողներ՝\n${short(row.clergy, limit)}` : "",
    applies("hours", row) ? field("🕘 Բաց է", row.open_hours) : "",
    row.accessibility ? accessText(row.accessibility) : "",
    field("📜 Պատմությունը", row.notes),
    `👤 Կայքում՝ ${row.credit && row.credit_name ? `«${row.credit_name}»` : "անանուն"}`,
  ].filter(Boolean).join("\n");
}

// Ինչ է անում այս ֆայլը. /place-ի ամեն հարցը իր կոճակներով, հաջորդ հարցին անցնելը, ամբողջ լրացման տեքստը (ընթերցողի և թիմի համար), /place-ի սկիզբը։
// Կանչում են place-intake/continue.server.ts, place-intake/review.server.ts և place-intake.server.ts մուտքը։
