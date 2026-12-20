// Մագաղաթի թղթի նկարը (canvas-ով). հնացած կաշի, մանրաթելեր, բծեր, պատռված և մգացած եզրեր, զարդագոտիներ։
// Տեքստը այստեղ չի նկարվում. այն HTML է թղթի վրա (սուր տառեր, սեղմվող հղումներ)։

/** Թղթի երկարությունը (մետր). բարձրությունը տրվում է ամեն մագաղաթի համար (հեռախոսում՝ ավելի լայն)։ */
export const PAPER_LENGTH = 2.0;
/** Զարդագոտիների տեղը թղթի բարձրության մեջ (0..1, եզրից)։ Տեքստը պետք է լինի դրանց միջև։ */
export const BAND_AT = 0.07;

const RED = "#8a2414";
const GOLD = "#a2762a";

// Կրկնվող պատահական թվեր, որ ամեն անգամ նույն թուղթը ստացվի։
function random(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width; element.height = height;
  const context = element.getContext("2d");
  if (!context) throw new Error("canvas 2d");
  return { element, context };
}

/** Պատռված եզրի խորությունը (px)՝ x-ի ֆունկցիա. մանր անհարթություն + մեծ «կծած» տեղեր։ */
function edgeProfile(w: number, h: number, seed: number) {
  const rnd = random(seed);
  const step = 6, count = Math.ceil(w / step) + 1;
  const depth = new Float32Array(count);
  let walk = 0;
  for (let i = 0; i < count; i++) { walk += (rnd() - 0.5) * 0.9; walk *= 0.92; depth[i] = h * 0.006 + Math.abs(walk) * h * 0.004 + rnd() * h * 0.004; }
  // Պատռվածքներ (տեղ-տեղ խորը կտրվածքներ)
  for (let k = 0; k < Math.round(w / 260); k++) {
    const at = Math.floor(rnd() * count), width = 4 + Math.floor(rnd() * 14), deep = h * (0.012 + rnd() * rnd() * 0.045);
    for (let i = -width; i <= width; i++) {
      const j = at + i; if (j < 0 || j >= count) continue;
      const f = 1 - Math.abs(i) / (width + 1);
      depth[j] = Math.max(depth[j], deep * Math.pow(f, 0.7) * (0.75 + rnd() * 0.25));
    }
  }
  return (x: number) => depth[Math.min(count - 1, Math.max(0, Math.round(x / step)))];
}

/** Թղթի ուրվագիծը (վերև և ներքև՝ պատռված)։ */
function outline(ctx: CanvasRenderingContext2D, w: number, h: number, top: (x: number) => number, bottom: (x: number) => number) {
  ctx.beginPath();
  ctx.moveTo(0, top(0));
  for (let x = 6; x <= w; x += 6) ctx.lineTo(x, top(x));
  for (let x = w; x >= 0; x -= 6) ctx.lineTo(x, h - bottom(x));
  ctx.closePath();
}

type Hole = { x: number; y: number; r: number };

