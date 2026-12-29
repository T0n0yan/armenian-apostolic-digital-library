import { feastOn } from "./liturgy";

/**
 * Երբ է քարտը գլխավոր էջում (տիրոջ որոշում, 2026-12-29). շաբաթ 18:00-ից մինչև կիրակի 15:00, անընդմեջ։
 * Նույն ժամերը կան boot-script.ts-ում։ Շաբաթվա մեջ ընկած մեծ տոնին՝ 08:00–18:00։
 */
export const SATURDAY_FROM = 18;
export const SUNDAY_TO = 15;
const FEAST_FROM = 8;
const FEAST_TO = 18;

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Հիմա Պատարագի քարտի ժա՞մն է՝ մարդու սարքի ժամով (ոչ Երևանի), որ արտասահմանում էլ ճիշտ լինի։
 * Վերադարձնում է քարտի վերևի տողը, մյուս ժամերին՝ null։
 */
export function liturgyNow(now: Date): string | null {
  const hour = now.getHours(), weekday = now.getDay();
  if (weekday === 6 && hour >= SATURDAY_FROM) return "Վաղը կիրակի է";
  const feast = feastOn(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
  if (weekday === 0) return hour < SUNDAY_TO ? feast ?? "Այսօր կիրակի է" : null;
  return hour >= FEAST_FROM && hour < FEAST_TO ? feast : null;
}

// Ինչ է անում այս ֆայլը. որոշում է՝ երբ է գլխավոր էջում երևում Պատարագի քարտը (liturgy-today-card.tsx)։
