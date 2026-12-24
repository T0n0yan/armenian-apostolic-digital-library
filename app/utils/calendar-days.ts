// Տոնացույցը՝ իսկական օրացույցի ցանցով (երկուշաբթիից). ամեն օր իր տոներով և պահքով։
import { addDays, fastOn, MONTHS, type CalendarEntry, type FastPeriod } from "./church-calendar";

/** Օրվա գլխավոր նշանը ցանցում. feast-ի մեջ՝ միայն իսկական տոները (Բարեկենդանը և Մեռելոցը «memorial» են)։ */
export type DayMark = "taghavar" | "feast" | "memorial" | null;
export type CalendarDay = {
  day: string;
  date: number;
  feasts: CalendarEntry[];
  mark: DayMark;
  /** Պահքի անունը, կամ null։ */
  fast: string | null;
  /** Շաբաթապահք կամ Մեծ պահք (ոչ թե սովորական չորեքշաբթի կամ ուրբաթ)։ */
  long: boolean;
};
export type CalendarMonth = { index: number; name: string; /** Դատարկ վանդակները 1-ից առաջ */ lead: number; days: CalendarDay[] };

const markOf = (feasts: CalendarEntry[]): DayMark =>
  feasts.some((item) => item.kind === "taghavar") ? "taghavar" : feasts.some((item) => item.kind === "feast") ? "feast" : feasts.length ? "memorial" : null;

/** `free`՝ օրերը, որոնց պահքը ադմինը հանել է։ */
export function calendarMonths(year: number, feasts: CalendarEntry[], periods: FastPeriod[], free: string[] = []): CalendarMonth[] {
  const byDay = new Map<string, CalendarEntry[]>();
  for (const entry of feasts) byDay.set(entry.day, [...(byDay.get(entry.day) ?? []), entry]);
  return MONTHS.map((name, index) => {
    const first = `${year}-${String(index + 1).padStart(2, "0")}-01`;
    const days: CalendarDay[] = [];
    for (let day = first; day.slice(5, 7) === first.slice(5, 7); day = addDays(day, 1)) {
      const all = byDay.get(day) ?? [], own = all.filter((entry) => entry.kind !== "fast");
      const fast = all.find((entry) => entry.kind === "fast")?.title ?? (free.includes(day) ? null : fastOn(day, periods));
      days.push({ day, date: Number(day.slice(8)), feasts: own, mark: markOf(own), fast, long: Boolean(fast) && !["Չորեքշաբթի", "Ուրբաթ"].includes(fast ?? "") });
    }
    return { index, name, lead: (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7, days };
  });
}

/** Տարվա քանիերորդ մասն է անցել այդ օրը (0-1)՝ տարվա անիվի համար։ */
export function yearShare(day: string) {
  const year = Number(day.slice(0, 4)), start = Date.UTC(year, 0, 1);
  return (Date.parse(`${day}T00:00:00Z`) - start) / (Date.UTC(year + 1, 0, 1) - start);
}

// Ինչ է անում այս ֆայլը. Տոնացույցի ամիսներն ու օրերը ցանցի համար. կանչում են church-v3/calendar*.tsx-ը։
