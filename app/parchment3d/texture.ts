// Մագաղաթի թղթի նկարը (canvas-ով). հնացած կաշի, մանրաթելեր, բծեր, եզրերի մգացում,
// գլխազարդ, կարմիր գլխատառ և տեքստ։ Ամբողջը նկարվում է բրաուզերում, ոչ մի նկար չի ներբեռնվում։

/** Թղթի երկարությունը և բարձրությունը (մետր). նույնը, ինչ scroll.ts-ում։ */
export const PAPER_LENGTH = 1.6;
export const PAPER_HEIGHT = 0.29;

export type ParchmentText = { title: string; initial: string; body: string; source?: string };

// ⚑ Ճշտել. Հովհ. 1.1–5, գրաբար (հոգևորականի ստուգման համար)
export const DEFAULT_TEXT: ParchmentText = {
  title: "Աւետարան ըստ Յովհաննու",
  initial: "Ի",
  body: "սկզբանէ էր Բանն, եւ Բանն էր առ Աստուած, եւ Աստուած էր Բանն։ Սա էր իսկզբանէ առ Աստուած։ Ամենայն ինչ նովաւ եղեւ, եւ առանց նորա եղեւ եւ ոչ ինչ, որ ինչ եղեւն։ Նովաւ կեանք էր, եւ կեանքն էր լոյս մարդկան։ Եւ լոյսն ի խաւարի լուսաւորէ, եւ խաւարն զնա ոչ եհաս։",
  source: "Յովհ. Ա 1–5",
};

const INK = "#2b1a0e";
const RED = "#8f2414";
const GOLD = "#a87a2a";

// Կրկնվող պատահական թվեր (seed), որ ամեն անգամ նույն թուղթը ստացվի։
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

