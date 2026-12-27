// Պատուհանի ժամը. սովորաբար եկեղեցու մոտի իրական ժամն է, կոճակով սահուն անցնում է գիշերվա կամ ցերեկվա և հետ։
import { isDark, skyCss } from "./daylight";
import { clockAt, HORIZON, horizonTime, otherTime, phaseOf, sunOver, travel } from "./sun-path";
import { loadWeather, skyLight, WEATHER_ON, type Weather } from "./weather";

/** Մայրամուտի կամ արևածագի տևողությունը (մվ)։ */
export const LASTS = 7000;
const MINUTE = 60_000;

export type SkyClock = ReturnType<typeof createSkyClock>;

export function createSkyClock(id: string) {
  let church = id, time = Date.now(), other = false, frame = 0, minute = 0;
  const listeners = new Set<() => void>();
  const tell = () => { for (const listener of listeners) listener(); };
  let weather: Record<string, Weather> = {};
  /** Եղանակը խնդրում ենք մեր սերվերից. weather.ts-ը 15 րոպեում մեկից հաճախ չի հարցնում։ */
  const ask = () => void (WEATHER_ON && loadWeather().then((next) => { if (next !== weather) { weather = next; tell(); } }));
  const light = () => skyLight(sunOver(church, time).height, weather[church] ?? null);
  const set = (next: number) => { time = next; tell(); };

  /** Իրական ժամը շարունակվում է. րոպեն մեկ, և երբ էջը նորից բացում են։ */
  const follow = () => {
    if (document.hidden) return;
    ask();
    if (!other && !frame) set(Date.now());
  };
  const go = (to: number) => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { set(to); return; }
    const at = travel(church, time, to), begin = performance.now();
    const step = (now: number) => {
      const part = Math.min(1, Math.max(0, (now - begin) / LASTS));
      frame = part < 1 ? requestAnimationFrame(step) : 0;
      set(part < 1 ? at(part) : to);
    };
    frame = requestAnimationFrame(step);
  };

  return {
    /** Լսում է ժամի ամեն փոփոխությունը. վերադարձնում է դադարեցնողը (useSyncExternalStore-ի համար)։ */
    watch(listener: () => void) {
      if (!listeners.size) {
        ask();
        minute = window.setInterval(follow, MINUTE);
        document.addEventListener("visibilitychange", follow);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size) return;
        window.clearInterval(minute);
        document.removeEventListener("visibilitychange", follow);
        cancelAnimationFrame(frame);
        frame = 0;
      };
    },
    setChurch(next: string) { if (next !== church) { church = next; tell(); } },
    /** Ցերեկից գիշեր կամ գիշերից ցերեկ, երկրորդ սեղմումով՝ հետ իրական ժամին։ */
    turn() { other = !other; go(other ? otherTime(church, Date.now()) : Date.now()); },
    /** Այն պահը, երբ արևը հորիզոնին է՝ `turn`-ով սկսված անցման մեջ։ */
    horizon: () => horizonTime(church, time),
    time: () => time,
    /** Վերջում ցերե՞կ կլինի (կոճակի պատկերի համար, փոխվում է սեղմելուն պես)։ */
    day: () => (sunOver(church, Date.now()).height >= HORIZON) !== other,
    /** Երկինքը մո՞ւգ է հիմա (գրության գույնի համար)։ */
    dark: () => isDark(light()),
    /** Նույն երկինքը CSS-ով՝ մինչև 3D-ն բացվի։ */
    css: () => skyCss(light()),
    /** Եկեղեցու մոտի եղանակը. `null`՝ պարզ։ */
    weather: () => weather[church] ?? null,
    /** «Հիմա՝ 17:20, մայրամուտ»։ Անցման ընթացքում ժամը հինգ րոպեի քայլով է, որ կարդացվի։ */
    label() {
      const shown = frame ? Math.round(time / (5 * MINUTE)) * 5 * MINUTE : time;
      return `${other || frame ? "" : "Հիմա՝ "}${clockAt(shown)}, ${phaseOf(church, time)}`;
    },
  };
}

// Ինչ է անում այս ֆայլը. վարում է երկնքի ժամը և մայրամուտի անիմացիան. ստեղծում է guide-stage.tsx-ը, լսում են sky-label.tsx-ը և types-stage.tsx-ը։
