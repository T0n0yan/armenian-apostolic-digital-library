// Սարքի 3D-ի մակարդակը. boot-script-ը այն դնում է <html data-gfx>-ի վրա մինչև էջի նկարվելը,
// որ թույլ սարքում միանգամից ցույց տրվի պարզ տարբերակը (առանց թարթման և առանց 3D կոդ բեռնելու)։
export type GraphicsTier = "full" | "lite" | "off";

const KEY = "library-gfx-v1";

/** Ընթացիկ մակարդակը (սերվերում՝ "full", բայց կանչել միայն բրաուզերում)։ */
export function graphicsTier(): GraphicsTier {
  if (typeof document === "undefined") return "full";
  const value = document.documentElement.dataset.gfx;
  return value === "off" || value === "lite" ? value : "full";
}

/**
 * Իջեցնել մակարդակը և հիշել միայն մինչև այցի վերջը (օրինակ՝ 3D-ն մի քանի անգամ ընդհատվեց)։
 * Ընդմիշտ չհիշել. ուժեղ համակարգիչն էլ կարող է մեկ անգամ ընդհատել 3D-ն, և մարդը միշտ լուսանկար կտեսներ (2026-12-31)։
 */
export function lowerGraphicsTier(tier: Exclude<GraphicsTier, "full">) {
  if (graphicsTier() === "off") return;
  document.documentElement.dataset.gfx = tier;
  try { sessionStorage.setItem(KEY, tier); } catch { /* գաղտնի ռեժիմ */ }
}

/** CSS դասեր. `gfx3d`՝ թաքցնել, երբ 3D չկա, `gfxFlat`՝ թաքցնել, երբ 3D կա։ */
export const gfx3d = "[html[data-gfx=off]_&]:hidden";
export const gfxFlat = "[html:not([data-gfx=off])_&]:hidden";

// Ինչ է անում այս ֆայլը. կարդում/իջեցնում է 3D-ի մակարդակը (full/lite/off)։ Օգտագործում են 3D բաժինները (մագաղաթ, սպասք)։
