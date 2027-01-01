// Տոնացույց և պահքի օրեր (/church/calendar)։ Օրերը հաշվվում են Զատկից (`easterDay`) և հաստատուն
// ամսաթվերից, իսկ ադմինը ձեռքով ավելացնում կամ թաքցնում է՝ ըստ Մայր Աթոռի տարեկան տոնացույցի
// (`calendar_days`, migration 0061)։ ⚑ Ճշտել. ամբողջ հաշվարկը պետք է ստուգի քահանան։
import { formatDayMonth } from "./armenian-date";
import { easterDay } from "./liturgy";

export type CalendarKind = "taghavar" | "feast" | "memorial" | "fast" | "barekendan";
export type CalendarEntry = { day: string; title: string; kind: CalendarKind; manual?: boolean; id?: number };
export type FastPeriod = { from: string; to: string; title: string };
/** Ադմինի ձեռքով ուղղումը. hide՝ թաքցնել հաշվարկված տողը (նույն օր և վերնագիր)։ */
export type CalendarOverride = { id: number; day: string; title: string; kind: CalendarKind; hide: boolean };

export const CALENDAR_KINDS: Record<CalendarKind, { label: string; className: string }> = {
  taghavar: { label: "Տաղավար տոն", className: "bg-[rgb(217_181_111/20%)] text-gold-bright" },
  feast: { label: "Տոն", className: "bg-[rgb(217_181_111/12%)] text-gold-bright" },
  memorial: { label: "Հիշատակ", className: "bg-[rgb(120_110_95/14%)] text-muted" },
  fast: { label: "Պահք", className: "bg-[rgb(61_118_80/14%)] text-success" },
  // Բարեկենդանը տոն չէ. պահքից առաջվա օրն է (գույնը՝ «Հիշատակ»-ի նման)։
  barekendan: { label: "Պահքի նախօրե", className: "bg-[rgb(120_110_95/14%)] text-muted" },
};
export const isCalendarKind = (value: unknown): value is CalendarKind => typeof value === "string" && value in CALENDAR_KINDS;

const DAY_MS = 86_400_000;
export const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
const pad = (value: number) => String(value).padStart(2, "0");

/** Ամսաթվին ամենամոտ կիրակին (−3…+3 օր)։ */
export function nearestSunday(year: number, month: number, date: number) {
  const day = `${year}-${pad(month)}-${pad(date)}`;
  const offset = weekday(day);
  return addDays(day, offset <= 3 ? -offset : 7 - offset);
}

/**
 * Տարվա հաշվարկված տոները (առանց ձեռքով ուղղումների)։ Կանոնները հանված են Մայր Աթոռի 2026 թ. տոնացույցից.
 * շարժականները՝ Զատկից (E), Վերափոխումից (A՝ օգոստոսի 15-ին մոտ կիրակի) և Խաչվերացից (C՝ սեպտեմբերի 14-ին մոտ կիրակի)։
 * ⚑ Ճշտել ամեն տարի Մայր Աթոռի տոնացույցով (/admin/calendar)։
 */
