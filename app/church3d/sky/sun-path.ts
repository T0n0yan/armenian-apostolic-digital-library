// Արևը եկեղեցու վրա. որտեղ է տվյալ պահին, ինչպես է կոչվում այդ պահը, և ինչպես անցնել ցերեկից գիշեր ու հետ։
import { sunPosition } from "../../../shared/sun";
import { daylight, lightShift } from "./daylight";
import { CHURCH_PLACES, CHURCH_ZONE } from "./places";

const RAD = Math.PI / 180, HOUR = 3_600_000, DAY = 24 * HOUR;
/** Արևը ծագած է համարվում, երբ վերին եզրը երևում է հորիզոնին։ */
export const HORIZON = -0.833;

export type Sun = {
  /** Հորիզոնից, աստիճան։ */
  height: number;
  /** Դեպի արևը՝ մոդելի առանցքներով (three.js. x՝ հարավ, y՝ վեր, z՝ արևմուտք), հաշված եկեղեցու իրական թեքությունը։ */
  way: readonly [number, number, number];
};

export function sunOver(id: string, time: number): Sun {
  const { latitude, longitude, faces } = CHURCH_PLACES[id] ?? CHURCH_PLACES.etchmiadzin;
  const { height, azimuth } = sunPosition(new Date(time), latitude, longitude);
  const turn = (azimuth - (faces - 90)) * RAD, flat = Math.cos(height * RAD);
  return { height, way: [-Math.cos(turn) * flat, Math.sin(height * RAD), -Math.sin(turn) * flat] };
}

/**
 * Լույսի կողմը եկեղեցու վրա։ Հորիզոնական ուղղությունն արևինն է, բայց ցածր արևը մի քիչ բարձրացնում ենք (0° → 28°, 43°-ից
 * վեր՝ իրականը). իրական երկար ստվերը գնում էր կադրից դուրս, և չէր հասկացվում, որ եկեղեցունն է (տիրոջ խնդրանք, 2026-12-27)։
 */
export function shadeWay({ height, way: [x, , z] }: Sun): [number, number, number] {
  const lifted = Math.max(height, 28 + Math.max(0, height) * 0.35) * RAD, flat = Math.hypot(x, z) || 1;
  return [x / flat * Math.cos(lifted), Math.sin(lifted), z / flat * Math.cos(lifted)];
}

const heightAt = (id: string, time: number) => sunOver(id, time).height;

/** Հաջորդ պահը, երբ արևն անցնում է `level` բարձրությունը (`up`՝ բարձրանալիս), րոպեի ճշտությամբ։ */
function crossing(id: string, from: number, level: number, up: boolean) {
  const step = 10 * 60_000, over = (time: number) => (heightAt(id, time) >= level) === up;
  let time = from;
  while (time < from + 2 * DAY && !(over(time + step) && !over(time))) time += step;
  let low = time, high = time + step;
  while (high - low > 30_000) { const middle = (low + high) / 2; if (over(middle)) high = middle; else low = middle; }
  return high;
}

/** Հակառակ տեսքի պահը. ցերեկը՝ այս երեկո լրիվ մութը, գիշերը՝ մոտակա օրվա կեսօրից հետոն (արևն այդ ժամին ճակատի կողմից է)։ */
export function otherTime(id: string, now: number) {
  if (heightAt(id, now) >= HORIZON) return crossing(id, now, -16, false);
  const rise = crossing(id, now, HORIZON, true);
  return rise + (crossing(id, rise, HORIZON, false) - rise) * 0.7;
}

/**
 * Ժամանակի ճանապարհը `from`-ից `to` (միշտ առաջ)՝ 0–1։ Ընթանում է ըստ լույսի փոփոխության. մայրամուտն ու արևածագը
 * դանդաղ են անցնում, խոր գիշերը՝ արագ, և ոչ մի կադրում գույնը կտրուկ չի ցատկում։ Ցերեկը հաշվում ենք նաև ստվերի
 * շարժումը, որ այն հանգիստ պտտվի։
 */
export function travel(id: string, from: number, to: number) {
  while (to <= from) to += DAY;
  const count = 480, sums = [0];
  let last = daylight(heightAt(id, from)), shade = shadeWay(sunOver(id, from));
  for (let i = 0; i < count; i++) {
    const sun = sunOver(id, from + (to - from) * (i + 1) / count), next = daylight(sun.height), way = shadeWay(sun);
    sums.push(sums[i] + 0.0008 + lightShift(last, next) + next.shadow * Math.hypot(...way.map((part, k) => part - shade[k])));
    last = next;
    shade = way;
  }
  return (part: number) => {
    const eased = part * part * (3 - 2 * part), goal = eased * sums[count];
    let i = 0;
    while (i < count - 1 && sums[i + 1] < goal) i++;
    return from + (to - from) * Math.min(1, (i + (goal - sums[i]) / (sums[i + 1] - sums[i])) / count);
  };
}

/** Օրվա պահի անունը։ */
export function phaseOf(id: string, time: number) {
  const height = heightAt(id, time), rising = heightAt(id, time + 60_000) > height;
  if (height < -12) return "գիշեր";
  if (height < HORIZON) return rising ? "արշալույս" : "մթնշաղ";
  if (height < 5) return rising ? "արևածագ" : "մայրամուտ";
  if (rising && height < 15) return "առավոտ";
  return "ցերեկ";
}

const CLOCK = new Intl.DateTimeFormat("hy-AM", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: CHURCH_ZONE });
/** Ժամը եկեղեցու մոտ («17:20»)։ */
export const clockAt = (time: number) => CLOCK.format(time);

// Ինչ է անում այս ֆայլը. արևի ճանապարհը եկեղեցու վրայով. կանչում են clock.ts-ը և types-light.ts-ը։
