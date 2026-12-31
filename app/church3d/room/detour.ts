// Շրջանցել սյուները. երբ ուղիղ ճանապարհը փակ է, ասում է՝ նախ որտեղով անցնել։
import type { Pt } from "../model";

/** Սյուն կամ պատ հատակագծում՝ [x0, x1, z0, z1]։ */
export type Block = readonly [number, number, number, number];
const far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Հատվածը անցնո՞ւմ է արկղի միջով (եզրերից 0.35 մ հեռու մնալով, ինչքան մարդու ուսն է)։ */
function crosses(a: Pt, b: Pt, [x0, x1, z0, z1]: Block) {
  let from = 0, to = 1;
  for (const [axis, lo, hi] of [[0, x0 - 0.35, x1 + 0.35], [1, z0 - 0.35, z1 + 0.35]] as const) {
    const way = b[axis] - a[axis];
    if (Math.abs(way) < 1e-9) { if (a[axis] <= lo || a[axis] >= hi) return false; continue; }
    const [p, q] = [(lo - a[axis]) / way, (hi - a[axis]) / way];
    from = Math.max(from, Math.min(p, q));
    to = Math.min(to, Math.max(p, q));
  }
  return from < to;
}

/** Հաջորդ կանգառը `from`-ից `to` գնալիս, կամ null, երբ ուղիղ ճանապարհը բաց է (կամ ճանապարհ չկա)։ `stops`՝ սյուների արանքների կետերը։ */
export function detour(from: Pt, to: Pt, blocks: readonly Block[], stops: readonly Pt[]): Pt | null {
  const open = (a: Pt, b: Pt) => !blocks.some((block) => crosses(a, b, block));
  if (open(from, to)) return null;
  // Ամենակարճ մնացած ճանապարհը ամեն կանգառից (քիչ կետ է, պարզ կրկնությունը բավական է)
  const left = stops.map((stop) => (open(stop, to) ? far(stop, to) : Infinity));
  for (let round = 0; round < stops.length; round++) stops.forEach((a, i) => stops.forEach((b, k) => { const long = far(a, b) + left[k]; if (long < left[i] - 1e-9 && open(a, b)) left[i] = long; }));
  let best: Pt | null = null, least = Infinity;
  stops.forEach((stop, i) => { const long = far(from, stop) + left[i]; if (far(from, stop) > 0.05 && long < least && open(from, stop)) { least = long; best = stop; } });
  return best;
}

// Ինչ է անում այս ֆայլը. գտնում է ճանապարհը սյուների արանքով. կանչում է scene.ts-ը (inside-stage.tsx-ի տվածով)։
