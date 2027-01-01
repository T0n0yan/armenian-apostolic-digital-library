/**
 * Օրվա ընթերցումների տեքստը (daily_readings.readings) և բոտի հաղորդագրությունը։ Տեքստի տողերը.
 *   «# Ճաշու ժամ»                        ժամերգություն
 *   «Եսայի 4.2-6»                         ընթերցում (Նոր Էջմիածին Աստվածաշնչի համարներով)
 *   «Եսայի 56.1-57.20 | 56.1-57.21»       «|»-ից հետո՝ տոնացույցի համարները, եթե այլ են
 *   «Երգ Երգոց 8.14,9.1-6*»              մի քանի հատված. «*»՝ համարը միայն գրաբար Աստվածաշնչում է
 *   «= Թուղթ Կիւրղի»                      Սուրբ Գրքից չէ
 */
import { ARMENIAN_MONTHS } from "./armenian-date";
import { weekdayName } from "./church-calendar";

const BOOKS: Record<string, string> = {
  "Ծննդոց": "GEN", "Ելք": "EXO", "Ղևտական": "LEV", "Թվեր": "NUM", "Երկրորդ Օրենք": "DEU", "Հեսու": "JOS",
  "Ա Թագավորությունների": "1SA", "Բ Թագավորությունների": "2SA", "Գ Թագավորությունների": "1KI", "Դ Թագավորությունների": "2KI",
  "Բ Մնացորդաց": "2CH", "Եսթեր": "ESG", "Հուդիթ": "JDT", "Բ Մակաբայեցիներ": "2MA", "Հոբ": "JOB", "Առակներ": "PRO",
  "Ժողովող": "ECC", "Երգ Երգոց": "SNG", "Իմաստություն Սողոմոնի": "WIS", "Եսայի": "ISA", "Երեմիա": "JER", "Բարուք": "BAR",
  "Ողբ Երեմիայի": "LAM", "Եզեկիել": "EZK", "Դանիել": "DAG", "Օսեե": "HOS", "Հովել": "JOL", "Ամոս": "AMO", "Աբդիու": "OBA",
  "Հովնան": "JON", "Միքիա": "MIC", "Նավում": "NAM", "Ամբակում": "HAB", "Սոփոնիա": "ZEP", "Անգե": "HAG", "Զաքարիա": "ZEC",
  "Մաղաքիա": "MAL", "Ավետարան ըստ Մատթեոսի": "MAT", "Ավետարան ըստ Մարկոսի": "MRK", "Ավետարան ըստ Ղուկասի": "LUK",
  "Ավետարան ըստ Հովհաննեսի": "JHN", "Գործք Առաքելոց": "ACT", "Հռոմեացիներին": "ROM", "Ա Կորնթացիներին": "1CO",
  "Բ Կորնթացիներին": "2CO", "Գաղատացիներին": "GAL", "Եփեսացիներին": "EPH", "Փիլիպպեցիներին": "PHP", "Կողոսացիներին": "COL",
  "Ա Թեսաղոնիկեցիներին": "1TH", "Բ Թեսաղոնիկեցիներին": "2TH", "Ա Տիմոթեոսին": "1TI", "Բ Տիմոթեոսին": "2TI", "Տիտոսին": "TIT",
  "Եբրայեցիներին": "HEB", "Հակոբոս": "JAS", "Ա Պետրոս": "1PE", "Բ Պետրոս": "2PE", "Ա Հովհաննես": "1JN", "Բ Հովհաննես": "2JN",
  "Գ Հովհաննես": "3JN", "Հուդա": "JUD",
};

/** Նոր Էջմիածին Աստվածաշունչը (ՆԷԱ) bible.com-ում. տիրոջ գրառումների տեքստն այս թարգմանությունն է։ */
const BIBLE = "https://www.bible.com/bible/2860";
/** Այս տարվա ցանկը ամբողջությամբ համեմատված է երկրորդ աղբյուրի հետ (scripts/daily-readings/notes.json)։ */
export const COMPARED_YEAR = 2027;

const SPAN = /^(\d+)\.(\d+)(?:-(?:(\d+)\.)?(\d+))?(\*?)$/u;
const LINE = /^(\D.*?)\s+(\d[\d.,*-]*)(?:\s*\|\s*(\d[\d.,-]*))?$/u;

export type DailyReading = { day: string; name: string; title: string; readings: string; note: string };
export type ReadingLine =
  | { kind: "service"; label: string }
  | { kind: "other"; label: string }
  | { kind: "reading"; book: string; code: string; spans: string[]; printed: string | null };

/** Մեկ տողը, կամ null՝ եթե գիրքը կամ համարը չի ճանաչվում։ */
export function parseReadingLine(raw: string): ReadingLine | null {
  const line = raw.trim().replace(/[–—]/gu, "-");
  if (line.startsWith("#")) return line.slice(1).trim() ? { kind: "service", label: line.slice(1).trim() } : null;
  if (line.startsWith("=")) return line.slice(1).trim() ? { kind: "other", label: line.slice(1).trim() } : null;
  const match = LINE.exec(line.replace(/,\s+(?=\d)/gu, ","));
  const code = match ? BOOKS[match[1]] : undefined;
  if (!match || !code) return null;
  const spans = match[2].split(",");
  return spans.every((span) => SPAN.test(span)) ? { kind: "reading", book: match[1], code, spans, printed: match[3] ?? null } : null;
}

