// Երեքսրբեանի տարբերակը ըստ օրվա (Զատիկ և տոներ՝ հաշվարկով)։
// Ժամանակավոր՝ մինչև Տոնացույցը production գնա, հետո կմիացնենք church-calendar.ts-ին։ ⚑ Հարց 13
export const DAY_KEYS = ["harutyun", "haytnutyun", "galoc", "pokhum", "khach"] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const isDayKey = (value: unknown): value is DayKey => typeof value === "string" && (DAY_KEYS as readonly string[]).includes(value);

const DAY_MS = 86_400_000;
const pad = (value: number) => String(value).padStart(2, "0");
const parse = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, days: number) => new Date(parse(day) + days * DAY_MS).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(parse(day)).getUTCDay();
const between = (from: string, to: string) => Math.round((parse(to) - parse(from)) / DAY_MS);

/** Զատիկ (Գրիգորյան օրացույց)։ */
export function easterDay(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), date = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${pad(month)}-${pad(date)}`;
}
/** Տվյալ ամսաթվին ամենամոտ կիրակին (Վերափոխում, Խաչվերաց)։ */
function nearestSunday(year: number, month: number, date: number) {
  const day = `${year}-${pad(month)}-${pad(date)}`;
  const shift = weekday(day);
  return addDays(day, shift <= 3 ? -shift : 7 - shift);
}

/** Օրվա անունը և Երեքսրբեանի տարբերակը։ */
export function dayVariant(day: string): { key: DayKey; title: string } {
  const year = Number(day.slice(0, 4));
  const fromEaster = between(easterDay(year), day);
  const cross = nearestSunday(year, 9, 14);
  const monthDay = day.slice(5);
  if (monthDay === "01-06") return { key: "haytnutyun", title: "Սուրբ Ծնունդ և Աստվածահայտնություն" };
  // Ութօրեքը և Մեծ պահքի կիրակիները՝ տիրոջ պատասխանով (2026-12-23), բառերը՝ գրքի էջ 14-ից. քահանան դեռ կհաստատի (⚑ Հարց 13)
  if (monthDay > "01-06" && monthDay <= "01-13") return { key: "haytnutyun", title: "Սուրբ Ծննդյան ութօրեք" };
  if (monthDay === "02-14") return { key: "galoc", title: "Տյառնընդառաջ" };
  if (weekday(day) === 0 && fromEaster >= -42 && fromEaster <= -14) return { key: "khach", title: "Մեծ պահքի կիրակի" };
  if (fromEaster === -7) return { key: "galoc", title: "Ծաղկազարդ" };
  if (fromEaster === 49) return { key: "galoc", title: "Հոգեգալուստ" };
  if (fromEaster === 98) return { key: "haytnutyun", title: "Պայծառակերպություն (Վարդավառ)" };
  if (day === nearestSunday(year, 8, 15)) return { key: "pokhum", title: "Աստվածածնի Վերափոխում" };
  if (fromEaster === 0) return { key: "harutyun", title: "Սուրբ Զատիկ" };
  if (fromEaster > 0 && fromEaster < 49) return { key: "harutyun", title: "Հինանց (Զատկից Հոգեգալուստ)" };
  if (day === cross) return { key: "khach", title: "Խաչվերաց" };
  if (day === addDays(cross, 14)) return { key: "khach", title: "Վարագա Սուրբ Խաչ" };
  if (day === addDays(cross, 42)) return { key: "khach", title: "Գյուտ Սուրբ Խաչի" };
  if (fromEaster === 63) return { key: "khach", title: "Կաթողիկե Սուրբ Էջմիածնի տոն" };
  if (weekday(day) === 0) return { key: "harutyun", title: "Հարության կիրակի" };
  return { key: "khach", title: "Սրբերի և պահքի օրեր" };
}

const MONTHS = ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"];
const dayMonth = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;

export type LiturgyDay = { day: string; key: DayKey; title: string; line: string };
/** Ո՞ր օրվա Պատարագն է. այսօր, եթե կիրակի է կամ Տյառնընդառաջ/Ծնունդ, այլապես՝ մոտակա կիրակին։ */
export function liturgyDay(today: string): LiturgyDay {
  const own = today.slice(5) === "01-06" || today.slice(5) === "02-14" || weekday(today) === 0;
  const day = own ? today : addDays(today, 7 - weekday(today));
  const { key, title } = dayVariant(day);
  const when = own ? `Այսօր՝ ${weekday(day) === 0 ? "կիրակի, " : ""}${dayMonth(day)}` : `Մոտակա կիրակի՝ ${dayMonth(day)}`;
  return { day, key, title, line: `${when} · ${title}` };
}

/** Այսօրվա օրը Երևանում (YYYY-MM-DD)։ */
export const yerevanToday = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yerevan" }).format(now);
