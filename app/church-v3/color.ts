export type Rgb = [number, number, number];

/** #rrggbb կամ rgb(1 2 3) → 0…1։ */
export function rgb(color: string): Rgb {
  const parts = color.trim().startsWith("#") ? [1, 3, 5].map((at) => parseInt(color.trim().slice(at, at + 2), 16)) : (color.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
  return parts.map((part) => part / 255) as Rgb;
}

/** Կիսաթափանցիկ գույնը՝ դրված ֆոնի վրա։ */
export function over(color: string, ground: string): Rgb {
  const found = color.match(/\/\s*([\d.]+)(%?)/);
  const alpha = found ? Number(found[1]) / (found[2] ? 100 : 1) : 1;
  const [top, base] = [rgb(color), rgb(ground)];
  return top.map((part, at) => base[at] + (part - base[at]) * alpha) as Rgb;
}

export function luminance(color: string) {
  const [r, g, b] = rgb(color).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Նկարի վրայի տեքստը և եզրագիծը. նկարները երկու թեմայում էլ նույնն են, դրա համար սա չի փոխվում։ */
export const CREAM = "#fff6e2";

/** Կայքի գույները հիմիկվա թեմայով (app.css), որ 3D-ն և HTML-ը նույնը լինեն։ */
export type Palette = { ink: string; gold: string; sheet: string; edge: string };
export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const value = (name: string, spare: string) => style.getPropertyValue(name).trim() || spare;
  return { ink: value("--ink", "#2e2116"), gold: value("--gold-bright", "#7a5010"), sheet: value("--sheet-bg", "rgb(252 247 234)"), edge: value("--field-border", "rgb(140 100 40 / 30%)") };
}

// Ինչ է անում այս ֆայլը. v3-ի գույները՝ վերցված կայքի թեմայից, և տեքստի ընթեռնելիության հաշվարկը։
