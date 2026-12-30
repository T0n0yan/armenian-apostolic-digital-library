// Դռան կամարի շուրջի քանդակված քառակուսիները՝ ինը հյուսվածք և խաչ, մեկ նկարի մեջ։
import { CanvasTexture, SRGBColorSpace } from "three";

/** Սյան քառակուսիների հերթը վերևից ներքև (դռան լուսանկարներից)։ 0–8՝ հյուսվածքները, 9՝ խաչը։ */
export const COLUMN = [0, 1, 2, 3, 4, 5, 6, 1, 0, 0, 7, 8, 5, 2, 3, 8, 6, 8] as const;
export const FOOT = [5, 2, 7, 0, 4, 8, 3] as const;
export const CROSS = 9;
export const KINDS = 10;

const CELL = 160;
type Pen = CanvasRenderingContext2D;

/** Քանդակի շերտը՝ մուգ եզր, բաց մարմին, մեջքին լույս։ */
function strand(ctx: Pen, wide: number, draw: () => void) {
  for (const [part, color] of [[2, "#4a301b"], [1.45, "#d9c4a8"], [0.6, "#f4e6d0"]] as const) {
    ctx.lineWidth = wide * part;
    ctx.strokeStyle = color;
    ctx.beginPath();
    draw();
    ctx.stroke();
  }
}

/** Նույն բանը `count` անգամ՝ կենտրոնի շուրջը պտտելով։ */
function around(ctx: Pen, count: number, draw: (i: number) => void, start = 0) {
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate(start + i * Math.PI * 2 / count);
    draw(i);
    ctx.restore();
  }
}

/** Շեղ հյուսք՝ `n` շերտ ամեն կողմից։ */
function weave(ctx: Pen, n: number, wide: number) {
  const step = 100 / n;
  for (let row = 0; row <= n * 2; row++) for (let k = 0; k <= n * 2; k++) if ((row + k) % 2 === 0) {
    const x = -50 + k * step / 2, y = -50 + row * step / 2, half = step / 2;
    for (const turn of row % 2 ? [1, -1] : [-1, 1]) strand(ctx, wide, () => { ctx.moveTo(x - half, y - turn * half); ctx.lineTo(x + half, y + turn * half); });
  }
}

function petals(ctx: Pen, count: number, long: number, wide: number, start = 0) {
  around(ctx, count, () => {
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(wide, -long * 0.55, 0, -long);
    ctx.quadraticCurveTo(-wide, -long * 0.55, 0, -4);
    ctx.fillStyle = "#e6d3b8";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#3a2413";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -long * 0.8);
    ctx.stroke();
  }, start);
}

const ring = (ctx: Pen, x: number, y: number, r: number, wide: number, from = 0, to = Math.PI * 2) => strand(ctx, wide, () => ctx.arc(x, y, r, from, to));

/** Հյուսվածքները՝ −50…50 միավորի մեջ։ */
const MOTIFS: ((ctx: Pen) => void)[] = [
  (ctx) => { weave(ctx, 3, 8); around(ctx, 4, () => strand(ctx, 8, () => { ctx.moveTo(-14, -46); ctx.lineTo(0, -30); ctx.lineTo(14, -46); })); },
  (ctx) => { petals(ctx, 4, 46, 26, Math.PI / 4); petals(ctx, 4, 48, 26); },
  (ctx) => { weave(ctx, 2.5, 9); ring(ctx, 0, 0, 44, 7); },
  (ctx) => { around(ctx, 4, () => { strand(ctx, 9, () => { ctx.moveTo(-46, -20); ctx.quadraticCurveTo(0, -52, 46, -20); }); strand(ctx, 9, () => { ctx.moveTo(-20, -46); ctx.quadraticCurveTo(-26, -14, -46, 20); }); }); },
  (ctx) => { petals(ctx, 8, 24, 9); around(ctx, 4, () => strand(ctx, 10, () => { ctx.moveTo(-26, 26); ctx.quadraticCurveTo(-40, -30, 10, -34); ctx.lineTo(30, -46); })); },
  (ctx) => { for (const [x, y] of [[-24, -24], [24, -24], [24, 24], [-24, 24]]) ring(ctx, x, y, 21, 8); around(ctx, 2, () => strand(ctx, 8, () => { ctx.moveTo(-46, 0); ctx.lineTo(46, 0); }), 0); around(ctx, 2, () => strand(ctx, 8, () => { ctx.moveTo(0, -46); ctx.lineTo(0, 46); }), 0); },
  (ctx) => { weave(ctx, 4, 6.5); },
  (ctx) => { petals(ctx, 12, 26, 7); ring(ctx, 0, 0, 31, 7); around(ctx, 4, () => ring(ctx, 32, 32, 12, 6)); },
  (ctx) => { petals(ctx, 4, 54, 18, Math.PI / 4); petals(ctx, 4, 40, 12); ring(ctx, 0, 0, 22, 6); },
  (ctx) => around(ctx, 4, (i) => {
    const long = i === 2 ? 49 : 44;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.quadraticCurveTo(-8, -long * 0.6, -20, -long + 8);
    ctx.lineTo(-7, -long + 5);
    ctx.lineTo(0, -long);
    ctx.lineTo(7, -long + 5);
    ctx.lineTo(20, -long + 8);
    ctx.quadraticCurveTo(8, -long * 0.6, 6, -2);
    ctx.fillStyle = "#e6d3b8";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#3a2413";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -long + 8);
    ctx.stroke();
  }),
];

/** Բոլոր հյուսվածքները մեկ շարքով. ամեն մեկը շրջանակի մեջ փորված է։ */
export function drawTiles(sharp: number) {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * KINDS;
  canvas.height = CELL;
  const ctx = canvas.getContext("2d")!;
  MOTIFS.forEach((draw, i) => {
    ctx.save();
    ctx.translate((i + 0.5) * CELL, CELL / 2);
    ctx.scale(CELL / 100, CELL / 100);
    ctx.fillStyle = "#d9c6ab";
    ctx.fillRect(-50, -50, 100, 100);
    ctx.scale(0.78, 0.78);
    ctx.beginPath();
    ctx.rect(-50, -50, 100, 100);
    ctx.fillStyle = "#3a2413";
    ctx.fill();
    ctx.clip();
    draw(ctx);
    ctx.restore();
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = sharp;
  return map;
}

// Ինչ է անում այս ֆայլը. նկարում է կամարի քառակուսիների քանդակները. կանչում է door.ts-ը։
