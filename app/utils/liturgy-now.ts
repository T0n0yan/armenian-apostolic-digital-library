import { feastOn } from "./liturgy";

/** Քանիսից քանիսն է քարտը գլխավոր էջում (տիրոջ որոշում, 2026-12-27)։ Կիրակիի համար նույնը կա boot-script.ts-ում։ */
export const LITURGY_FROM = 8;
export const LITURGY_TO = 18;

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Հիմա Պատարագի ժա՞մ է. կիրակի կամ մեծ տոն, 08:00–18:00, մարդու սարքի ժամով (ոչ Երևանի), որ արտասահմանում էլ ճիշտ լինի։
 * Վերադարձնում է քարտի վերևի տողը, մյուս ժամերին՝ null։
 */
export function liturgyNow(now: Date): string | null {
  if (now.getHours() < LITURGY_FROM || now.getHours() >= LITURGY_TO) return null;
  const feast = feastOn(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
  return feast ?? (now.getDay() === 0 ? "Այսօր կիրակի է" : null);
}

// Ինչ է անում այս ֆայլը. որոշում է՝ երբ է գլխավոր էջում երևում Պատարագի քարտը (liturgy-today-card.tsx)։
