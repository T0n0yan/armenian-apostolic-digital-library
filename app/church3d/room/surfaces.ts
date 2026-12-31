// Ներսի մակերեսների նկարները (canvas)՝ խառը տուֆ, հատակ, տախտակ, փայտ, ծածկոց, վարագույր։ Բաց գույնով են, երանգը և լույսը մոդելն է տալիս։
import { drawOak } from "../oak";
import { drawRug, RUGS } from "./rugs";

type Next = () => number;
type Draw = (ctx: CanvasRenderingContext2D, full: number, next: Next) => void;

/** Տուֆի հատիկները և մրի թեթև բծերը։ */
function grain(ctx: CanvasRenderingContext2D, full: number, next: Next, amount = 9, big = 3) {
  for (let i = 0; i < full * amount; i++) {
    ctx.fillStyle = next() > 0.55 ? "rgb(255 240 225 / 6%)" : "rgb(20 8 4 / 9%)";
    const size = 0.6 + next() * big;
    ctx.fillRect(next() * full, next() * full, size, size);
  }
}

/** Նարնջագույն և մուգ մոխրագույն տուֆի անկանոն շարք, ինչպես Նարեկացու պատերին։ */
const stone: Draw = (ctx, full, next) => {
  const rows = 15, tall = full / rows;
  ctx.fillStyle = "#4d3b34";
  ctx.fillRect(0, 0, full, full);
  for (let row = 0; row < rows; row++) {
    // Քարերի լայնքը տարբեր է, բայց շարքը փակվում է ծայրից ծայր, որ կրկնությունը կար չունենա
    const parts = Array.from({ length: 11 }, () => 0.55 + next() * 0.9), sum = parts.reduce((a, b) => a + b, 0), shift = next() * full;
    let x = shift, dark = next() > 0.5;
    for (const part of parts) {
      const wide = (part / sum) * full, light = 0.86 + next() * 0.24;
      const [r, g, b] = dark ? (next() > 0.3 ? [78, 71, 69] : [98, 82, 74]) : next() > 0.25 ? [142, 80, 61] : [122, 82, 66];
      ctx.fillStyle = `rgb(${r * light} ${g * light} ${b * light})`;
      for (const from of [x, x - full]) ctx.fillRect(from + 0.5, row * tall + 0.5, wide - 1, tall - 1);
      dark = next() > 0.3 ? !dark : dark;
      x = (x + wide) % full;
    }
  }
  grain(ctx, full, next);
};

const plain: Draw = (ctx, full, next) => { ctx.fillStyle = "#f3efe9"; ctx.fillRect(0, 0, full, full); grain(ctx, full, next, 22, 1.4); };

/** Հատակի բեժ սալերը՝ մեղմ երակներով։ */
const floor: Draw = (ctx, full, next) => {
  const n = 6, size = full / n;
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [(i % n) * size, Math.floor(i / n) * size], light = 0.9 + next() * 0.14;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, size, size); ctx.clip();
    ctx.fillStyle = `rgb(${214 * light} ${196 * light} ${170 * light})`;
    ctx.fillRect(x, y, size, size);
    for (let k = 0; k < 9; k++) {
      ctx.strokeStyle = next() > 0.5 ? "rgb(140 105 72 / 16%)" : "rgb(255 250 240 / 26%)";
      ctx.lineWidth = 1 + next() * 7;
      ctx.beginPath();
      const v = y + next() * size, s = next() * 30 - 15;
      ctx.moveTo(x - 5, v); ctx.bezierCurveTo(x + size * 0.3, v + s, x + size * 0.6, v - s, x + size + 5, v + s * 1.4);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "rgb(95 75 55 / 55%)"; ctx.lineWidth = 1.4; ctx.strokeRect(x, y, size, size);
  }
  grain(ctx, full, next, 5);
};

