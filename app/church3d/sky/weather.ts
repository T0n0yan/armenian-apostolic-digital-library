// Եղանակը եկեղեցու մոտ և ինչպես է այն փոխում լույսը։ Առանց three.js-ի. օգտագործում է նաև սերվերը։
import { daylight, mixLight, type Daylight, type Rgb } from "./daylight";

/**
 * Եղանակն անջատված է (տիրոջ որոշում, 2026-12-27). պատուհանում միայն ժամն է, Open-Meteo-ին հարցում չի գնում։
 * Հետ բերելու համար, երբ տերն ասի, բավական է դնել `true`։
 */
export const WEATHER_ON: boolean = false;

/** Բոլորը 0–1։ Պարզ եղանակը `null` է։ */
export type Weather = {
  /** Որքան են ամպերը փակում երկինքը։ */
  cloud: number;
  rain: number;
  /** Հիմա եկող ձյունը։ */
  snow: number;
  /** Արդեն նստած ձյունը (մնում է նաև պարզ օրը)։ */
  lying: number;
  fog: number;
};

const DULL: readonly Rgb[] = [[164, 179, 196], [214, 220, 225]], RAIN: readonly Rgb[] = [[111, 127, 146], [169, 179, 189]], SNOW: readonly Rgb[] = [[169, 182, 200], [223, 229, 238]], FOG: readonly Rgb[] = [[176, 184, 192], [214, 218, 221]];
const NIGHT: readonly Rgb[] = [[26, 24, 36], [48, 42, 56]], AIR: Rgb = [207, 217, 230];
const mix = (a: Rgb, b: Rgb, part: number) => a.map((value, i) => value + (b[i] - value) * part) as unknown as Rgb;
/** Որքան ցերեկ է. 0՝ գիշեր, 1՝ ցերեկ (մթնշաղին՝ արանքում)։ */
export const dayShare = (height: number) => Math.min(1, Math.max(0, (height + 7) / 14));

/** Երկինքն ու լույսը՝ արևի բարձրությամբ և եղանակով։ */
export function skyLight(height: number, weather: Weather | null): Daylight {
  const clear = daylight(height);
  if (!weather) return clear;
  const day = dayShare(height), cloud = Math.max(weather.cloud, weather.fog);
  const [top, low] = weather.fog > 0.5 ? FOG : weather.snow > 0 ? SNOW : weather.rain > 0 ? RAIN : DULL;
  return {
    ...mixLight(clear, { ...clear, top: mix(NIGHT[0], top, day), low: mix(NIGHT[1], low, day), air: mix(clear.air, AIR, day * 0.8) }, cloud * 0.9),
    sunPower: clear.sunPower * (1 - 0.9 * cloud),
    airPower: clear.airPower * (1 + 0.25 * cloud * day),
    shadow: clear.shadow * Math.max(0, 1 - 1.15 * cloud),
    stars: clear.stars * (1 - cloud),
  };
}

const KEEP = 15 * 60_000;
let asked: { at: number; answer: Promise<Record<string, Weather>> } | null = null;
/** Բոլոր եկեղեցիների եղանակը մեր սերվերից (/api/church-weather)։ Չստացվելու դեպքում՝ պարզ եղանակ։ */
export function loadWeather() {
  if (!asked || Date.now() - asked.at > KEEP) {
    const answer = fetch("/api/church-weather", { signal: AbortSignal.timeout(6000) })
      .then((response) => response.ok ? response.json() as Promise<Record<string, Weather>> : {})
      .catch(() => ({}));
    asked = { at: Date.now(), answer };
  }
  return asked.answer;
}

// Ինչ է անում այս ֆայլը. եղանակի տեսակը, լույսը վատ եղանակին և հարցումը սերվերին. կանչում են clock.ts-ը, types-light.ts-ը և app/data/church-weather.server.ts-ը։
