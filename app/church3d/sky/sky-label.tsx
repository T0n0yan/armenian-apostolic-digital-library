// «Հիմա՝ 17:20, մայրամուտ»՝ եկեղեցու պատուհանի անկյունում։
import { useSyncExternalStore } from "react";
import type { SkyClock } from "./clock";

export function SkyLabel({ clock }: { clock: SkyClock }) {
  // Սերվերում ժամը չենք գրում. էջը պահվում է cache-ում և ժամը հին կլիներ
  const text = useSyncExternalStore(clock.watch, clock.label, () => "");
  return text ? <p className="guide-stage-hour">{text}</p> : null;
}

// Ինչ է անում այս ֆայլը. գրում է եկեղեցու մոտի ժամը. առանձին է, որ անիմացիայի ժամանակ միայն այս տողը վերանկարվի. կանչում է guide-stage.tsx-ը։
