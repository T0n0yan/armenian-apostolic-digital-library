// Գորգերի նկարները՝ եզրագոտիներ, մեջտեղում վարդյակ, դաշտում ծաղիկներ։

export type Rug = { field: string; edge: string; ink: readonly string[]; /** Երկար ուղեգորգ՝ կրկնվող վարդյակով, եզրագոտին միայն կողքերից։ */ runner?: boolean };

export const RUGS: Record<string, Rug> = {
  "rug-runner": { field: "#a3122a", edge: "#6d1a22", ink: ["#c9b08c", "#4a5048", "#b8745a", "#2a1a26"], runner: true },
  "rug-red": { field: "#a51a2a", edge: "#5b1420", ink: ["#ead7b4", "#2c4a5a", "#d8a24e", "#30202c"] },
  "rug-navy": { field: "#241f38", edge: "#7a1230", ink: ["#d9b5a4", "#a81f4a", "#4e6a86", "#d9c08a"] },
  "rug-light": { field: "#b02034", edge: "#ddd2be", ink: ["#f0e6d2", "#5a5f74", "#b9985e", "#7a1a2a"] },
};

/** Ութթերթ վարդյակ՝ օղակներով։ */
function medallion(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, ink: readonly string[]) {
  for (const [k, color] of [[1, ink[3]], [0.86, ink[0]], [0.74, ink[1]], [0.5, ink[0]], [0.36, ink[2]]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) { const a = (Math.PI * i) / 32, r = k * (0.84 + 0.16 * Math.cos(8 * a)); ctx.lineTo(x + rx * r * Math.cos(a), y + ry * r * Math.sin(a)); }
    ctx.fill();
  }
}

export function drawRug(ctx: CanvasRenderingContext2D, full: number, { field, edge, ink, runner }: Rug, next: () => number) {
  const flower = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, 0, 7); ctx.fill(); }
    ctx.fillStyle = ink[0]; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.fill();
  };
  ctx.fillStyle = edge; ctx.fillRect(0, 0, full, full);
  const inset = (k: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(full * k, runner ? 0 : full * k, full * (1 - 2 * k), runner ? full : full * (1 - 2 * k)); };
  inset(0.025, ink[0]); inset(0.034, edge); inset(0.15, ink[0]); inset(0.158, ink[3]); inset(0.18, field);
  // Եզրագոտու ծաղիկները
  for (let i = 0; i < 18; i++) {
    const t = ((i + 0.5) / 18) * full, r = full * 0.014, color = ink[1 + (i % 2)];
    flower(full * 0.093, t, r, color); flower(full * 0.907, t, r, color);
    if (!runner && i > 0 && i < 17) { flower(t, full * 0.093, r, color); flower(t, full * 0.907, r, color); }
  }
  // Դաշտի ծաղիկները՝ համաչափ չորս կողմում
  for (let i = 0; i < 110; i++) {
    const x = 0.2 + next() * 0.3, y = runner ? next() * 0.5 : 0.2 + next() * 0.3, r = full * (0.003 + next() * 0.006), color = ink[Math.floor(next() * 4)];
    for (const a of [x, 1 - x]) for (const b of [y, 1 - y]) flower(a * full, b * full, r, color);
  }
  const c = full / 2;
  if (runner) { medallion(ctx, c, c, full * 0.24, full * 0.3, ink); return; }
  medallion(ctx, c, c, full * 0.2, full * 0.2, ink);
  for (const x of [0, 1]) for (const y of [0, 1]) { ctx.save(); ctx.beginPath(); ctx.rect(full * 0.18, full * 0.18, full * 0.64, full * 0.64); ctx.clip(); medallion(ctx, full * (0.18 + 0.64 * x), full * (0.18 + 0.64 * y), full * 0.15, full * 0.15, ink); ctx.restore(); }
}

// Ինչ է անում այս ֆայլը. նկարում է եկեղեցու ներսի գորգերը. կանչում է surfaces.ts-ը։
