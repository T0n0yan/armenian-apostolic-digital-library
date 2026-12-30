// Հյուսկեն քանդակների նկարները՝ Մայր Տաճարի գոտին և Նարեկացու (Արմավիր) խաչքարերը։

/** Խաչքարի քանդակի մեկ քառակուսին մետրով. նույն թիվն է scripts/church3d/narekatsi_portal.py-ում (CELL)։ */
export const CARVED_SIZE = 2.95 / 12;

/** Քանդակված շերտը՝ մուգ եզր, բաց մարմին, լույս մեջքին (լայնությունները՝ `cell`-ի մասերով)։ */
const STRAND = [[0.36, "#978980"], [0.24, "#ece5df"], [0.08, "#f8f4f0"]] as const;

function carve(ctx: CanvasRenderingContext2D, cell: number) {
  for (const [width, color] of STRAND) {
    ctx.lineWidth = cell * width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

/** Հյուսկեն քանդակ՝ իրար վրայով անցնող ալիքաձև շերտեր մուգ խորքի վրա։ */
export function drawKnot(ctx: CanvasRenderingContext2D, full: number) {
  const cell = full / 16;
  ctx.fillStyle = "#b3a499";
  ctx.fillRect(0, 0, full, full);
  for (let row = 0; row < 16; row++) for (let k = -1; k < 17; k++) {
    const middle = (row + 0.5) * cell, from = k * cell;
    // Ամեն խաչումի վրա հերթով մեկն է վերևում
    for (const turn of k % 2 ? [1, -1] : [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(from, middle - turn * cell * 0.36);
      ctx.bezierCurveTo(from + cell * 0.45, middle - turn * cell * 0.36, from + cell * 0.55, middle + turn * cell * 0.36, from + cell, middle + turn * cell * 0.36);
      carve(ctx, cell);
    }
  }
}

/** Շեղ ցանց (ձախ խաչքարը)՝ իրար տակով ու վրայով անցնող շերտեր, արանքներում՝ խորը անցքեր։ */
export function drawLattice(ctx: CanvasRenderingContext2D, full: number) {
  const cell = full / 8, half = cell / 2;
  ctx.fillStyle = "#4d4039";
  ctx.fillRect(0, 0, full, full);
  for (let row = 0; row <= 8; row++) for (let k = 0; k <= 8; k++) {
    if ((row + k) % 2) continue;
    // Ամեն խաչումի վրա հերթով մեկն է վերևում
    for (const turn of row % 2 ? [1, -1] : [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(k * cell - half, row * cell - turn * half);
      ctx.lineTo(k * cell + half, row * cell + turn * half);
      carve(ctx, cell * 2.1);
    }
  }
}

/** Հյուսած քառակուսիներ (աջ խաչքարը)՝ չորս օղակ և շեղ խաչ, շուրջը՝ շրջանակ։ */
export function drawBraid(ctx: CanvasRenderingContext2D, full: number) {
  const cell = full / 4;
  ctx.fillStyle = "#4d4039";
  ctx.fillRect(0, 0, full, full);
  ctx.beginPath();
  ctx.rect(full * 0.06, full * 0.06, full * 0.88, full * 0.88);
  carve(ctx, cell * 0.7);
  const spots = [[0.31, 0.31], [0.69, 0.31], [0.31, 0.69], [0.69, 0.69]] as const;
  const loop = ([x, y]: (typeof spots)[number], from: number, to: number) => {
    ctx.beginPath();
    ctx.arc(full * x, full * y, cell * 0.62, from, to);
    carve(ctx, cell * 0.8);
  };
  for (const spot of spots) loop(spot, 0, Math.PI * 2);
  for (const turn of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(full * 0.1, full * (0.5 - turn * 0.4));
    ctx.lineTo(full * 0.9, full * (0.5 + turn * 0.4));
    carve(ctx, cell * 0.8);
  }
  // Շեղ շերտը օղակի մեջտեղի կողմում վերևով է անցնում, դրսի կողմում՝ տակով
  for (const spot of spots) {
    const out = Math.atan2(spot[1] - 0.5, spot[0] - 0.5);
    loop(spot, out - 0.5, out + 0.5);
  }
}

// Ինչ է անում այս ֆայլը. նկարում է հյուսկեն քանդակները. կանչում է stone.ts-ը։
