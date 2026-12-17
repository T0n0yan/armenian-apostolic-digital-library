// Թիմին email՝ Resend-ի միջոցով (դոմենը՝ send.apostolic.am, ստացողը՝ questions@apostolic.am՝ Zoho-ի alias)։
// Բանալին (RESEND_API_KEY) կա միայն պռոդի worker-ում (տիրոջ որոշումը, 2026-12-17). staging-ում email-ը լուռ բաց է թողնվում։
import { env } from "cloudflare:workers";

const FROM = "Apostolic.am <noreply@send.apostolic.am>";
const TEAM = "questions@apostolic.am";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Ուղարկում է նամակ թիմին. վերադարձնում է՝ հասա՞վ։ replyTo-ն դրվում է միայն եթե email է։ */
export async function emailTeam(subject: string, text: string, replyTo?: string) {
  const key = (env as { RESEND_API_KEY?: string }).RESEND_API_KEY;
  if (!key) return false;
  const reply = replyTo?.trim();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [TEAM], subject, text, ...(reply && EMAIL.test(reply) ? { reply_to: reply } : {}) }),
  });
  if (!response.ok) console.error("Resend email failed", response.status);
  return response.ok;
}

// Ինչ է անում այս ֆայլը. թիմին email է ուղարկում Resend-ով. կանչում է church-questions.tsx-ը (հարց հոգևորականին)։
