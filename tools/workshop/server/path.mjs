// Տեսախցիկի անցած ճանապարհից՝ որն է վերևը և որ կողմից նկար չկա։ Վիդեոն «վեր» ուղղությունը չի հիշում, իսկ մարդը քայլում է հարթ գետնով։
/** @typedef {number[]} V */
/** @type {(a: V, b: V) => V} */
const minus = (a, b) => a.map((v, i) => v - b[i]);
/** @type {(a: V, b: V) => number} */
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
/** @type {(a: V) => V} */
const unit = (a) => { const long = Math.hypot(...a) || 1; return a.map((v) => v / long); };
/** @type {(a: V, b: V) => V} */
const across = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Կետերի ամենաերկար ուղղությունը (`skip`-ին ուղղահայաց)։ @param {V[]} points @param {V} [skip] @returns {V} */
function longest(points, skip) {
  let way = unit([0.61, 0.37, 0.7]);
  for (let k = 0; k < 60; k++) {
    let next = [0, 0, 0];
    for (const p of points) { const share = dot(p, way); next = next.map((v, i) => v + p[i] * share); }
    if (skip) { const share = dot(next, skip); next = next.map((v, i) => v - skip[i] * share); }
    way = unit(next);
  }
  return way;
}

/**
 * `up`՝ քայլած հարթությանն ուղղահայացը (null՝ ճանապարհը հարթ շրջան չէ), `gap`՝ շրջանի ամենամեծ բաց տեղը (աստիճան),
 * `box`՝ շուրջը քայլած տեղը. եկեղեցին դրա ներսում է, դաշտն ու ծառերը՝ դրսում։
 * @param {V[]} cameras @returns {{ up: V | null, gap: number, box: { center: V, axes: V[], half: V } | null }}
 */
export function readPath(cameras) {
  if (cameras.length < 8) return { up: null, gap: 360, box: null };
  const mid = [0, 1, 2].map((i) => cameras.reduce((sum, c) => sum + c[i], 0) / cameras.length), points = cameras.map((c) => minus(c, mid));
  const a = longest(points), b = longest(points, a), n = unit(across(a, b)), spread = (/** @type {V} */ way) => Math.sqrt(points.reduce((sum, p) => sum + dot(p, way) ** 2, 0) / points.length);
  const turns = points.map((p) => (Math.atan2(dot(p, b), dot(p, a)) * 180) / Math.PI).sort((x, y) => x - y), gap = Math.round(Math.max(...turns.map((turn, k) => (k ? turn - turns[k - 1] : turn + 360 - turns[turns.length - 1]))));
  if (!(spread(b) > spread(n) * 1.6 && spread(b) > spread(a) * 0.25)) return { up: null, gap, box: null };
  const up = n[1] < 0 ? n.map((v) => -v) : n;
  if (gap > 90) return { up, gap, box: null };
  // Տուփը շրջանի եզրերով է, ոչ թե ավելի նեղ, որ երկար եկեղեցու ծայրը չկտրվի
  const side = across(up, b), range = (/** @type {V} */ way) => { const all = points.map((p) => dot(p, way)); return [Math.min(...all), Math.max(...all)]; };
  const [a0, a1] = range(side), [b0, b1] = range(b), [low] = range(up), wide = Math.max(a1 - a0, b1 - b0) / 2, floor = low - wide * 0.35, top = low + wide * 1.7;
  const shift = [(a0 + a1) / 2, (floor + top) / 2, (b0 + b1) / 2], axes = [side, up, b];
  return { up, gap, box: { center: mid.map((v, i) => v + axes.reduce((sum, way, k) => sum + way[i] * shift[k], 0)), axes, half: [(a1 - a0) / 2, (top - floor) / 2, (b1 - b0) / 2] } };
}

// Ինչ է անում այս ֆայլը. հասկանում է տեսախցիկի ճանապարհը. կանչում է scan.mjs-ը։
