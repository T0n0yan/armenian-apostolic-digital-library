import { addDays, type CalendarOverride, daysBetween, plainDayLabel, todayLine } from "./church-calendar";

/** Գլխավորի մեկ օրը. lines՝ տոները և «Պահք»-ը, feast՝ տոն ունի, թե ոչ (թվի տակի գծիկը)։ */
export type WeekDay = { day: string; lines: string[]; feast: boolean };

const BEFORE = 3;
/** Սովորականից 3 օր ավելի. քեշից բացված երեկվա էջն էլ այսօրը մեջտեղում ցույց տա։ */
const AFTER = 6;

/** Այն տարիները, որոնց ձեռքով ուղղումները պետք են (Նոր տարվա շուրջ՝ երկուսը)։ */
export const weekYears = (day: string) => [...new Set([addDays(day, -BEFORE), addDays(day, AFTER)].map((item) => Number(item.slice(0, 4))))];

export function homeWeek(day: string, overrides: CalendarOverride[] = []): WeekDay[] {
  return Array.from({ length: BEFORE + AFTER + 1 }, (_, index) => {
    const { day: current, feasts, fast } = todayLine(addDays(day, index - BEFORE), overrides);
    return { day: current, lines: [...feasts, ...(fast ? ["Պահք"] : [])], feast: feasts.length > 0 };
  });
}

/** Յոթ օրը՝ այսօրը մեջտեղում։ Եթե էջը շատ հին է և այսօրը մեջը չկա, մնում է սերվերի օրը։ */
export function aroundToday(days: WeekDay[], today: string) {
  const from = Math.max(0, daysBetween(days[0].day, today) - BEFORE);
  const start = from + BEFORE * 2 < days.length && today >= days[BEFORE].day ? from : 0;
  return days.slice(start, start + BEFORE * 2 + 1);
}

/** Օրվա տակի տողը. տոն և պահք չունեցող օրը՝ նույն բառը, ինչ տոնացույցում։ */
export const dayText = (day: WeekDay) => (day.lines.length ? day.lines.join(" · ") : plainDayLabel(day.day));

// Ինչ է անում այս ֆայլը. գլխավոր էջի շաբաթվա օրերը (տոներ, պահք) տոնացույցից. կանչում են routes/home.tsx-ը և components/home-week.tsx-ը։
