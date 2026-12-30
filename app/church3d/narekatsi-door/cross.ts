// Դռան ծաղկած խաչը՝ կրկնակի շերտերով թևեր, ծայրերին տերև և երկու գալար, ներքևից ելնող տերևներ։
import { arc, type Relief, type Spot } from "./relief";

/** Թևերը խաչի կենտրոնից (մետր)՝ ուղղությունը, երկարությունը, ծայրի կեսլայնությունը։ */
const ARMS = [[0, 0.158, 0.043], [90, 0.158, 0.05], [180, 0.305, 0.05], [270, 0.158, 0.05]] as const;

/** Աջ տերևի ուղիները լուսանկարից՝ խաչի կենտրոնից հաշված (մետր)։ */
const STEM: Spot[] = [[0.057, -0.05], [0.057, -0.075], [0.068, -0.113], [0.1, -0.157], [0.147, -0.205], [0.178, -0.26], [0.181, -0.315], [0.155, -0.362], [0.107, -0.384], [0.062, -0.378], [0.032, -0.352], [0.014, -0.322]];
const CURLS: [wide: number, path: Spot[]][] = [
  // Վերևի գալարը և պոչիկը
  [0.014, [[0.079, -0.13], [0.077, -0.105], [0.088, -0.09], [0.103, -0.094], [0.106, -0.11], [0.096, -0.12], [0.089, -0.113]]],
  [0.013, [[0.099, -0.095], [0.113, -0.108], [0.117, -0.133], [0.119, -0.16], [0.128, -0.17], [0.138, -0.163]]],
  // Ներսի երեք գալարը
  [0.019, [[0.165, -0.262], [0.15, -0.243], [0.125, -0.234], [0.1, -0.24], [0.091, -0.258], [0.1, -0.274], [0.117, -0.272], [0.12, -0.26]]],
  [0.018, [[0.168, -0.315], [0.155, -0.297], [0.133, -0.288], [0.112, -0.292], [0.103, -0.308], [0.112, -0.322], [0.127, -0.32], [0.129, -0.309]]],
  [0.015, [[0.158, -0.345], [0.143, -0.334], [0.123, -0.333], [0.11, -0.343], [0.107, -0.358]]],
  [0.013, [[0.165, -0.262], [0.149, -0.268], [0.137, -0.278], [0.134, -0.288]]],
];

const turn = ([x, y]: Spot, degrees: number): Spot => {
  const a = -degrees * Math.PI / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

/** `y`՝ խաչի կենտրոնի բարձրությունը դռան վրա։ */
export function carveCross(relief: Relief, y: number) {
  const put = (path: readonly Spot[], degrees = 0, side = 1) => path.map(([u, v]): Spot => { const [a, b] = turn([u * side, v], degrees); return [a, b + y]; });
  for (const [degrees, long, half] of ARMS) {
    for (const side of [-1, 1]) {
      // Թևի եզրը՝ կենտրոնում խաչվում է մյուսի հետ, ծայրում բացվում
      relief.band(put([[-0.012, -0.012], [0.004, 0.006], [0.014, 0.03], [0.018, long * 0.4], [0.026, long * 0.7], [half, long]], degrees, side), { wide: 0.0195, high: 0.017, groove: true });
      // Ծայրի տերևը և երկու գալարը
      const [u, v] = [half + 0.004, long + 0.004];
      const leaf: Spot[] = [[u - 0.005, v - 0.005], [u - 0.001, v + 0.02], [u + 0.012, v + 0.034], [u + 0.034, v + 0.04], [u + 0.035, v + 0.018], [u + 0.022, v + 0.002]];
      relief.slab(orient(put(leaf, degrees, side)), 0.013);
      relief.band(put([[u, v], [u + 0.014, v + 0.016], [u + 0.03, v + 0.034]], degrees, side), { wide: 0.007, high: 0.005, z: 0.0125, taper: 0.4 });
      for (const [a, b] of [[u + 0.013, v - 0.011], [u - 0.016, v + 0.011]] as const) {
        relief.band(put(arc(a, b, 0.0105), degrees, side), { wide: 0.0105, high: 0.018, closed: true });
        const [[cx, cy]] = put([[a, b]], degrees, side);
        relief.dome(cx, cy, 0.0062, 0.016);
      }
    }
    relief.band(put([[-half, long], [-half * 0.5, long - 0.012], [0, long - 0.017], [half * 0.5, long - 0.012], [half, long]], degrees), { wide: 0.0175, high: 0.016, groove: true });
  }
  for (const side of [-1, 1]) {
    relief.band(put(STEM, 0, side), { wide: 0.031, high: 0.019, groove: true, taper: 0.6 });
    for (const [wide, path] of CURLS) {
      relief.band(put(path, 0, side), { wide: wide * 1.2, high: 0.016, taper: 0.55 });
    }
    for (const [u, v, r] of [[0.095, -0.116, 0.009], [0.113, -0.265, 0.011], [0.122, -0.315, 0.0105]] as const) relief.dome(side * u, y + v, r, 0.018);
  }
}

/** Ուրվագիծը ժամսլաքին հակառակ, որ տախտակի երեսը դեպի նայողը լինի։ */
function orient(path: Spot[]) {
  const area = path.reduce((sum, [x, y], i) => { const [u, v] = path[(i + 1) % path.length]; return sum + x * v - u * y; }, 0);
  return area > 0 ? path : path.reverse();
}

// Ինչ է անում այս ֆայլը. քանդակում է դռան խաչը և տերևները. կանչում է door.ts-ը։
