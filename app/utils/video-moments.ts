export type VideoQuestion = { seconds: number; time: string; text: string };

/** Տեքստի հարցերը իրենց րոպեներով («05:57 Ինչո՞ւ…»)։ Հաշվվում են միայն րոպեով սկսվող տողերը, ոչ Աստվածաշնչի հղումները տեքստի մեջ։ */
export function videoQuestions(text: string): VideoQuestion[] {
  const questions: VideoQuestion[] = [];
  let open = false;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/[\u200B-\u200D\u2060\uFEFF]/gu, "").trim();
    if (!line) { open = false; continue; }
    const match = /^((?:(\d{1,2}):)?([0-5]?\d):([0-5]\d))(?![\d:])\s+(\S.*)$/u.exec(line);
    if (match) {
      questions.push({ seconds: Number(match[2] ?? 0) * 3600 + Number(match[3]) * 60 + Number(match[4]), time: match[1], text: match[5] });
      open = true;
    } else if (open) questions[questions.length - 1].text += ` ${line}`;
  }
  return questions;
}

/** 521 → «8:41», 3725 → «1:02:05»։ */
export function clockTime(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = String(seconds % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/** Տեսանյութի հղումը տվյալ վայրկյանից՝ /gospel/532?t=521 (0՝ սկզբից, առանց t-ի)։ */
export function momentPath(path: string, seconds: number) {
  const start = Math.floor(seconds);
  return start > 0 ? `${path}?t=${start}` : path;
}

/** Հղման մեջ նշված վայրկյանը (?t=521), 0՝ եթե չկա կամ սխալ է։ */
export function momentFromSearch(search: string) {
  const value = new URLSearchParams(search).get("t") ?? "";
  return /^\d{1,5}$/u.test(value) ? Number(value) : 0;
}

// Ինչ է անում այս ֆայլը. տեսանյութի պահերը. հարցերի րոպեները, «այս պահից» հղումը և նրա կարդալը։ Կանչում են video-share-button.tsx-ը և material-media.tsx-ը։
