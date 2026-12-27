import { env } from "cloudflare:workers";
import { rateKey, withinRateLimit, type RateLimiter } from "../utils/rate-limit";
import { notifyClergyQuestion } from "./clergy-questions-notify.server";
import { emailTeam } from "./email.server";
import { addSubmission, recentSubmissions } from "./questions.server";

export type AskReply = { ok: boolean; error?: string };

/** Մեկ ժամում ամբողջ կայքից ընդունվող հարցերը. սովորական օրը դրա մոտ էլ չի լինում, հեղեղը՝ կանգնում է այստեղ։ */
const HOURLY = 40;
const LATER = "Հիմա շատ հարցեր ենք ստացել։ Ձեր գրածը մնում է այստեղ, ուղարկեք մի քանի րոպեից կամ գրեք Telegram-ով։";

/**
 * Ընթերցողի հարցը։ Մարդը կարող է մի քանի տարբեր հարց գրել իրար հետևից (րոպեում մինչև 6-ը),
 * կրկնված նույն հարցը երկրորդ անգամ չի պահվում և չի ուղարկվում։
 */
export async function receiveQuestion(request: Request): Promise<AskReply> {
  const origin = request.headers.get("origin");
  if (request.method !== "POST" || (origin && origin !== new URL(request.url).origin)) return { ok: false, error: "Սխալ հարցում։" };
  const form = await request.formData().catch(() => null);
  if (!form) return { ok: false, error: "Սխալ հարցում։" };
  // Թակարդ բոտերի համար (մարդը այս դաշտը չի տեսնում)
  if (form.get("website")) return { ok: true };
  const question = String(form.get("question") ?? "").trim();
  if (question.length < 5) return { ok: false, error: "Գրեք հարցը մի քանի բառով։" };
  if (!(await withinRateLimit((env as { ASK_RATE_LIMIT?: RateLimiter }).ASK_RATE_LIMIT, rateKey(request, "ask")))) return { ok: false, error: LATER };
  const { hour, same } = await recentSubmissions(env.DB, question);
  if (same) return { ok: true };
  if (hour >= HOURLY) return { ok: false, error: LATER };
  const contact = String(form.get("contact") ?? "");
  await addSubmission(env.DB, question, contact);
  // Ծանուցում թիմին՝ Telegram («Հարցեր հոգևորականին» թեմա) և email (questions@), որ հարցը չմնա միայն /admin/questions-ում
  const note = `❓ Նոր հարց կայքից (/church/questions)\n\n${question.slice(0, 1500)}${contact.trim() ? `\n\nԿապ՝ ${contact.trim().slice(0, 120)}` : ""}\n\nՊատասխանել՝ /admin/questions`;
  await Promise.all([notifyClergyQuestion(note).catch(() => false), emailTeam("Նոր հարց հոգևորականին", note, contact).catch(() => false)]);
  return { ok: true };
}

// Ինչ է անում այս ֆայլը. ընդունում է ընթերցողի հարցը (/church/questions), պահում և տեղեկացնում թիմին. կանչում է routes/church-v3.tsx-ը։
