import { CanvasTexture, LinearSRGBColorSpace, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import { TAU, clamp01, smooth, frac } from "./util";

// ---------- Նախշեր (կրկնվող տեքստուրաներ) ----------
/** Թեփուկաձև փետուրներ։ x՝ սյուն, y՝ շարք (աճում է դեպի գլուխ), ծայրերը՝ դեպի պոչ։ [բարձրություն, ակոսից հեռու 0…1] */
export function scaleAt(x: number, y: number): [number, number] {
  const top = Math.floor(y + 1.15);
  for (let j = top; j >= top - 3; j--) {
    const s = (y - j + 1.15) / 1.75; // 0՝ ծայր, 1՝ հիմք
    if (s < 0 || s > 1) continue;
    const off = (((j % 2) + 2) % 2) * 0.5;
    const base = Math.round(x - off);
    for (let i = base - 1; i <= base + 1; i++) {
      const dx = x - (i + off);
      const w = 0.64 * Math.pow(Math.sin((Math.PI / 2) * Math.min(1, s / 0.72)), 1.05); // սրածայր (տերևաձև)
      if (Math.abs(dx) >= w) continue;
      const e = 1 - Math.abs(dx) / w;
      const edge = smooth(0, 0.3, e);
      let h = (0.2 + 0.55 * smooth(0, 0.75, s)) * (0.15 + 0.85 * edge);
      h += 0.16 * Math.exp(-((dx / 0.04) ** 2)) * smooth(0.04, 0.3, s); // առանցքը
      h -= 0.07 * Math.exp(-(((Math.abs(dx) - 0.07) / 0.025) ** 2)) * smooth(0.04, 0.3, s); // ակոս առանցքի կողքին
      h += 0.08 * edge * Math.sin(TAU * 7 * (s * 1.6 + Math.abs(dx) * 1.3)); // փետրաթելեր
      return [h, edge];
    }
  }
  return [0, 0];
}
/** Երկար փետուր։ u՝ լայնքով -1…1, v՝ երկայնքով 0 (հիմք)…1 (ծայր)։ */
export function quillAt(u: number, v: number): [number, number] {
  const a = Math.abs(u);
  const edge = smooth(1, 0.82, a);
  let h = (0.5 + 0.22 * (1 - a)) * (0.3 + 0.7 * edge);
  h += 0.32 * Math.exp(-((u / 0.065) ** 2)) * (1 - 0.65 * v);
  h -= 0.14 * Math.exp(-(((a - 0.11) / 0.035) ** 2));
  h += 0.09 * smooth(0.12, 0.2, a) * edge * Math.sin(TAU * (v * 30 + a * 2.4));
  // երբեմն բաժանված փետրաթելեր
  const cut = frac(v * 30 + a * 2.4 + 0.5);
  if (a > 0.45 && cut < 0.06 && Math.sin(v * 53.1 + (u > 0 ? 1 : 4)) > 0.55) h -= 0.2;
  return [h, edge * (0.75 + 0.25 * (1 - a))];
}
/** Ականթի տերև. u՝ լայնքով -1…1, v՝ հիմքից (0) ծայր (1)։ Կենտրոնական ջիղ, թեք ջղեր, բլթակների միջև խորը ակոսներ։ */
export function leafAt(u: number, v: number): [number, number] {
  const a = Math.abs(u);
  const lobe = frac(v * 5 + a * 0.9); // բլթակներ եզրի երկայնքով
  const groove = a > 0.35 ? smooth(0.12, 0, Math.min(lobe, 1 - lobe)) * smooth(0.35, 0.7, a) : 0;
  let h = 0.55 + 0.25 * (1 - a) - 0.45 * groove;
  h += 0.3 * Math.exp(-((u / 0.07) ** 2)) * (1 - 0.5 * v);
  h += 0.08 * Math.sin(TAU * (v * 14 + a * 3.2)) * smooth(0.1, 0.25, a);
  const edge = smooth(1, 0.85, a);
  return [h * (0.4 + 0.6 * edge), (1 - groove * 0.9) * (0.5 + 0.5 * edge)];
}
/** Գնդի գոտին. նշաձև և կլոր զարդեր, մեջտեղում՝ մուգ քարեր, կետազարդ ֆոն։ */
export function bandAt(x: number, y: number): [number, number] {
  const n = 10, lx = frac(x * n), W = 6.35, H = 5.6; // մեկ զարդի չափերը (միավոր)
  const px = (lx - 0.5) * W, py = (y - 0.5) * H;
  const noise = frac(Math.sin(x * 9123.1 + y * 311.7) * 43758.5);
  let h = 0.18 + 0.08 * noise, keep = 0.62 + 0.2 * noise; // կետազարդ արծաթե ֆոն
  const ridge = (d: number, w: number) => Math.exp(-((d / w) ** 2));
  // եզրերի գծերը
  const rim = Math.max(ridge(y - 0.13, 0.03), ridge(y - 0.87, 0.03));
  // նշաձև զարդ (vesica)
  const vx = px / 2.1, vy = py / 1.35;
  const vesica = Math.abs(vx) + vy * vy; // <1 ներսում
  const vring = ridge(vesica - 1, 0.09), vfill = smooth(0.95, 0.75, vesica) * 0.55;
  const gem = Math.hypot(px, py);
  // կլոր զարդ զարդերի միջև
  const qx = (frac(x * n + 0.5) - 0.5) * W;
  const cr = Math.hypot(qx, py);
  const cring = ridge(cr - 0.95, 0.16), cdot = smooth(0.5, 0.25, cr);
  // փոքր ոլորքներ
  const sc = Math.min(Math.hypot(qx - 1.3, py - 1.4), Math.hypot(qx + 1.3, py - 1.4), Math.hypot(qx - 1.3, py + 1.4), Math.hypot(qx + 1.3, py + 1.4));
  const scroll = ridge(sc - 0.35, 0.1);
  const raised = Math.max(rim * 0.85, vring * 0.8, vfill, cring * 0.75, cdot * 0.8, scroll * 0.6);
  if (raised > 0.2) keep = 0.6 + 0.4 * raised;
  h = Math.max(h, raised);
  if (gem < 0.55) { h = 0.62 + 0.25 * Math.sqrt(1 - (gem / 0.55) ** 2); keep = 0.12; } // մուգ քար
  return [h, keep];
}
/** Ֆիլիգրան. վերևում՝ իրար անցնող օվալներ, ներքևում՝ կամարներ, եզրերին՝ ամբողջական շերտ։ [բարձրություն, ալֆա] */
export function filigreeAt(x: number, y: number): [number, number] {
  const n = 22, W = 3.6, H = 6.6;
  const lx = frac(x * n), px = (lx - 0.5) * W, py = y * H;
  const ridge = (d: number, w: number) => Math.exp(-((d / w) ** 2));
  let a = 0;
  if (py < 0.55 || py > H - 0.55) a = 1;
  // օվալներ (իրար անցնում են)
  for (const sx of [-W, 0, W]) {
    const dx = (px - sx) / 1.3, dy = (py - 4.3) / 1.45;
    a = Math.max(a, ridge(Math.hypot(dx, dy) - 1, 0.17));
  }
  // կամարներ և կետեր
  const qx = (frac(x * n + 0.5) - 0.5) * W;
  a = Math.max(a, ridge(Math.hypot(qx / 1.0, (py - 1.05) / 1.2) - 1, 0.18) * (py > 1.05 ? 1 : 0));
  a = Math.max(a, smooth(0.38, 0.22, Math.hypot(qx, py - 1.6)));
  a = Math.max(a, smooth(0.3, 0.16, Math.hypot(px, py - 4.2)));
  a = Math.max(a, ridge(py - 2.75, 0.09));
  return [a, a];
}

/**
 * Ֆունկցիայից՝ երեք տեքստուրա. գույն (հնեցված արծաթ՝ փորվածքներում մուգ պատինա), ռելիեֆ (bump),
 * և «խոռոչ» (R՝ ambient occlusion, G՝ կոպտություն. փորվածքները կոպիտ ու մուգ, ուռուցիկը՝ փայլուն)։
 * fn-ը վերադարձնում է [բարձրություն, լուսավորություն 0…1]։
 */
export function paint(w: number, h: number, fn: (u: number, v: number) => [number, number], alpha = false) {
  const canvases = [0, 1, 2].map(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; });
  const ctxs = canvases.map((c) => c.getContext("2d")!);
  const imgs = ctxs.map((c) => c.createImageData(w, h));
  const [ci, bi, ri] = imgs;
  const DARK = [50, 50, 52], LIGHT = [218, 218, 220]; // պատինա → հնեցված արծաթ (#e6e6e8-ից մի քիչ մուգ)
  for (let py = 0; py < h; py++) {
    const v = 1 - (py + 0.5) / h;
    for (let px = 0; px < w; px++) {
      const [ht, lit] = fn((px + 0.5) / w, v);
      const o = (py * w + px) * 4;
      const g = Math.round(clamp01(ht) * 255);
      bi.data[o] = bi.data[o + 1] = bi.data[o + 2] = g; bi.data[o + 3] = 255;
      const l = alpha ? 0.45 + 0.55 * clamp01(ht) : Math.pow(clamp01(lit), 1.3) * (0.45 + 0.55 * clamp01(ht));
      for (let k = 0; k < 3; k++) ci.data[o + k] = Math.round(DARK[k] + (LIGHT[k] - DARK[k]) * l);
      ci.data[o + 3] = alpha ? (lit > 0.45 ? 255 : 0) : 255;
      ri.data[o] = Math.round(255 * (0.3 + 0.7 * l)); ri.data[o + 1] = Math.round(255 * (0.2 + 0.42 * (1 - l))); ri.data[o + 2] = 0; ri.data[o + 3] = 255;
    }
  }
  ctxs.forEach((c, i) => c.putImageData(imgs[i], 0, 0));
  const [map, bumpMap, aoRough] = canvases.map((c) => new CanvasTexture(c));
  map.colorSpace = SRGBColorSpace; bumpMap.colorSpace = LinearSRGBColorSpace; aoRough.colorSpace = LinearSRGBColorSpace;
  for (const t of [map, bumpMap, aoRough]) { t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; }
  return { map, bumpMap, aoRough };
}
/** Նյութ՝ նախշից (հնեցված արծաթ)։ */
export function patinated(t: ReturnType<typeof paint>, bumpScale: number, extra: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) {
  return new MeshStandardMaterial({
    map: t.map, bumpMap: t.bumpMap, bumpScale, aoMap: t.aoRough, aoMapIntensity: 1, roughnessMap: t.aoRough, roughness: 1,
    metalness: 0.97, envMapIntensity: 0.8, ...extra,
  });
}
/** Մանր անհարթություն (մուրճի հետքեր, մաշվածություն)՝ հարթ մասերի համար։ */
export function hammered(size = 256) {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const dots: number[][] = Array.from({ length: 140 }, () => [rnd(), rnd(), 0.02 + rnd() * 0.05, rnd()]);
  return paint(size, size, (u, v) => {
    let h = 0.5;
    for (const [x, y, r, k] of dots) {
      let dx = Math.abs(u - x), dy = Math.abs(v - y);
      if ((dx = Math.min(dx, 1 - dx)) >= r || (dy = Math.min(dy, 1 - dy)) >= r) continue;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < r) h -= 0.05 * (1 - d / r) * (0.4 + k);
    }
    return [h, 0.86 + 0.14 * h];
  });
}

// Ինչ է անում այս ֆայլը. կրկնվող նախշերը (փետուր, տերև, զարդագոտի, ֆիլիգրան) և արծաթի նյութերը. օգտագործում է aghavni.ts-ը։