/** Ադմինի գրած տեքստը՝ մաքրված, և առաջին սխալ տողը (եթե կա)։ */
export function checkReadings(text: string): { text: string; wrong: string | null } {
  const lines = text.split(/\r?\n/u).map((line) => line.trim().replace(/[–—]/gu, "-")).filter(Boolean);
  return { text: lines.join("\n"), wrong: lines.find((line) => !parseReadingLine(line)) ?? null };
}

/** Հատվածի հղումները. bible.com-ը երկու գլխի վրայով անցնող հատված չի բացում, ուստի ամեն գլուխ՝ առանձին։ */
export function bibleLinks(code: string, span: string): Array<{ label: string; url: string }> {
  const match = SPAN.exec(span);
  const label = span.replace("*", "").replace("-", "–");
  if (!match || match[5]) return [];
  // Եսթերի գլուխները ՆԷԱ-ում ուրիշ հերթականությամբ են՝ հղումը գրքին է։
  if (code === "ESG") return [{ label, url: `${BIBLE}/ESG.1` }];
  const first = Number(match[1]), last = Number(match[3] ?? match[1]);
  if (first === last) return [{ label, url: `${BIBLE}/${code}.${first}.${match[2]}${match[4] ? `-${match[4]}` : ""}` }];
  return Array.from({ length: last - first + 1 }, (_, index) => ({ label: index ? `գլ. ${first + index}` : label, url: `${BIBLE}/${code}.${first + index}` }));
}

const escape = (text: string) => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");
const pretty = (spans: string) => spans.replace(/-/gu, "–").replace(/,/gu, ", ");

function readingHtml(line: Extract<ReadingLine, { kind: "reading" }>) {
  const parts = line.spans.map((span, index) => {
    const [main, ...more] = bibleLinks(line.code, span);
    const text = `${index ? "" : `${line.book} `}${span.replace("*", "").replace("-", "–")}`;
    if (!main) return `${escape(text)} (գրաբար համարով)`;
    return `<a href="${main.url}">${escape(text)}</a>${more.map((link) => ` · <a href="${link.url}">${link.label}</a>`).join("")}`;
  });
  return `– ${parts.join(", ")}${line.printed ? ` (տոնացույցում՝ ${pretty(line.printed)})` : ""}`;
}

/** Բոտի հաղորդագրությունը (Telegram HTML). feasts և fast՝ կայքի տոնացույցից։ row չկա՝ այդ օրը բազայում չէ։ */
export function dailyMessage(day: string, row: DailyReading | null, calendar: { feasts: string[]; fast: string | null }) {
  const [year, month, date] = day.split("-").map(Number);
  const head = [`📖 <b>${date} ${ARMENIAN_MONTHS[month - 1].toLocaleUpperCase("hy")}, ${year}</b>`, weekdayName(day)];
  if (!row) return [...head, "", "⚠️ Այս օրը բազայում չկա։ Պետք է ավելացնել նոր տարիների ընթերցումները։"].join("\n");
  const titles = row.title ? [row.title] : calendar.feasts;
  const lines = row.readings.split("\n").map(parseReadingLine).filter((line): line is ReadingLine => line !== null);
  const services = lines.filter((line) => line.kind === "service");
  // Սովորական օրը միայն Ճաշու ժամն է՝ վերնագիրն ավելորդ է. տոնին ամեն ժամերգություն առանձին է։
  const list = lines.flatMap((line) => line.kind === "service" ? services.length > 1 ? ["", `<b>${escape(line.label)}</b>`] : []
    : [line.kind === "other" ? `– ${escape(line.label)}` : readingHtml(line)]);
  const notes = [row.note, year > COMPARED_YEAR ? `${year} թ. ցանկը դեռ չի համեմատվել երկրորդ աղբյուրի հետ` : ""].filter(Boolean);
  return [
    ...head, ...titles.map((title) => `<b>${escape(title)}</b>`), "",
    ...(list.length ? ["<b>Օրվա ընթերցանությունները</b>", ...list] : ["Այս օրը Սուրբ Գրքի ընթերցում նշանակված չէ։"]),
    "", "———", ...(row.name ? [`Տոնացույցում (գրաբար)՝ ${escape(row.name)}`] : []),
    ...(calendar.fast ? [`Պահք՝ ${escape(calendar.fast)}`] : []),
    ...notes.map((note) => `⚠️ ${escape(note)}։`),
  ].join("\n");
}

/** Հաջորդ 23:00-ն Երևանում (19:00 UTC) և այն օրը, որի ընթերցումները պիտի գնան (վաղվանը)։ */
export function nextDailySend(now = Date.now()) {
  const at = new Date(now);
  at.setUTCHours(19, 0, 0, 0);
  if (at.getTime() <= now) at.setUTCDate(at.getUTCDate() + 1);
  return { at: at.getTime(), day: new Date(at.getTime() + 86_400_000).toISOString().slice(0, 10) };
}

// Ինչ է անում այս ֆայլը. օրվա ընթերցումների տողերը, bible.com-ի հղումները, բոտի հաղորդագրության տեքստը և 23:00-ի հաշվարկը։
// Կանչում են data/daily-readings.server.ts-ը, workers/clock.ts-ը և /admin/readings էջը։