export function computedFeasts(year: number): CalendarEntry[] {
  const easter = easterDay(year);
  const e = (days: number) => addDays(easter, days);
  const assumption = nearestSunday(year, 8, 15);
  const a = (days: number) => addDays(assumption, days);
  const cross = nearestSunday(year, 9, 14);
  const c = (days: number) => addDays(cross, days);
  const fixed = (month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`;
  const list: Array<[string, string, CalendarKind]> = [
    [fixed(1, 1), "Կաղանդ, Տարեմուտ", "feast"],
    [fixed(1, 5), "Ճրագալույց Սուրբ Ծննդյան", "feast"],
    [fixed(1, 6), "Սուրբ Ծնունդ և Աստվածահայտնություն", "taghavar"],
    [fixed(1, 7), "Մեռելոց", "memorial"],
    [fixed(1, 13), "Անվանակոչություն", "feast"],
    [fixed(1, 15), "Ծնունդ Սուրբ Հովհաննես Կարապետի", "feast"],
    [e(-70), "Առաջավորաց պահքի Բարեկենդան", "barekendan"],
    [e(-64), "Սուրբ Սարգիս", "feast"],
    [e(-54), "Սուրբ Ղևոնդյանց քահանաներ", "feast"],
    [e(-52), "Սուրբ Վարդանանց", "feast"],
    [fixed(2, 14), "Տյառնընդառաջ", "feast"],
    [e(-49), "Բուն Բարեկենդան", "barekendan"],
    [e(-15), "Սուրբ Գրիգոր Լուսավորչի մուտքը Վիրապ", "feast"],
    [e(-7), "Ծաղկազարդ", "feast"],
    [e(-3), "Ավագ Հինգշաբթի", "memorial"], // Ավագ շաբաթվա հիշատակ, ոչ տոն
    [e(-2), "Ավագ Ուրբաթ", "memorial"], // Ավագ շաբաթվա հիշատակ, ոչ տոն
    [e(-1), "Ճրագալույց Զատկի", "feast"],
    [easter, "Սուրբ Զատիկ (Հարություն)", "taghavar"],
    [e(1), "Մեռելոց", "memorial"],
    [e(1), "Բռնադատված եկեղեցականների հիշատակի օր", "memorial"],
    [fixed(4, 7), "Ավետում Սուրբ Աստվածածնի", "feast"],
    [e(7), "Նոր կիրակի (Կրկնազատիկ)", "feast"],
    [fixed(4, 24), "Հիշատակ սրբոց նահատակաց (Հայոց ցեղասպանության սուրբ նահատակներ)", "memorial"],
    [e(28), "Երևման Սուրբ Խաչի", "feast"],
    [e(39), "Համբարձում", "feast"],
    [e(49), "Հոգեգալուստ (Պենտեկոստե)", "feast"],
    [e(49), "Եղիական պահքի Բարեկենդան", "barekendan"],
    [e(57), "Սուրբ Հռիփսիմյանց կույսեր", "feast"],
    [e(58), "Սուրբ Գայանյանց կույսեր", "feast"],
    [e(60), "Սուրբ Հովհաննես Կարապետ և Աթանագինես (Ս. Շողակաթ)", "feast"],
    [e(62), "Սուրբ Գրիգոր Լուսավորչի ելքը Վիրապից", "feast"],
    [e(63), "Կաթողիկե Սուրբ Էջմիածնի տոն", "feast"],
    [e(70), "Սուրբ Գրիգոր Լուսավորչի պահքի Բարեկենդան", "barekendan"],
    [e(76), "Սուրբ Գրիգոր Լուսավորչի նշխարների գյուտը", "feast"],
    [e(81), "Սուրբ Թարգմանիչներ Սահակ և Մեսրոպ", "feast"],
    [e(91), "Վարդավառի պահքի Բարեկենդան", "barekendan"],
    [e(98), "Պայծառակերպություն (Վարդավառ)", "taghavar"],
    [e(99), "Մեռելոց", "memorial"],
    [a(-7), "Սուրբ Աստվածածնի պահքի Բարեկենդան", "barekendan"],
    [a(-1), "Շողակաթի Սուրբ Էջմիածնի տոն", "feast"],
    [assumption, "Աստվածածնի Վերափոխում և Խաղողօրհնեք", "taghavar"],
    [a(1), "Մեռելոց", "memorial"],
    [c(-7), "Սուրբ Խաչի պահքի Բարեկենդան", "barekendan"],
    [fixed(9, 8), "Ծնունդ Սուրբ Աստվածածնի", "feast"],
    [cross, "Խաչվերաց", "taghavar"],
    [c(1), "Մեռելոց", "memorial"],
    [c(7), "Վարագա Սուրբ Խաչի Բարեկենդան", "barekendan"],
    [c(13), "Սուրբ Գևորգ", "feast"],
    [c(14), "Վարագա Սուրբ Խաչ", "feast"],
    [c(27), "Սուրբ Թարգմանիչ վարդապետներ", "feast"],
    [c(42), "Գյուտ Սուրբ Խաչի", "feast"],
    [c(55), "Սուրբ հրեշտակապետներ Գաբրիել և Միքայել", "feast"],
    [c(63), "Հիսնակաց պահքի Բարեկենդան", "barekendan"],
    [fixed(11, 21), "Սուրբ Աստվածածնի ընծայումը տաճարին", "feast"],
    [c(76), "Սուրբ Թադեոս և Սուրբ Բարդուղիմեոս առաքյալներ", "feast"],
    [c(84), "Սուրբ Հակոբի պահքի Բարեկենդան", "barekendan"],
    [fixed(12, 9), "Սուրբ Աստվածածնի հղությունը Աննայից", "feast"],
    [c(90), "Սուրբ Հակոբ Մծբնա հայրապետ", "feast"],
    [fixed(12, 24), "Սուրբ Դավիթ մարգարե և Սուրբ Հակոբոս Տյառնեղբայր առաքյալ", "feast"],
    [fixed(12, 26), "Սուրբ Ստեփանոս նախավկա և առաջին մարտիրոս", "feast"],
    [fixed(12, 28), "Սուրբ Պետրոս և Պողոս առաքյալներ", "feast"],
    [fixed(12, 29), "Որոտման որդիներ Հակոբոս և Հովհաննես", "feast"],
    [fixed(12, 29), "Սուրբ Ծննդյան պահքի Բարեկենդան", "barekendan"],
  ];
  return list.filter(([day]) => day.startsWith(`${year}-`)).map(([day, title, kind]) => ({ day, title, kind }));
}

/** Պահքի շրջանները (առանց չորեքշաբթի/ուրբաթի). Մեծ պահք և տասը շաբաթապահք՝ Բարեկենդանին հաջորդող երկուշաբթիից ուրբաթ։ */
export function fastPeriods(year: number): FastPeriod[] {
  const easter = easterDay(year);
  const e = (days: number) => addDays(easter, days);
  const assumption = nearestSunday(year, 8, 15);
  const cross = nearestSunday(year, 9, 14);
  const week = (barekendan: string, title: string): FastPeriod => ({ from: addDays(barekendan, 1), to: addDays(barekendan, 5), title });
  return [
    { from: `${year}-01-01`, to: `${year}-01-05`, title: "Սուրբ Ծննդյան պահք" },
    week(e(-70), "Առաջավորաց պահք"),
    { from: e(-48), to: e(-1), title: "Մեծ պահք" },
    week(e(49), "Եղիական պահք"),
    week(e(70), "Սուրբ Գրիգոր Լուսավորչի պահք"),
    week(e(91), "Վարդավառի պահք"),
    week(addDays(assumption, -7), "Սուրբ Աստվածածնի պահք"),
    week(addDays(cross, -7), "Սուրբ Խաչի պահք"),
    week(addDays(cross, 7), "Վարագա Սուրբ Խաչի պահք"),
    week(addDays(cross, 63), "Հիսնակաց պահք"),
    week(addDays(cross, 84), "Սուրբ Հակոբի պահք"),
    { from: `${year}-12-30`, to: `${year}-12-31`, title: "Սուրբ Ծննդյան պահք" },
  ];
}

/** Պահքի օր է, թե ոչ, և ինչու։ Չորեքշաբթի/ուրբաթը պահք չէ Զատկից Համբարձում (տիրոջ որոշում, 2026-12-27) և Ծննդից ութ օր։ */
export function fastOn(day: string, periods = fastPeriods(Number(day.slice(0, 4)))): string | null {
  const period = periods.find((item) => item.from <= day && day <= item.to);
  if (period) return period.title;
  const year = Number(day.slice(0, 4));
  const easter = easterDay(year);
  if (day >= easter && day <= addDays(easter, 39)) return null;
  if (day >= `${year}-01-06` && day <= `${year}-01-13`) return null;
  // Հարց 9. Վերափոխման ինը օրը պահքի նշան չկա՝ մինչև տիրոջ պատասխանը (docs/content/priest-questions-2026-12-27.md)
  const assumption = nearestSunday(year, 8, 15);
  if (day >= assumption && day <= addDays(assumption, 8)) return null;
  const week = weekday(day);
  return week === 3 ? "Չորեքշաբթի" : week === 5 ? "Ուրբաթ" : null;
}

/** Տարվա բոլոր տոները՝ ձեռքով ուղղումներով, ամսաթվի կարգով։ */
export function yearFeasts(year: number, overrides: CalendarOverride[] = []): CalendarEntry[] {
  const hidden = new Set(overrides.filter((item) => item.hide).map((item) => `${item.day}|${item.title}`));
  const manual = overrides.filter((item) => !item.hide && item.day.startsWith(`${year}-`))
    .map(({ id, day, title, kind }) => ({ id, day, title, kind, manual: true }));
  return [...computedFeasts(year).filter((entry) => !hidden.has(`${entry.day}|${entry.title}`)), ...manual]
    .sort((left, right) => left.day.localeCompare(right.day));
}

/** «Այսօր» տողը. տոները և պահքը (եթե կա)։ */
export function todayLine(day: string, overrides: CalendarOverride[] = []) {
  const feasts = yearFeasts(Number(day.slice(0, 4)), overrides).filter((entry) => entry.day === day && entry.kind !== "fast");
  const manualFast = overrides.find((item) => !item.hide && item.day === day && item.kind === "fast");
  const hiddenFast = overrides.some((item) => item.hide && item.day === day && item.kind === "fast");
  const fast = manualFast?.title ?? (hiddenFast ? null : fastOn(day));
  return { day, feasts: feasts.map((entry) => entry.title), fast };
}

export const MONTHS = ["Հունվար", "Փետրվար", "Մարտ", "Ապրիլ", "Մայիս", "Հունիս", "Հուլիս", "Օգոստոս", "Սեպտեմբեր", "Հոկտեմբեր", "Նոյեմբեր", "Դեկտեմբեր"];
export const WEEKDAYS = ["Կիրակի", "Երկուշաբթի", "Երեքշաբթի", "Չորեքշաբթի", "Հինգշաբթի", "Ուրբաթ", "Շաբաթ"];
export const weekdayName = (day: string) => WEEKDAYS[weekday(day)];
/** Տոն և պահք չունեցող օրը. կիրակին երբեք «սովորական» չէ՝ «Տերունի տոն» (քահանայի պատասխան, 2026-12-22)։ */
export const plainDayLabel = (day: string, inSentence = false) => (weekday(day) === 0 ? "Տերունի տոն" : inSentence ? "սովորական օր" : "Սովորական օր");
/** Շաբաթվա օրվա կրճատ անունը (օրացույցի նեղ սյունակի համար)։ */
export const WEEKDAYS_SHORT = ["կիր.", "երկ.", "երք.", "չրք.", "հնգ.", "ուրբ.", "շբթ."];
export const weekdayShort = (day: string) => WEEKDAYS_SHORT[weekday(day)];
/** «6 հունվարի»՝ YYYY-MM-DD-ից (տեղական ժամային գոտին չի ազդում)։ */
export const dayMonth = (day: string) => formatDayMonth(new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))));

/** Օրերի տարբերությունը (YYYY-MM-DD, նահանջ տարիներն էլ ճիշտ)։ */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

export type TodayAndNext = ReturnType<typeof todayLine> & { next: { title: string; day: string; inDays: number } | null };

/**
 * «Այսօր» քարտը. այսօրվա տոները և պահքը, և հաջորդ տոնը (անցնում է տարվա սահմանը՝ դեկտեմբերից հունվար)։
 * `day`-ը Երևանի օրն է (`yerevanDay()`), ուղղումները՝ ադմինից։ Մեռելոցները «հաջորդը» չեն համարվում։
 */
export function getTodayAndNext(day: string, overrides: CalendarOverride[] = []): TodayAndNext {
  const year = Number(day.slice(0, 4));
  const next = [...yearFeasts(year, overrides), ...yearFeasts(year + 1, overrides)]
    .find((entry) => entry.day > day && (entry.kind === "taghavar" || entry.kind === "feast"));
  return { ...todayLine(day, overrides), next: next ? { title: next.title, day: next.day, inDays: daysBetween(day, next.day) } : null };
}

// Ինչ է անում այս ֆայլը. Տոնացույցի հաշվարկը (տոներ, պահքեր, «Այսօր» և հաջորդ տոնը). կանչում են /church, /church/calendar և ադմինի տոնացույցը։
