// Կենաց ծառի երկրաչափությունը. կորեր, նեղացող ճյուղեր, հյուսված բուն (SVG path-եր, թվերը՝ կադրի միավորներով)։

/** Խորանարդ Բեզիեի կետ։ */
export function bez(p, t) {
  const u = 1 - t;
  return [0, 1].map((c) => u * u * u * p[0][c] + 3 * u * u * t * p[1][c] + 3 * u * t * t * p[2][c] + t * t * t * p[3][c]);
}

/** Կորի կետերը (n+1 հատ)։ */
export const sample = (p, n = 40) => Array.from({ length: n + 1 }, (_, i) => bez(p, i / n));

const r = (n) => Math.round(n * 10) / 10;

/** Կետերից՝ սահուն path (Catmull-Rom → Բեզիե)։ */
export function smoothPath(points, closed = false) {
  const pts = closed ? [points.at(-1), ...points, points[0], points[1]] : [points[0], ...points, points.at(-1)];
  let d = `M${r(pts[1][0])} ${r(pts[1][1])}`;
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** Կորից երկու կողմ՝ w(t) լայնությամբ (ձախ և աջ եզրերի կետերը)։ */
export function offsets(points, width) {
  const left = [], right = [];
  points.forEach((p, i) => {
    const a = points[Math.max(i - 1, 0)], b = points[Math.min(i + 1, points.length - 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len; ny /= len;
    const w = width(i / (points.length - 1)) / 2;
    left.push([p[0] + nx * w, p[1] + ny * w]);
    right.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return { left, right };
}

/** Նեղացող ձև (ճյուղ, արմատ). փակ path՝ կլոր ծայրով։ */
export function taper(points, w0, w1) {
  const { left, right } = offsets(points, (t) => w0 + (w1 - w0) * Math.pow(t, 0.8));
  return smoothPath([...left, ...right.reverse()], true);
}

/** Կեղևի բարակ գծեր ճյուղի երկայնքով (k հատ, -1..1 դիրքերով)։ */
export function grain(points, w0, w1, at) {
  return at.map((k) => smoothPath(offsets(points, (t) => (w0 + (w1 - w0) * Math.pow(t, 0.8)) * k).left));
}

/**
 * Հյուսված բուն. 3 թել՝ x = A·sin(φ), խորություն = cos(φ)։ Ամեն թել բաժանվում է կտորների այնտեղ,
 * որտեղ փոխվում է նրա «շերտը» (որ թելն է առջևում), և կտորները նկարվում են հետևից առաջ։
 */
export function braid({ cx, top, bottom, width, turns = 4.5, samples = 240 }) {
  const strands = [0, 1, 2].map((s) => Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples, y = bottom + (top - bottom) * t, phase = t * Math.PI * 2 * turns + (s * 2 * Math.PI) / 3;
    // իսկական հյուս. խորությունը փոխվում է երկու անգամ ավելի հաճախ (վրայով-տակով)
    return { x: cx + width(t) * Math.sin(phase), y, depth: Math.sin(2 * phase), t };
  }));
  const chunks = [];
  strands.forEach((pts, s) => {
    let start = 0;
    const rank = (i) => strands.filter((o) => o[i].depth < pts[i].depth).length;
    for (let i = 1; i <= samples; i++) {
      if (i === samples || rank(i) !== rank(start)) {
        chunks.push({ strand: s, rank: rank(Math.floor((start + i) / 2)), pts: pts.slice(start, i + 1) });
        start = i;
      }
    }
  });
  return chunks.sort((a, b) => a.rank - b.rank);
}

// Ինչ է անում այս ֆայլը. կենաց ծառի կորերն ու ձևերը (առանց կախվածությունների)։ Կանչում է scripts/life-tree/parts.mjs-ը։
