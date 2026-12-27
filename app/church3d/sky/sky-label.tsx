// «Հիմա՝ 17:20, մայրամուտ»՝ եկեղեցու պատուհանի անկյունում, վատ եղանակին՝ նաև տվյալների աղբյուրը։
import { useSyncExternalStore } from "react";
import type { SkyClock } from "./clock";
import { WEATHER_ON } from "./weather";

export function SkyLabel({ clock }: { clock: SkyClock }) {
  // Սերվերում ժամը չենք գրում. էջը պահվում է cache-ում և ժամը հին կլիներ
  const text = useSyncExternalStore(clock.watch, clock.label, () => "");
  const weather = useSyncExternalStore(clock.watch, clock.weather, () => null);
  if (!text) return null;
  return <p className="guide-stage-hour">
    {text}
    {/* Տվյալների աղբյուրը նշելը լիցենզիայի պարտադիր պայմանն է (CC BY 4.0). պարզ եղանակին տվյալ ցույց չենք տալիս, տողն էլ չկա */}
    {WEATHER_ON && weather ? <small>Մոտավոր եղանակ՝ <a href="https://open-meteo.com/" target="_blank" rel="noopener nofollow">Open-Meteo</a></small> : null}
  </p>;
}

// Ինչ է անում այս ֆայլը. գրում է եկեղեցու մոտի ժամը. առանձին է, որ անիմացիայի ժամանակ միայն այս տողը վերանկարվի. կանչում է guide-stage.tsx-ը։