function paintBase(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, fibers: number) {
  const rnd = random(seed);
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#c49d62"); base.addColorStop(0.5, "#d8b984"); base.addColorStop(1, "#c29a60");
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * w, y = rnd() * h, r = (0.08 + rnd() * 0.3) * h * 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.55;
    g.addColorStop(0, dark ? `rgba(140,95,48,${0.06 + rnd() * 0.1})` : `rgba(246,228,186,${0.06 + rnd() * 0.1})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.lineCap = "round";
  for (let i = 0; i < w * fibers; i++) {
    const x = rnd() * w, y = rnd() * h, len = 4 + rnd() * 22, a = (rnd() - 0.5) * 0.7;
    ctx.strokeStyle = rnd() < 0.5 ? `rgba(115,75,36,${0.05 + rnd() * 0.07})` : `rgba(255,243,210,${0.05 + rnd() * 0.08})`;
    ctx.lineWidth = 0.5 + rnd() * 0.9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  for (let i = 0; i < w / 12; i++) {
    const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * rnd() * rnd() * 12;
    ctx.fillStyle = `rgba(${105 + rnd() * 40},${60 + rnd() * 25},28,${0.08 + rnd() * 0.18})`;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.6 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < w / 500; i++) {
    const x = rnd() * w, y = rnd() * h, r = 40 + rnd() * 120;
    ctx.strokeStyle = `rgba(125,80,36,${0.08 + rnd() * 0.08})`; ctx.lineWidth = 1.5 + rnd() * 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.55 + rnd() * 0.4), rnd() * 3, 0, Math.PI * 2); ctx.stroke();
  }
  const image = ctx.getImageData(0, 0, w, h), data = image.data;
  for (let i = 0; i < data.length; i += 4) { const n = (rnd() - 0.5) * 18; data[i] += n; data[i + 1] += n * 0.92; data[i + 2] += n * 0.8; }
  ctx.putImageData(image, 0, 0);
}

/** Եզրերի մգացում՝ պատռված ուրվագծի երկայնքով (ասես ժամանակից այրված), նաև անցքերի շուրջը։ */
function burnEdges(ctx: CanvasRenderingContext2D, w: number, h: number, top: (x: number) => number, bottom: (x: number) => number, holes: Hole[]) {
  ctx.save();
  for (const [blur, width, color] of [[h * 0.05, h * 0.03, "rgba(92,52,18,0.55)"], [h * 0.012, h * 0.01, "rgba(58,30,10,0.75)"]] as const) {
    ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.strokeStyle = color; ctx.lineWidth = width;
    outline(ctx, w, h, top, bottom); ctx.stroke();
    for (const hole of holes) { ctx.beginPath(); ctx.arc(hole.x, hole.y, hole.r + width / 3, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.restore();
}

/** Զարդագոտի. կարմիր կրկնակի գիծ, ոսկե շեղանկյուններ և կարմիր կետեր։ */
function band(ctx: CanvasRenderingContext2D, w: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = RED; ctx.lineWidth = s * 0.09;
  for (const dy of [-s * 0.55, s * 0.55]) { ctx.beginPath(); ctx.moveTo(0, y + dy); ctx.lineTo(w, y + dy); ctx.stroke(); }
  const step = s * 1.1;
  for (let x = step / 2; x < w; x += step) {
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.4); ctx.lineTo(x + s * 0.4, y); ctx.lineTo(x, y + s * 0.4); ctx.lineTo(x - s * 0.4, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x, y, s * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = RED; ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.arc(x + step / 2, y, s * 0.2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export type ParchmentCanvases = { front: HTMLCanvasElement; back: HTMLCanvasElement; alpha: HTMLCanvasElement };

/** Նկարում է թղթի առջևը, հետևը և ձևը (alpha՝ պատռված եզրեր և անցքեր)։ `lite`՝ թույլ սարքի համար փոքր։ */
export function paintParchment(maxSize: number, lite: boolean, height: number): ParchmentCanvases {
  const w = Math.min(lite ? 2048 : 4096, maxSize);
  const h = Math.round((w * height) / PAPER_LENGTH);
  const top = edgeProfile(w, h, 5), bottom = edgeProfile(w, h, 23);
  const rnd = random(41);
  const holes: Hole[] = Array.from({ length: Math.round(w / 900) }, () => ({ x: rnd() * w, y: rnd() < 0.5 ? h * (0.025 + rnd() * 0.02) : h * (0.955 - rnd() * 0.02), r: h * (0.003 + rnd() * 0.006) }));

  const alpha = canvas(w / 2, Math.round(h / 2));
  alpha.context.scale(0.5, 0.5);
  alpha.context.fillStyle = "#000"; alpha.context.fillRect(0, 0, w, h);
  alpha.context.fillStyle = "#fff"; outline(alpha.context, w, h, top, bottom); alpha.context.fill();
  alpha.context.fillStyle = "#000";
  for (const hole of holes) { alpha.context.beginPath(); alpha.context.ellipse(hole.x, hole.y, hole.r * 1.3, hole.r, rnd() * 3, 0, Math.PI * 2); alpha.context.fill(); }

  const front = canvas(w, h);
  paintBase(front.context, w, h, 7, lite ? 0.6 : 1.4);
  band(front.context, w, h * BAND_AT, h * 0.022);
  band(front.context, w, h * (1 - BAND_AT), h * 0.022);
  burnEdges(front.context, w, h, top, bottom, holes);

  const back = canvas(w / 2, Math.round(h / 2));
  paintBase(back.context, w / 2, back.element.height, 19, 0.6);
  back.context.save(); back.context.scale(0.5, 0.5); burnEdges(back.context, w, h, top, bottom, holes); back.context.restore();
  return { front: front.element, back: back.element, alpha: alpha.element };
}

// Ինչ է անում այս ֆայլը. նկարում է մագաղաթի թղթի տեքստուրաները (առջև, հետև, պատռված եզրեր)։ Կանչում է scroll.ts-ը (նկարների գեներատոր)։
