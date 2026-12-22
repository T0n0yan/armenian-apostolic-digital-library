// Հեռախոսի նկարների ժապավենը. վերևից ուղիղ է, ներքևում գնում է էկրանի խորքը և հետ է գալիս (ավազի ժամացույցի ձև)։
import { clamp, mix } from "./motion";

/** Քանի տողով է կառուցված մեկ նկարը (renderer-ի ցանցը նույն քանակով է)։ */
export const ROWS = 32;
/** Նկարների արանքը ժապավենի վրա։ */
export const GAP = 8;

/** Ժապավենի մեկ կետ. որքան է անցել ժապավենը (`along`, 0՝ կենտրոնական նկարի վերևը), էկրանի բարձրությունը, լայնությունը (0…1) և լույսը։ */
type Point = [along: number, y: number, wide: number, light: number];
export type Band = { top: number; step: number; card: { width: number; height: number }; path: Point[] };

const wave = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

export function bandFor(width: number, height: number, top: number, step: number): Band {
  const low = top + step;
  const fold = (y: number) => clamp((y - low) / (height + 18 - low));
  // Մեկ փափուկ կոր. անկյուն կամ ուղիղ կտոր չկա, այդ պատճառով նկարների միացման տեղը չի երևում
  const wideAt = (y: number) => (y < top ? 1 - 0.5 * wave(clamp((top - y) / 190)) : y < low ? 1 : 1 - 0.68 * wave(2 * fold(y)));
  const lightAt = (y: number) => (y < top ? 1 - 0.32 * clamp((top - y) / 120) : y < low ? 1 : 1 - 0.2 * wave(2 * fold(y)) - 0.26 * Math.max(0, Math.sin(2 * Math.PI * fold(y))) ** 1.5);
  // Որքան նեղ, այնքան հեռու. խորքում էկրանի մեկ կետին ավելի շատ ժապավեն է ընկնում
  const run = (end: number, way: 1 | -1) => {
    const points: Point[] = [[0, top, 1, 1]];
    let [along, y, wide] = points[0];
    while ((end - y) * way > 0) {
      const next = wideAt(y + way * 3);
      along += way * Math.hypot(6 / (wide + next), width * 0.46 * (1 / next - 1 / wide));
      y += way * 3;
      wide = next;
      points.push([along, y, wide, lightAt(y)]);
    }
    return points;
  };
  return { top, step, card: { width: width * 0.86, height: step - GAP }, path: [...run(-60, -1).reverse(), ...run(height + 60, 1).slice(1)] };
}

/** Մեկ նկարի տողերը (y, լայնություն, լույս), կամ null՝ երբ էկրանից դուրս է։ */
export function bandRows({ path, card }: Band, from: number): Float32Array | null {
  const last = path.length - 1;
  if (from >= path[last][0] || from + card.height <= path[0][0]) return null;
  const rows = new Float32Array((ROWS + 1) * 3);
  let at = 0;
  for (let row = 0; row <= ROWS; row++) {
    const along = clamp(from + (card.height * row) / ROWS, path[0][0], path[last][0]);
    while (at < last - 1 && path[at + 1][0] < along) at++;
    const [a, b] = [path[at], path[at + 1]];
    const part = (along - a[0]) / (b[0] - a[0]);
    for (let k = 0; k < 3; k++) rows[row * 3 + k] = mix(a[k + 1], b[k + 1], part);
  }
  return rows;
}

/** Ժապավենի ո՞ր կետն է էկրանի այս բարձրության վրա։ */
export function bandAt({ path }: Band, y: number) {
  return path.find((point) => point[1] >= y) ?? path[path.length - 1];
}

// Ինչ է անում այս ֆայլը. հաշվում է հեռախոսի ժապավենի ձևը (առանց բրաուզերի, թեստերով). նկարում է ribbon.ts-ը։