/** Սոճու նեղ տախտակներ՝ երկայնքով, ճյուղերի հետքերով։ */
const planks: Draw = (ctx, full, next) => {
  const n = 14, wide = full / n;
  for (let i = 0; i < n; i++) {
    const light = 0.84 + next() * 0.18, x = i * wide;
    ctx.fillStyle = `rgb(${246 * light} ${228 * light} ${204 * light})`;
    ctx.fillRect(x, 0, wide, full);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = `rgb(120 70 30 / ${5 + next() * 9}%)`; ctx.fillRect(x + next() * wide, 0, 1 + next() * 3, full); }
    for (let k = 0; k < 3; k++) { ctx.fillStyle = "rgb(80 36 12 / 55%)"; ctx.beginPath(); ctx.ellipse(x + (0.2 + next() * 0.6) * wide, (0.05 + next() * 0.9) * full, 3, 6, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = "rgb(50 22 8 / 60%)"; ctx.fillRect(x, 0, 2, full);
  }
};

/** Կապույտ-սպիտակ եկեղեցական կտոր՝ շրջանակների մեջ խաչերով։ */
const cloth: Draw = (ctx, full) => {
  ctx.fillStyle = "#cdd6ea"; ctx.fillRect(0, 0, full, full);
  const r = full * 0.17, blue = "#5a72b8";
  ctx.strokeStyle = ctx.fillStyle = blue;
  for (const [cx, cy] of [[0.25, 0.25], [0.75, 0.75]]) {
    const [x, y] = [cx * full, cy * full];
    ctx.lineWidth = full * 0.022; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    ctx.lineWidth = full * 0.007; ctx.beginPath(); ctx.arc(x, y, r * 1.22, 0, 7); ctx.stroke();
    ctx.fillRect(x - full * 0.013, y - r * 0.68, full * 0.026, r * 1.36); ctx.fillRect(x - r * 0.45, y - r * 0.28, r * 0.9, full * 0.026);
  }
  for (const [cx, cy] of [[0.75, 0.25], [0.25, 0.75]]) for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4; ctx.beginPath(); ctx.ellipse(cx * full + Math.cos(a) * r * 0.55, cy * full + Math.sin(a) * r * 0.55, r * 0.34, r * 0.13, a, 0, 7); ctx.fill();
  }
};

/** Վարագույրի ոսկե ասեղնագործությունը՝ խաչ, ներքևում՝ անիվաձև վարդյակ։ */
const curtain: Draw = (ctx, full) => {
  ctx.fillStyle = "#46122c"; ctx.fillRect(0, 0, full, full);
  ctx.strokeStyle = ctx.fillStyle = "#e0b04a";
  const c = full / 2, line = (width: number, ...p: number[][]) => { ctx.lineWidth = width * full; ctx.beginPath(); p.forEach(([x, y]) => ctx.lineTo(c + x * full, y * full)); ctx.stroke(); };
  for (const y of [0.985, 0.8]) line(0.012, [-0.5, y], [0.5, y]);
  for (const x of [-0.36, 0, 0.36]) {
    ctx.lineWidth = full * 0.012; ctx.beginPath(); ctx.ellipse(c + x * full, 0.89 * full, 0.15 * full, 0.065 * full, 0, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = (Math.PI * i) / 4; line(0.01, [x, 0.89], [x + 0.13 * Math.cos(a), 0.89 + 0.056 * Math.sin(a)]); }
  }
  // Ծաղկած խաչ՝ լայնացող թևերով, ներքևում երկու կողմ բացվող տերևներ
  line(0.075, [0, 0.16], [0, 0.72]); line(0.04, [-0.42, 0.34], [0.42, 0.34]);
  for (const [x, y] of [[-0.4, 0.34], [0.4, 0.34], [0, 0.16]]) for (const [dx, dy] of [[-0.06, 0], [0.06, 0], [0, -0.018], [0, 0.018]]) { ctx.beginPath(); ctx.ellipse(c + (x + dx) * full, (y + dy) * full, 0.05 * full, 0.017 * full, 0, 0, 7); ctx.fill(); }
  for (const s of [-1, 1]) for (const [y, r] of [[0.72, 0.26], [0.63, 0.17]]) {
    ctx.lineWidth = 0.03 * full; ctx.beginPath(); ctx.moveTo(c, y * full); ctx.quadraticCurveTo(c + s * r * full, y * full, c + s * r * full, (y - 0.075) * full); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(c + s * r * full, (y - 0.08) * full, 0.05 * full, 0.022 * full, 0, 0, 7); ctx.fill();
  }
};

const DRAW: Record<string, [Draw, number]> = { stone: [stone, 1024], plain: [plain, 512], floor: [floor, 1024], planks: [planks, 512], wood: [drawOak, 512], cloth: [cloth, 512], curtain: [curtain, 512] };

/** Նյութի անունից նրա նկարը, կամ null՝ հարթ գույն։ */
export function drawSurface(name: string): HTMLCanvasElement | null {
  const rug = RUGS[name], [draw, full] = DRAW[name] ?? [null, 512];
  if (!rug && !draw) return null;
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = full;
  const ctx = canvas.getContext("2d")!;
  if (rug) drawRug(ctx, full, rug, next); else draw!(ctx, full, next);
  return canvas;
}

// Ինչ է անում այս ֆայլը. նկարում է եկեղեցու ներսի քարը, փայտը և կտորները. կանչում է shell.ts-ը։
