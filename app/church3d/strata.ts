/** Քարերի շերտերը (Ծիծեռնավանք)՝ ներքևում մուգ, մեջտեղում շագանակագույն, քիվի տակ բաց։ Շերտի սահմանն անցնում է քարերով, ոչ թե ուղիղ գծով։
 *  `strata`՝ երկար պատերը, `facade`՝ արևելյան և արևմտյան ճակատները, որտեղ բաց քարերը գնում են տանիքի թեքությամբ։ */
type Zone = "dark" | "brown" | "light";

/** Նկարի կողմը (մետր)՝ պատի ամբողջ բարձրությունից մեծ, որ շերտերը չկրկնվեն իրար վրա։ */
export const STRATA_SIZE = 14.4;
const FULL = 1280, ROWS = 32, STONES = 16;

/** Ամեն շերտի գույները՝ ամենաբաց քարի համեմատ։ */
const COLORS: Record<Zone, readonly (readonly [number, number, number])[]> = {
  dark: [[0.64, 0.61, 0.59], [0.7, 0.66, 0.62], [0.6, 0.58, 0.57], [0.76, 0.7, 0.63]],
  brown: [[0.85, 0.79, 0.7], [0.81, 0.74, 0.65], [0.88, 0.83, 0.75], [0.79, 0.75, 0.69]],
  light: [[1, 1, 1], [0.97, 0.96, 0.94], [0.94, 0.92, 0.88]],
};

/** Տանիքի ներքևի եզրը ճակատին՝ կենտրոնից `x` հեռու (scripts/church3d/tsitsernavank.py)։ */
const roofline = (x: number) => x < 3 ? 12.5 - x * 0.53 : 9.75 - (x - 3) * 0.43;

export function drawStrata(kind: "strata" | "facade", next: () => number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = FULL;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#a89d91";
  ctx.fillRect(0, 0, FULL, FULL);
  const tall = FULL / ROWS, wide = FULL / STONES, scale = STRATA_SIZE / FULL;
  const wave = (x: number, turns: number, from: number) => Math.sin((x / STRATA_SIZE) * Math.PI * 2 * turns + from);

  const zoneOf = (x: number, height: number): Zone => {
    const side = Math.abs(x > STRATA_SIZE / 2 ? x - STRATA_SIZE : x);
    const low = 4.1 + wave(x, 1, 1) * 0.35 + wave(x, 3, 2) * 0.35 + (next() - 0.5) * 1.1;
    const jump = (next() - 0.5) * 0.7;
    const light = kind === "strata" ? height > 7.3 + wave(x, 2, 0) * 0.5 + wave(x, 5, 1) * 0.25 + jump
      : roofline(side) - height < (side < 3 ? 0.95 : 1.5) + wave(x, 3, 0) * 0.3 + jump || (side < 0.9 && height > 7.4 && height < 8.6 && next() < 0.7);
    const stray = next();
    if (light) return stray < 0.07 ? "brown" : "light";
    if (height < low) return stray < 0.28 ? "brown" : "dark";
    return stray < 0.08 ? "dark" : stray < 0.14 ? "light" : "brown";
  };

  for (let row = 0; row < ROWS; row++) {
    // Քարերի լայնությունը տարբեր է, ինչպես իրական պատին
    const joints = Array.from({ length: STONES }, (_, k) => (k + (row % 2 ? 0.5 : 0) + (next() - 0.5) * 0.4) * wide);
    for (let k = 0; k < STONES; k++) {
      const from = joints[k], to = k + 1 < STONES ? joints[k + 1] : joints[0] + FULL;
      const colors = COLORS[zoneOf(((from + to) / 2 * scale) % STRATA_SIZE, STRATA_SIZE - (row + 0.5) * tall * scale)];
      const [r, g, b] = colors[Math.floor(next() * colors.length)], light = 232 + next() * 23;
      ctx.fillStyle = `rgb(${light * r} ${light * g} ${light * b})`;
      for (const x of [from - FULL, from, from + FULL]) ctx.fillRect(x + 0.7, row * tall + 0.7, to - from - 1.4, tall - 1.4);
    }
  }
  return canvas;
}

// Ինչ է անում այս ֆայլը. նկարում է Ծիծեռնավանքի պատերի քարերը՝ ըստ բարձրության տարբեր գույնով. կանչում է stone.ts-ը։
