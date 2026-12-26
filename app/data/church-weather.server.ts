// Եկեղեցիների եղանակը Open-Meteo-ից (առանց բանալու)։ Հարցնում է միայն սերվերը և միայն եկեղեցիների տեղերով. ընթերցողի ոչ մի տվյալ չի ուղարկվում։
import { CHURCH_PLACES } from "../church3d/sky/places";
import type { Weather } from "../church3d/sky/weather";
import { CHURCH_TYPES } from "../church3d/types";

type Current = { weather_code: number; cloud_cover: number; snow_depth: number | null };
/** `at`՝ վերջին փորձը, `got`՝ երբ է իրոք ստացվել։ */
type Stored = { at: number; got: number; weather: Record<string, Weather> };

const MINUTE = 60_000;
/** Այսքան է թարմ պատասխանը (անվճար սահմանը օրական 10 000 հարցում է). ծառայությունը չաշխատելիս հինը տալիս ենք մինչև `LAST`։ */
const FRESH = 30 * MINUTE, LAST = 3 * 60 * MINUTE;
const KEY = "https://church-weather.internal/v1";

/** WMO կոդերը (Open-Meteo-ի weather_code)՝ անձրևի և ձյան ուժը։ */
const RAIN: Readonly<Record<number, number>> = { 51: 0.3, 53: 0.4, 55: 0.5, 56: 0.3, 57: 0.5, 61: 0.5, 63: 0.75, 65: 1, 66: 0.5, 67: 1, 80: 0.5, 81: 0.8, 82: 1, 95: 0.8, 96: 1, 99: 1 };
const SNOW: Readonly<Record<number, number>> = { 71: 0.4, 73: 0.7, 75: 1, 77: 0.4, 85: 0.5, 86: 1 };

/** Ծառայության պատասխանից մեր տեսքը. `null`՝ պարզ կամ քիչ ամպամած (ոչինչ չի փոխվում)։ */
export function toWeather(current: Partial<Current> | undefined): Weather | null {
  if (!current || !Number.isFinite(current.weather_code)) return null;
  const code = current.weather_code!, rain = RAIN[code] ?? 0, snow = SNOW[code] ?? 0, fog = code === 45 || code === 48 ? 0.8 : 0;
  const cover = Number.isFinite(current.cloud_cover) ? current.cloud_cover! / 100 : code === 3 ? 1 : 0;
  const cloud = rain || snow ? Math.max(0.88, cover) : fog ? 0.85 : cover >= 0.75 ? cover : 0;
  // 1 սմ-ից սկսած երևում է, 8 սմ-ը ծածկում է ամեն ինչ
  const depth = Number.isFinite(current.snow_depth) ? current.snow_depth! : 0;
  const lying = Math.min(1, Math.max(depth >= 0.01 ? 0.35 + depth * 8 : 0, snow ? 0.3 + 0.3 * snow : 0));
  return cloud || lying ? { cloud, rain, snow, lying, fog } : null;
}

async function ask(): Promise<Stored["weather"]> {
  const places = CHURCH_TYPES.map(({ id }) => ({ id, ...CHURCH_PLACES[id] }));
  const query = new URLSearchParams({
    latitude: places.map((place) => place.latitude).join(), longitude: places.map((place) => place.longitude).join(),
    current: "weather_code,cloud_cover,snow_depth",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new Error(`weather ${response.status}`);
  const answer = await response.json() as { current?: Partial<Current> }[];
  if (!Array.isArray(answer) || answer.length !== places.length) throw new Error("weather: unexpected answer");
  return Object.fromEntries(places.flatMap(({ id }, i) => { const weather = toWeather(answer[i].current); return weather ? [[id, weather]] : []; }));
}

let asking: Promise<Stored> | null = null;

/** Ամեն եկեղեցու եղանակը (պարզ լինելու դեպքում նրա անունը չկա)։ Սխալ չի գցում. վատագույն դեպքում բոլորը պարզ են։ */
export async function churchWeather(later: (work: Promise<unknown>) => void): Promise<Stored["weather"]> {
  const cache = (caches as CacheStorage & { default: Cache }).default, now = Date.now();
  const old = await cache.match(KEY).then((hit) => hit?.json() as Promise<Stored> | undefined).catch(() => undefined);
  if (old && now - old.at < FRESH) return old.weather;
  // Միաժամանակ եկած ընթերցողները սպասում են նույն մեկ հարցմանը
  asking ??= ask().then((weather) => ({ at: now, got: now, weather }), (error: unknown) => {
    console.error("church weather", error);
    // Հինգ րոպեից նորից կփորձենք
    const kept = old && now - old.got < LAST;
    return { at: now - FRESH + 5 * MINUTE, got: kept ? old.got : 0, weather: kept ? old.weather : {} };
  }).finally(() => { asking = null; });
  const next = await asking;
  later(cache.put(KEY, Response.json(next, { headers: { "cache-control": `public, max-age=${LAST / 1000}` } })).catch(() => undefined));
  return next.weather;
}

// Ինչ է անում այս ֆայլը. բերում և պահում է եկեղեցիների եղանակը. կանչում է routes/church-weather.ts-ը։
