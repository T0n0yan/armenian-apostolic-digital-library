// Դռան կլոր հյուսկեն վարդյակը և «Հայր մեր»-ի մագաղաթը։
import { arc, type Relief, type Spot } from "./relief";

/** `y`՝ կենտրոնը, `r`՝ շառավիղը (մետր)։ Ութ անգամ կրկնվող հյուսվածք։ */
export function carveRosette(relief: Relief, y: number, r: number) {
  const polar = (k: number, list: readonly (readonly [part: number, degrees: number])[], side = 1) => list.map(([part, degrees]): Spot => {
    const a = (90 + 45 * k + side * degrees) * Math.PI / 180;
    return [r * part * Math.cos(a), y + r * part * Math.sin(a)];
  });
  relief.band(arc(0, y, r, 0, 360, 40), { wide: r * 0.035, high: 0.009, closed: true });
  relief.band(arc(0, y, r * 0.17), { wide: r * 0.05, high: 0.016, closed: true });
  relief.band(Array.from({ length: 32 }, (_, i): Spot => { const a = i / 32 * Math.PI * 2, part = r * (0.095 + 0.02 * Math.cos(8 * a)); return [part * Math.cos(a), y + part * Math.sin(a)]; }), { wide: r * 0.03, high: 0.012, closed: true });
  for (let k = 0; k < 8; k++) {
    // Մեծ օղակը՝ կենտրոնից դեպի եզրը, երկու կողքինների հետ հյուսված
    relief.band(polar(k, [[0.27, 0], [0.32, 20], [0.45, 24], [0.6, 14], [0.76, 15], [0.88, 24], [0.955, 17], [0.965, 0], [0.955, -17], [0.88, -24], [0.76, -15], [0.6, -14], [0.45, -24], [0.32, -20]]), { wide: r * 0.052, high: 0.015, closed: true, weave: 4 });
    for (const side of [-1, 1]) {
      // Ներսի արմավիկը
      relief.band(polar(k, [[0.36, 0], [0.45, 5], [0.55, 9], [0.64, 6], [0.72, 9], [0.8, 12], [0.88, 7], [0.87, -1], [0.79, -5], [0.71, -2]], side), { wide: r * 0.05, high: 0.013, taper: 0.5, weave: 1.5 });
      const [[cx, cy]] = polar(k, [[0.66, 11.5]], side);
      relief.dome(cx, cy, r * 0.034, 0.013);
    }
    const [[bx, by]] = polar(k, [[0.545, 0]]);
    relief.dome(bx, by, r * 0.045, 0.016);
    const [[ox, oy]] = polar(k, [[0.93, 22.5]]);
    relief.dome(ox, oy, r * 0.022, 0.01);
  }
}

/** Մագաղաթը՝ գալարված չորս անկյունով։ `low`, `high`՝ ներքևի և վերևի եզրերը, `half`՝ կեսլայնությունը։ */
export function carveScroll(relief: Relief, low: number, high: number, half: number) {
  const inner = half - 0.034, body: Spot[] = [];
  const side = Array.from({ length: 9 }, (_, i): Spot => { const t = i / 8; return [inner + 0.02 * (2 * t - 1) ** 2, low + 0.03 + (high - low - 0.045) * t]; });
  body.push(...side, ...side.map(([x, y]): Spot => [-x, y]).reverse());
  relief.slab(body, 0.009);
  // Ներքևի գլանը և վերևի ծալքը
  relief.band([[-inner - 0.01, low + 0.03], [0, low + 0.026], [inner + 0.01, low + 0.03]], { wide: 0.05, high: 0.017 });
  relief.band([[-half + 0.03, high - 0.004], [-inner * 0.6, high - 0.01], [inner * 0.6, high - 0.01], [half - 0.03, high - 0.004]], { wide: 0.012, high: 0.014 });
  for (const k of [-1, 1]) for (const [y, up] of [[high - 0.03, 1], [low + 0.03, -1]] as const) {
    // Պարույրը՝ եզրից դեպի ներս
    const spiral = Array.from({ length: 22 }, (_, i): Spot => { const a = (100 - i * 26) * Math.PI / 180, r = 0.028 * (1 - i / 27); return [k * (half - 0.026 + r * Math.cos(a)), y + up * r * Math.sin(a)]; });
    relief.band(spiral, { wide: 0.0085, high: 0.02, taper: 0.6 });
    relief.dome(k * (half - 0.026), y, 0.02, 0.008);
  }
}

// Ինչ է անում այս ֆայլը. քանդակում է վարդյակը և մագաղաթը. կանչում է door.ts-ը։