/** Կաշվի հիմքը՝ գույն, մանրաթելեր, բծեր, եզրերի մգացում։ */
function paintBase(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rnd = random(seed);
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#c9a56c"); base.addColorStop(0.5, "#dcc08c"); base.addColorStop(1, "#c6a068");
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  // Մեծ, մեղմ գունային ալիքներ (կաշին միատեսակ չէ)
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w, y = rnd() * h, r = (0.05 + rnd() * 0.25) * h * 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.55;
    g.addColorStop(0, dark ? `rgba(150,105,55,${0.05 + rnd() * 0.08})` : `rgba(250,236,200,${0.06 + rnd() * 0.08})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Մանրաթելեր
  ctx.lineCap = "round";
  for (let i = 0; i < w * 1.4; i++) {
    const x = rnd() * w, y = rnd() * h, len = 4 + rnd() * 22, a = (rnd() - 0.5) * 0.7;
    ctx.strokeStyle = rnd() < 0.5 ? `rgba(120,80,40,${0.04 + rnd() * 0.07})` : `rgba(255,245,215,${0.05 + rnd() * 0.08})`;
    ctx.lineWidth = 0.5 + rnd() * 0.9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  // Ժամանակի բծեր (foxing) և ջրի հետքեր
  for (let i = 0; i < 260; i++) {
    const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * rnd() * rnd() * 12;
    ctx.fillStyle = `rgba(${110 + rnd() * 40},${65 + rnd() * 25},${30},${0.06 + rnd() * 0.16})`;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.6 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const x = rnd() * w, y = rnd() * h, r = 40 + rnd() * 110;
    ctx.strokeStyle = `rgba(130,85,40,${0.08 + rnd() * 0.08})`; ctx.lineWidth = 1.5 + rnd() * 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.6 + rnd() * 0.4), rnd() * 3, 0, Math.PI * 2); ctx.stroke();
  }
  // Վերևի և ներքևի եզրերը մգացած (ձեռքերից և ժամանակից)
  for (const [y0, y1] of [[0, h * 0.11], [h, h * 0.89]]) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, "rgba(95,55,20,0.55)"); g.addColorStop(0.35, "rgba(120,75,30,0.18)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
  }
  // Մանր հատիկավորություն (pixel noise)
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rnd() - 0.5) * 18;
    data[i] += n; data[i + 1] += n * 0.92; data[i + 2] += n * 0.8;
  }
  ctx.putImageData(image, 0, 0);
}

/** Գլխազարդի գոտի. կարմիր-ոսկե շղթա շեղանկյուններով, կրկնակի գծերով։ */
function band(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = RED; ctx.lineWidth = s * 0.09;
  for (const dy of [-s * 0.55, s * 0.55]) { ctx.beginPath(); ctx.moveTo(x0, y + dy); ctx.lineTo(x1, y + dy); ctx.stroke(); }
  const step = s * 1.1;
  for (let x = x0 + step / 2; x < x1 - step / 4; x += step) {
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.4); ctx.lineTo(x + s * 0.4, y); ctx.lineTo(x, y + s * 0.4); ctx.lineTo(x - s * 0.4, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.arc(x, y, s * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = RED; ctx.lineWidth = s * 0.06;
    ctx.beginPath(); ctx.arc(x + step / 2, y, s * 0.2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/** Փոքր հայկական խաչ՝ եռաթև ծայրերով (լուսանցազարդ)։ */
function cross(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = RED; ctx.strokeStyle = GOLD; ctx.lineWidth = s * 0.05;
  for (let k = 0; k < 4; k++) {
    ctx.save(); ctx.rotate((k * Math.PI) / 2);
    ctx.fillRect(-s * 0.09, -s * 0.85, s * 0.18, s * 0.85);
    for (const dx of [-0.17, 0.17]) { ctx.beginPath(); ctx.arc(dx * s, -s * 0.9, s * 0.13, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, -s * 1.02, s * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2); ctx.fillStyle = GOLD; ctx.fill();
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, firstIndent: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    const limit = lines.length < 4 ? width - firstIndent : width;
    if (ctx.measureText(next).width > limit && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Տեքստը՝ թղթի մեջտեղում (այն մասում, որը երևում է բացված ժամանակ)։ */
function paintText(ctx: CanvasRenderingContext2D, w: number, h: number, text: ParchmentText, visibleWidth: number) {
  const px = h / PAPER_HEIGHT; // պիքսել մետրում
  const left = w / 2 - visibleWidth / 2 + 0.03 * px;
  const right = w / 2 + visibleWidth / 2 - 0.03 * px;
  const s = h * 0.024;
  band(ctx, left, right, h * 0.13, s);
  band(ctx, left, right, h * 0.87, s);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = RED;
  ctx.font = `600 ${Math.round(h * 0.06)}px "Noto Serif Armenian", Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText(text.title, w / 2, h * 0.255);
  cross(ctx, left + s * 1.2, h * 0.235, s * 1.5);
  cross(ctx, right - s * 1.2, h * 0.235, s * 1.5);
  // Մեծ գլխատառ՝ ոսկե շրջանակով
  const capSize = h * 0.2;
  const capX = left + s * 0.4, capTop = h * 0.31;
  ctx.fillStyle = "rgba(168,122,42,0.22)";
  ctx.fillRect(capX, capTop, capSize * 0.78, capSize * 1.05);
  ctx.strokeStyle = GOLD; ctx.lineWidth = s * 0.12; ctx.strokeRect(capX, capTop, capSize * 0.78, capSize * 1.05);
  ctx.textAlign = "center"; ctx.fillStyle = RED;
  ctx.font = `700 ${Math.round(capSize)}px "Noto Serif Armenian", Georgia, serif`;
  ctx.fillText(text.initial, capX + capSize * 0.39, capTop + capSize * 0.88);
  // Մարմինը՝ երկու սյունակով
  const size = Math.round(h * 0.052), lh = size * 1.38;
  ctx.font = `500 ${size}px "Noto Serif Armenian", Georgia, serif`;
  ctx.textAlign = "left"; ctx.fillStyle = INK;
  const gap = s * 2.2;
  const colW = (right - left - gap) / 2;
  const indent = capSize * 0.78 + s * 0.9;
  const lines = wrap(ctx, text.body, colW, indent);
  const perCol = Math.min(Math.floor((h * 0.8 - h * 0.31) / lh), Math.ceil(lines.length / 2));
  lines.forEach((line, i) => {
    const col = Math.floor(i / perCol);
    if (col > 1) return;
    const row = i % perCol;
    const x = left + col * (colW + gap) + (col === 0 && i < 4 ? indent : 0);
    ctx.fillText(line, x, h * 0.31 + size + row * lh);
  });
  // Սյունակների միջև՝ բարակ կարմիր գիծ
  ctx.strokeStyle = "rgba(143,36,20,0.45)"; ctx.lineWidth = s * 0.06;
  ctx.beginPath(); ctx.moveTo(left + colW + gap / 2, h * 0.3); ctx.lineTo(left + colW + gap / 2, h * 0.8); ctx.stroke();
  if (text.source) {
    ctx.font = `italic 500 ${Math.round(size * 0.8)}px "Noto Serif Armenian", Georgia, serif`;
    ctx.fillStyle = RED; ctx.textAlign = "right";
    ctx.fillText(text.source, right, h * 0.825);
  }
}

export type ParchmentCanvases = { front: HTMLCanvasElement; back: HTMLCanvasElement; bump: HTMLCanvasElement };

/**
 * Նկարում է թղթի առջևը (տեքստով), հետևը (դատարկ) և ռելիեֆը (bump)։
 * `maxSize`՝ սարքի ամենամեծ տեքստուրայի չափը, որ հին հեռախոսներում էլ աշխատի։
 */
export async function paintParchment(text: ParchmentText, visibleLength: number, maxSize: number): Promise<ParchmentCanvases> {
  try { await document.fonts.load(`600 40px "Noto Serif Armenian"`, text.title + text.body); } catch { /* կմնա Georgia */ }
  const w = Math.min(4096, maxSize);
  const h = Math.round((w * PAPER_HEIGHT) / PAPER_LENGTH);
  const front = canvas(w, h);
  paintBase(front.context, w, h, 7);
  paintText(front.context, w, h, text, (visibleLength / PAPER_LENGTH) * w);
  const back = canvas(w / 2, Math.round(h / 2));
  paintBase(back.context, back.element.width, back.element.height, 19);
  // Ռելիեֆ. մոխրագույն աղմուկ + մանրաթելեր
  const bw = w / 2, bh = Math.round(h / 2);
  const bump = canvas(bw, bh);
  const rnd = random(3);
  bump.context.fillStyle = "#808080"; bump.context.fillRect(0, 0, bw, bh);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * bw, y = rnd() * bh, r = 6 + rnd() * 40;
    const g = bump.context.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)"); g.addColorStop(1, "rgba(128,128,128,0)");
    bump.context.fillStyle = g; bump.context.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const image = bump.context.getImageData(0, 0, bw, bh);
  for (let i = 0; i < image.data.length; i += 4) { const n = (rnd() - 0.5) * 40; image.data[i] += n; image.data[i + 1] += n; image.data[i + 2] += n; }
  bump.context.putImageData(image, 0, 0);
  return { front: front.element, back: back.element, bump: bump.element };
}
