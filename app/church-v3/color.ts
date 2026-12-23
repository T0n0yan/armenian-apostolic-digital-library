export type Rgb = [number, number, number];

/** #rrggbb կամ rgb(1 2 3) → 0…1։ */
export function rgb(color: string): Rgb {
  const parts = color.trim().startsWith("#") ? [1, 3, 5].map((at) => parseInt(color.trim().slice(at, at + 2), 16)) : (color.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
  return parts.map((part) => part / 255) as Rgb;
}

export function luminance(color: string) {
  const [r, g, b] = rgb(color).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Կայքի գույները հիմիկվա թեմայով (app.css), որ 3D-ն և HTML-ը նույնը լինեն։ `night`՝ մութ թեմա։ */
export type Palette = { ink: string; gold: string; night: boolean };
export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const value = (name: string, spare: string) => style.getPropertyValue(name).trim() || spare;
  const ink = value("--ink", "#2e2116");
  return { ink, gold: value("--gold-bright", "#7a5010"), night: luminance(ink) > 0.5 };
}

/** Կանչել, երբ բաց/մութ թեման փոխվի. վերադարձնում է անջատելու ֆունկցիան։ */
export function onTheme(call: () => void) {
  const watch = new MutationObserver(call);
  watch.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => watch.disconnect();
}

// Ինչ է անում այս ֆայլը. v3-ի գույները՝ վերցված կայքի թեմայից։
