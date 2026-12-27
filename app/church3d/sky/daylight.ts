// Երկնքի գույները, արևի ու լամպերի ուժը՝ ըստ արևի բարձրության։ Առանց three.js-ի, որ էջն էլ կարողանա օգտագործել։

export type Rgb = readonly [number, number, number];
export type Daylight = {
  /** Երկինքը՝ վերևում և ներքևում։ */
  top: Rgb; low: Rgb;
  /** Ուղիղ լույսը (արև, գիշերը՝ լուսին)։ */
  sun: Rgb; sunPower: number;
  /** Ցրված լույսը՝ վերևից և գետնից։ */
  air: Rgb; airPower: number; earth: Rgb;
  /** Լամպերը՝ 0–1։ */
  lamps: number;
  /** Գետնի ստվերը՝ 0–1։ */
  shadow: number;
};

const rgb = (hex: string): Rgb => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as unknown as Rgb;
const row = (height: number, top: string, low: string, sun: string, sunPower: number, air: string, airPower: number, earth: string, lamps: number, shadow: number) =>
  ({ height, light: { top: rgb(top), low: rgb(low), sun: rgb(sun), sunPower, air: rgb(air), airPower, earth: rgb(earth), lamps, shadow } satisfies Daylight });

/** Գիշերից կեսօր։ Լամպերը մթնշաղին դանդաղ վառվում են և լրիվ ուժով են միայն մթնելուց հետո (տիրոջ խնդրանք, 2026-12-27)։ */
const STEPS = [
  row(-14, "#130b22", "#2a1838", "#a9b9ea", 0.45, "#8f97c2", 0.75, "#4a3440", 1, 0),
  row(-9, "#1a1836", "#463252", "#a9b9ea", 0.35, "#8a97d6", 0.9, "#4d3a50", 0.85, 0),
  row(-5, "#293868", "#97698a", "#b9aed0", 0.22, "#93a6e6", 1.15, "#6a5068", 0.45, 0),
  row(-2, "#45609e", "#e8986e", "#ff8f55", 0.3, "#a9b6ea", 1.35, "#8a6470", 0.12, 0),
  row(1, "#7894c8", "#ffbd80", "#ff8b3d", 1.9, "#c0c4e6", 1.4, "#a07866", 0, 0.5),
  row(7, "#a3c1e4", "#ffdfac", "#ffb469", 3, "#d6dcec", 1.65, "#a58a6c", 0, 0.9),
  row(18, "#aed1ef", "#f8eed6", "#ffe2b4", 3, "#e2eaf6", 1.95, "#a58a6c", 0, 1),
  row(40, "#a2ccee", "#f4f0e0", "#fff1dc", 2.7, "#eef1f5", 2.1, "#a58a6c", 0, 1),
];

const between = <T extends number | Rgb>(a: T, b: T, part: number): T =>
  (typeof a === "number" ? a + ((b as number) - a) * part : a.map((value, i) => value + ((b as Rgb)[i] - value) * part)) as T;
export const mixLight = (a: Daylight, b: Daylight, part: number) =>
  Object.fromEntries((Object.keys(a) as (keyof Daylight)[]).map((key) => [key, between(a[key], b[key], part)])) as Daylight;

export function daylight(height: number): Daylight {
  const next = STEPS.findIndex((step) => step.height > height);
  if (next === 0) return STEPS[0].light;
  if (next < 0) return STEPS[STEPS.length - 1].light;
  const a = STEPS[next - 1], b = STEPS[next];
  return mixLight(a.light, b.light, (height - a.height) / (b.height - a.height));
}

/** Որքան է աչքի համար տարբեր երկու պահի լույսը (երկինքը, լամպերը, արևը)։ */
export const lightShift = (a: Daylight, b: Daylight) => {
  const far = (one: Rgb, two: Rgb) => Math.hypot(...one.map((value, i) => (value - two[i]) / 255));
  return far(a.top, b.top) + far(a.low, b.low) + Math.abs(a.lamps - b.lamps) + 0.3 * Math.abs(a.sunPower - b.sunPower);
};

/** Գույնի պայծառությունը 0–1 (WCAG)։ */
export const brightness = (color: Rgb) => color.reduce((sum, value, i) => {
  const part = value / 255;
  return sum + [0.2126, 0.7152, 0.0722][i] * (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
}, 0);
/** Երկինքը մո՞ւգ է, որ վրայի գրությունը բաց գույնի լինի։ */
export const isDark = ({ top }: Daylight) => brightness(top) < 0.206;

const css = (color: Rgb) => `rgb(${color.map(Math.round).join(" ")})`;
/** Նույն երկինքը CSS-ով. երևում է, մինչև 3D-ն բեռնվի։ */
export const skyCss = ({ top, low }: Daylight) => `linear-gradient(${css(top)}, ${css(low)} 85%)`;

// Ինչ է անում այս ֆայլը. լույսի աղյուսակը. կանչում են weather.ts-ը, sun-path.ts-ը և clock.ts-ը։
