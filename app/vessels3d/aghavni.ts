// Մյուռոնաթափ աղունիկ՝ ամբողջը կոդով (առանց լուսանկարի)։ Տիրոջ 5 նկարը՝ design/vessels/sources/aghavni-*.jpg (2026-12-12)։
// Աղունիկը կանգնած է գնդի վրա, գունդը՝ ոտքի վրա (տերևներ), ոտքը՝ ֆիլիգրանով հիմքի և ութանկյուն տակդիրի վրա։
// Մարմինը՝ մի քանի էլիպսոիդի սահուն միացում (SDF), փետուրները՝ ռելիեֆ (երկրաչափություն + bump)։
// Թևերն ու պոչը՝ առանձին փետուրներից։ Մեջքին՝ ծխնիով կափարիչ, ներսում՝ մյուռոն. բացվում/փակվում է։
// Չափերը՝ միավորներով. տակդիրի տակը՝ 0, գլխի գագաթը՝ ≈98։
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry,
  Group, InstancedMesh, LinearSRGBColorSpace, Matrix4, Mesh, MeshStandardMaterial, Quaternion, RepeatWrapping, SRGBColorSpace,
  Shape, SphereGeometry, TorusGeometry, Vector2, Vector3, type Material,
} from "three";

type Ctx = {
  root: Group;
  height: number;
  track: (item: { dispose: () => void }) => void;
  tick: ((t: number, dt: number) => void)[];
  shadow: (radius: number) => Mesh;
};

/** Ծանր քայլերի արանքում էջին շունչ տալ, որ «Բեռնվում է»-ն պտտվի և կոճակները պատասխանեն։ */
const pause = () => new Promise<void>((done) => setTimeout(done, 0));
const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const frac = (x: number) => x - Math.floor(x);

// ---------- Մարմնի ձևը (SDF) ----------
type Ell = { c: [number, number, number]; r: [number, number, number]; tilt: number };
const BODY: Ell[] = [
  { c: [3, 68.5, 0], r: [16.5, 11.5, 9.4], tilt: 0.2 }, // իրանը
  { c: [12.5, 72, 0], r: [9, 10.2, 8], tilt: 0 }, // կուրծքը
  { c: [15.5, 81.5, 0], r: [5.2, 8, 5] , tilt: -0.15 }, // պարանոցը
  { c: [15.5, 91, 0], r: [6.3, 6.5, 5.5], tilt: 0.1 }, // գլուխը
  { c: [-10.5, 73, 0], r: [10, 5.2, 5.8], tilt: 0.42 }, // հետույքը (նեղանում է դեպի պոչը)
  { c: [3.5, 58.5, 3.6], r: [3.4, 3.6, 2.6], tilt: -0.3 }, // ազդրեր (փետրավոր)
  { c: [3.5, 58.5, -3.6], r: [3.4, 3.6, 2.6], tilt: -0.3 },
];
const SPHERE = { y: 41.5, r: 9.5 };

/** Էլիպսոիդների հաստատունները՝ մեկ անգամ (sdf-ը կանչվում է հարյուր հազարավոր անգամ, այս տեղն է որոշում բացվելու արագությունը)։ */
const FIXED = BODY.map(({ c, r: [a, b, d], tilt }) => ({ x: c[0], y: c[1], z: c[2], cos: Math.cos(tilt), sin: Math.sin(tilt), a, b, d, aa: a * a, bb: b * b, dd: d * d, min: Math.min(a, b, d) }));
function ellDist(x: number, y: number, z: number, e: (typeof FIXED)[number]) {
  const dx = x - e.x, dy = y - e.y, dz = z - e.z;
  const lx = dx * e.cos + dy * e.sin, ly = -dx * e.sin + dy * e.cos;
  const p = lx / e.a, q = ly / e.b, r = dz / e.d, u = lx / e.aa, v = ly / e.bb, w = dz / e.dd;
  const k0 = Math.sqrt(p * p + q * q + r * r), k1 = Math.sqrt(u * u + v * v + w * w);
  return k1 === 0 ? -e.min : (k0 * (k0 - 1)) / k1;
}
function sdf(x: number, y: number, z: number) {
  let d = ellDist(x, y, z, FIXED[0]);
  for (let i = 1; i < FIXED.length; i++) {
    const b = ellDist(x, y, z, FIXED[i]), k = 3.2, h = Math.max(k - Math.abs(d - b), 0) / k;
    d = Math.min(d, b) - h * h * k * 0.25;
  }
  return d;
}
/** Կենտրոնից d ուղղությամբ՝ մակերեսի հեռավորությունը։ */
function rayToSurface(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) {
  let r = 0, prev = 0, f = sdf(ox, oy, oz);
  if (f >= 0) return 0;
  while (f < 0 && r < 80) { prev = r; r += Math.max(0.12, -f * 0.85); f = sdf(ox + dx * r, oy + dy * r, oz + dz * r); }
  let lo = prev, hi = r;
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (sdf(ox + dx * m, oy + dy * m, oz + dz * m) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const bodyZ = (x: number, y: number) => rayToSurface(x, y, 0, 0, 0, 1);
/** Մակերեսի բարձրությունը (x, z) կետում՝ վերևից։ */
function surfaceY(x: number, z: number) {
  let y = 110;
  // որքան հեռու է մակերեսը, այնքան մեծ քայլ (0.25-ի պատիկ, որ արդյունքը նույնը լինի)
  for (let d = sdf(x, y, z); y > 40 && d > 0; d = sdf(x, y, z)) y = Math.max(40, y - 0.25 * Math.max(1, Math.floor(d * 1.2)));
  let lo = y, hi = y + 0.25;
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (sdf(x, m, z) < 0) lo = m; else hi = m; }
  return lo;
}

// ---------- Նախշեր (կրկնվող տեքստուրաներ) ----------
/** Թեփուկաձև փետուրներ։ x՝ սյուն, y՝ շարք (աճում է դեպի գլուխ), ծայրերը՝ դեպի պոչ։ [բարձրություն, ակոսից հեռու 0…1] */
function scaleAt(x: number, y: number): [number, number] {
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
function quillAt(u: number, v: number): [number, number] {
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
function leafAt(u: number, v: number): [number, number] {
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
function bandAt(x: number, y: number): [number, number] {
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
function filigreeAt(x: number, y: number): [number, number] {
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
function paint(w: number, h: number, fn: (u: number, v: number) => [number, number], alpha = false) {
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
function patinated(t: ReturnType<typeof paint>, bumpScale: number, extra: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) {
  return new MeshStandardMaterial({
    map: t.map, bumpMap: t.bumpMap, bumpScale, aoMap: t.aoRough, aoMapIntensity: 1, roughnessMap: t.aoRough, roughness: 1,
    metalness: 0.97, envMapIntensity: 0.8, ...extra,
  });
}
/** Մանր անհարթություն (մուրճի հետքեր, մաշվածություն)՝ հարթ մասերի համար։ */
function hammered(size = 256) {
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

// ---------- Երկրաչափություն ----------
function finish(pos: number[], uv: number[], index: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** Կարի (u=0 և u=1) նորմալները՝ միջինացված, որ գիծ չերևա։ */
function weldSeam(g: BufferGeometry, cols: number, rows: number) {
  const n = g.attributes.normal as BufferAttribute;
  for (let j = 0; j < rows; j++) {
    const a = j * (cols + 1), b = a + cols;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
}
/** Եթե vertex-ի նորմալը ակնկալվածի հակառակն է, եռանկյունների կողմը շրջվում է։ */
function orient(g: BufferGeometry, vertex: number, expected: Vector3) {
  const n = g.attributes.normal as BufferAttribute;
  if (n.getX(vertex) * expected.x + n.getY(vertex) * expected.y + n.getZ(vertex) * expected.z >= 0) return g;
  const idx = g.index!;
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); }
  g.computeVertexNormals();
  return g;
}
/** Պտտման մարմին [շառավիղ, բարձրություն] կետերից. mod-ը փոխում է շառավիղը ըստ անկյան (տերևներ, ակոսներ)։ */
function lathe(prof: number[][], segs = 128, mod?: (a: number, y: number, t: number) => number, phase = 0) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const len = [0];
  for (let j = 1; j < prof.length; j++) len.push(len[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  const total = len[len.length - 1] || 1;
  for (let j = 0; j < prof.length; j++) {
    const [r, y] = prof[j];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * TAU + phase;
      const rr = mod ? r * mod(a, y, len[j] / total) : r;
      pos.push(rr * Math.cos(a), y, -rr * Math.sin(a));
      uv.push(i / segs, len[j] / total);
    }
  }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < segs; i++) {
    const a = j * (segs + 1) + i, b = a + segs + 1;
    index.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = finish(pos, uv, index);
  weldSeam(g, segs, prof.length);
  return g;
}
/** Խողովակ կետերով (ոտքեր, մատներ)։ */
function tube(path: Vector3[], radius: (s: number) => number, radial = 14) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  let N = new Vector3();
  const T = new Vector3(), B = new Vector3();
  for (let i = 0; i < path.length; i++) {
    T.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize();
    if (i === 0) { N = Math.abs(T.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0); }
    N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
    B.crossVectors(T, N);
    const s = i / (path.length - 1), r = radius(s);
    for (let k = 0; k <= radial; k++) {
      const a = (k / radial) * TAU;
      const d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      pos.push(path[i].x + d.x * r, path[i].y + d.y * r, path[i].z + d.z * r);
      uv.push(k / radial, s);
    }
  }
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < radial; k++) {
    const a = i * (radial + 1) + k, b = a + radial + 1;
    index.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = finish(pos, uv, index);
  weldSeam(g, radial, path.length);
  return g;
}
/** Փետուր. at(s, a)՝ կետը երկայնքով s և լայնքով a (-1…1), normal(s)՝ փետրի «վերևը»։ */
function feather(at: (s: number, a: number) => Vector3, normal: (s: number) => Vector3, thick: number, NS = 22, NR = 14, point = 0.5) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  // point՝ 0 կլոր ծայր … 1 սուր ծայր
  const width = (s: number) => Math.pow(Math.sin((Math.PI / 2) * Math.min(1, s / 0.28)), 0.6) *
    (s > 0.6 ? Math.pow(Math.max(0, 1 - Math.pow((s - 0.6) / 0.4, 2 - point)), 0.4 + 0.5 * point) : 1);
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, w = Math.max(0, width(s) || 0), n = normal(s);
    for (let k = 0; k <= NR; k++) {
      const f = (k / NR) * TAU, a = Math.cos(f), b = Math.sin(f);
      const p = at(s, a * w).addScaledVector(n, b * (b > 0 ? thick : thick * 0.35) * (0.25 + 0.75 * w) * (1 - 0.5 * s));
      pos.push(p.x, p.y, p.z);
      uv.push(0.5 + 0.5 * a, s);
    }
  }
  for (let i = 0; i < NS; i++) for (let k = 0; k < NR; k++) {
    const a = i * (NR + 1) + k, b = a + NR + 1;
    index.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = finish(pos, uv, index);
  return orient(g, (NS >> 1) * (NR + 1) + (NR >> 2), normal(0.5));
}
/** Պարան (ոլորված օղակ)։ */
function rope(R: number, r: number, y: number, twists: number, segs = 360, radial = 10) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = (i / segs) * TAU;
    for (let k = 0; k <= radial; k++) {
      const v = (k / radial) * TAU;
      const rr = r * (0.82 + 0.18 * Math.cos(2 * v - twists * u));
      const rad = R + rr * Math.cos(v);
      pos.push(rad * Math.cos(u), y + rr * Math.sin(v), -rad * Math.sin(u));
      uv.push(i / segs, k / radial);
    }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < radial; k++) {
    const a = i * (radial + 1) + k, b = a + radial + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = finish(pos, uv, index);
  return orient(g, Math.floor(radial / 4), new Vector3(0, 1, 0));
}

/**
 * Հայկական ծաղկյա խաչ. թևերը դեպի ծայր լայնանում են և ավարտվում երեք բլթակով (եռաթերթ), ներքևի թևը երկար է։
 * Կենտրոնը՝ (0, 0), չափերը՝ թևի երկարությամբ 1։
 */
function floralCross() {
  const arms: [number, number, number][] = [[0, 1, 1], [1, 0, 0.95], [0, -1, 1.45], [-1, 0, 0.95]];
  const pts: Vector2[] = [];
  const h0 = 0.13, h1 = 0.17;
  for (const [ux, uy, L] of arms) {
    const px = uy, py = -ux;
    const at = (along: number, across: number) => new Vector2(ux * along + px * across, uy * along + py * across);
    const local: [number, number][] = [[h0, -h0], [L - 0.62, -h1 * 0.85], [L - 0.5, -h1]];
    const arc = (ca: number, cb: number, r: number, t0: number, t1: number) => {
      for (let i = 0; i <= 9; i++) { const t = t0 + ((t1 - t0) * i) / 9; local.push([ca + r * Math.cos(t), cb + r * Math.sin(t)]); }
    };
    arc(L - 0.3, -0.24, 0.15, Math.PI - 0.25, 2 * Math.PI + 0.5);
    arc(L - 0.08, 0, 0.17, -2.1, 2.1);
    arc(L - 0.3, 0.24, 0.15, -0.5, Math.PI + 0.25);
    local.push([L - 0.5, h1], [L - 0.62, h1 * 0.85], [h0, h0]);
    for (const [a, b] of local) pts.push(at(a, b));
  }
  return new Shape(pts);
}

export async function buildChrismDove(ctx: Ctx) {
  const own = <T extends { dispose: () => void }>(m: T) => { ctx.track(m); return m; };
  const add = (geometry: BufferGeometry, material: Material | Material[], parent: Group) => {
    ctx.track(geometry);
    const mesh = new Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  };
  const beads = (parent: Group, material: Material, r: number, list: Vector3[]) => {
    const g = own(new SphereGeometry(r, 10, 8));
    const mesh = new InstancedMesh(g, material, list.length);
    const m = new Matrix4();
    list.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); mesh.setMatrixAt(i, m); });
    parent.add(mesh);
    return mesh;
  };
  const ring = (n: number, r: number, y: number) => Array.from({ length: n }, (_, i) => new Vector3(r * Math.cos((i / n) * TAU), y, -r * Math.sin((i / n) * TAU)));

  const TOP = 98.5;
  const k = ctx.height / TOP;
  const model = new Group();
  model.scale.setScalar(k);
  ctx.root.add(model);

  // Նյութեր
  const ham = hammered();
  for (const t of [ham.map, ham.bumpMap, ham.aoRough]) { own(t); t.repeat.set(6, 2); }
  const polished = own(patinated(ham, 0.4, { roughness: 0.6, envMapIntensity: 1.05 }));
  const satin = own(patinated(ham, 0.8, { roughness: 1, envMapIntensity: 0.9 }));
  const dark = own(new MeshStandardMaterial({ color: 0x2e2d2c, metalness: 0.9, roughness: 0.6, envMapIntensity: 0.35, side: DoubleSide }));
  await pause();
  const scales = paint(512, 512, (u, v) => scaleAt(u * 4, v * 4));
  await pause();
  const quill = paint(256, 1024, (u, v) => quillAt(u * 2 - 1, v));
  await pause();
  const band = paint(2048, 192, bandAt);
  await pause();
  const fili = paint(2048, 288, filigreeAt, true);
  await pause();
  const leafTex = paint(256, 512, (u, v) => leafAt(u * 2 - 1, v));
  for (const t of [scales, quill, band, fili, leafTex]) { own(t.map); own(t.bumpMap); own(t.aoRough); }
  const plumage = own(patinated(scales, 3.2));
  const quillMat = own(patinated(quill, 3, { side: DoubleSide }));
  const leafMat = own(patinated(leafTex, 3, { side: DoubleSide }));
  const bandMat = own(patinated(band, 4));
  const filiMat = own(patinated(fili, 4, { alphaTest: 0.5, side: DoubleSide }));
  const octagon = own(patinated(ham, 0.5, { roughness: 0.75, flatShading: true }));
  const garnet = own(new MeshStandardMaterial({ color: 0x6e0f12, metalness: 0.2, roughness: 0.12, envMapIntensity: 1.4 }));
  const oil = own(new MeshStandardMaterial({ color: 0x7a4a0c, metalness: 0.2, roughness: 0.04, envMapIntensity: 1.6 }));
  const eyeMat = own(new MeshStandardMaterial({ color: 0x2c2925, metalness: 0.8, roughness: 0.15, envMapIntensity: 1.3 }));

  await pause();

  // ---------- Հիմք ----------
  const base = new Group();
  model.add(base);
  // ութանկյուն տակդիր (8 հարթ նիստ)
  add(lathe([[0, 0], [15.6, 0], [15.6, 1.7], [15.1, 2.3], [13.6, 2.75], [0, 2.75]], 8, undefined, Math.PI / 8), octagon, base);
  add(rope(13.05, 0.6, 3.35, 140), satin, base);
  add(lathe([[13.3, 2.7], [13.4, 3.0], [12.9, 3.6], [12.85, 4.1], [12.6, 4.55]]), satin, base);
  // ֆիլիգրան (բաց նախշ) և նրա ետևում՝ մուգ միջուկ
  add(lathe([[12.6, 4.5], [11.2, 4.6], [10.6, 4.9], [10.4, 11.2], [11.3, 11.4]]), dark, base);
  fili.map.repeat.set(1, 1);
  add(lathe([[12.65, 4.45], [12.85, 6], [12.75, 8], [12.3, 9.9], [11.85, 11.05]], 192), filiMat, base);
  add(rope(11.95, 0.42, 11.15, 110), satin, base);
  // վերին գմբեթ
  const dome: number[][] = [];
  for (let i = 0; i <= 12; i++) { const t = (i / 12) * (Math.PI / 2); dome.push([5.9 + 5.9 * Math.cos(t), 11.35 + 3.7 * Math.sin(t)]); }
  add(lathe(dome), polished, base);
  // տերևների պսակ (ծայրերը ներքև)
  add(lathe([[6.9, 14.2], [6.6, 15.1], [5.6, 16], [4.6, 16.6], [4.2, 16.9]], 160, (a, _y, t) => 1 + 0.16 * (1 - t) * Math.pow(Math.max(0, Math.cos(a * 12)), 3)), satin, base);
  beads(base, polished, 0.33, ring(28, 4.35, 16.95));
  // ոտք (ստեղն) տերևներով, վերևում՝ օղակ
  const leaf = (a: number, y: number) => {
    const t = clamp01((y - 19.3) / 8.6), lobe = Math.max(0, Math.cos(a * 4)); // 8 տերև
    return 1 + 0.3 * Math.pow(lobe, 1.2 + 6 * t * t) * (1 - t * 0.5) * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05));
  };
  add(lathe([[3.4, 16.8], [2.5, 17.6], [2.2, 18.6], [2.5, 19.4], [3.2, 20.8], [3.6, 22.6], [3.6, 24.2], [3.2, 25.9], [2.6, 27.3], [2.25, 28.4], [2.2, 29.2]], 192, leaf), satin, base);
  // ականթի տերևներ՝ ոտքի շուրջը (4 մեծ, 4 փոքր՝ արանքներում), ծայրերը դուրս են ծռվում
  for (let i = 0; i < 8; i++) {
    const big = i % 2 === 0, phi = (i / 8) * TAU + Math.PI / 8;
    const H = big ? 9.2 : 6.4, bulge = big ? 1.7 : 1.1, half = big ? 0.48 : 0.36;
    const at = (s: number, a: number) => {
      const ang = phi + a * half;
      const r = 2.3 + bulge * Math.sin(Math.PI * Math.min(1, s * 1.05)) + 1.1 * s ** 4 - 0.35 * a * a;
      const y = 19.2 + H * s - 0.9 * s ** 4;
      return new Vector3(r * Math.cos(ang), y, -r * Math.sin(ang));
    };
    add(feather(at, () => new Vector3(Math.cos(phi), 0, -Math.sin(phi)), 0.22, 22, 14, 0.75), leafMat, base);
  }
  add(lathe([[2.3, 29.1], [3.3, 29.5], [4.5, 30.2], [4.85, 30.9], [4.6, 31.5], [3.9, 32], [3.4, 32.6]], 160, (a) => 1 + 0.04 * Math.pow(Math.abs(Math.cos(a * 8)), 3)), polished, base);
  beads(base, polished, 0.26, ring(26, 4.9, 30.9));
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) { // փոքր նռնաքարեր ոտքի տերևների մեջ
    const g = add(new SphereGeometry(0.55, 14, 10), garnet, base);
    g.position.set(4.3 * Math.cos(a + Math.PI / 4), 23.8, -4.3 * Math.sin(a + Math.PI / 4));
    g.scale.set(0.7, 1, 0.7);
  }
  // գունդ և զարդագոտի
  const sphere = add(new SphereGeometry(SPHERE.r, 96, 64), polished, base);
  sphere.position.y = SPHERE.y;
  const rs = (y: number) => Math.sqrt(Math.max(0, SPHERE.r ** 2 - (y - SPHERE.y) ** 2));
  const y0 = SPHERE.y - 2.9, y1 = SPHERE.y + 2.7;
  const bandProf: number[][] = [[rs(y0) - 0.2, y0]];
  for (let i = 0; i <= 10; i++) { const y = y0 + ((y1 - y0) * i) / 10; bandProf.push([rs(y) + 0.55, y]); }
  bandProf.push([rs(y1) - 0.2, y1]);
  add(lathe(bandProf, 256), bandMat, base);
  beads(base, polished, 0.3, ring(84, rs(y0) + 0.45, y0 + 0.05));
  beads(base, polished, 0.3, ring(84, rs(y1) + 0.45, y1 - 0.05));

  // ---------- Աղունիկի մարմինը ----------
  const C = new Vector3(14, 74, 0); // կրծքի մեջ, որ պարանոցի ետևն ու մեջքը չձգվեն
  const P = new Vector3(8, 18, 0).normalize(), E1 = new Vector3(18, -8, 0).normalize(), E2 = new Vector3(0, 0, 1);
  const NU = 192, NV = 168;
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const d = new Vector3();
  for (let j = 0; j <= NV; j++) {
    const phi = Math.PI * (1 - j / NV);
    for (let i = 0; i <= NU; i++) {
      const th = (i / NU) * TAU;
      d.copy(P).multiplyScalar(Math.cos(phi)).addScaledVector(E1, Math.cos(th) * Math.sin(phi)).addScaledVector(E2, Math.sin(th) * Math.sin(phi)).normalize();
      const r = rayToSurface(C.x, C.y, C.z, d.x, d.y, d.z);
      pos.push(C.x + d.x * r, C.y + d.y * r, C.z + d.z * r);
      // Մերկատոր. փետուրները ամենուր նույն ձևն ունեն, դեպի գլուխ՝ փոքրանում են
      const ph = Math.min(Math.PI - 0.07, Math.max(0.07, phi));
      uv.push((i / NU) * 6, (-Math.log(Math.tan(ph / 2)) * (24 / TAU)) / 4);
    }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i, b = a + NU + 1;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const body = finish(pos, uv, index);
  weldSeam(body, NU, NV + 1);
  // փետուրների ռելիեֆը՝ նաև ձևի մեջ (եզրագիծը «թեփուկավոր» է)
  {
    const p = body.attributes.position as BufferAttribute, n = body.attributes.normal as BufferAttribute;
    for (let v = 0; v < p.count; v++) {
      const [h] = scaleAt(uv[v * 2] * 4, uv[v * 2 + 1] * 4);
      const off = (h - 0.4) * 0.55;
      p.setXYZ(v, p.getX(v) + n.getX(v) * off, p.getY(v) + n.getY(v) * off, p.getZ(v) + n.getZ(v) * off);
    }
    body.computeVertexNormals();
    weldSeam(body, NU, NV + 1);
  }

  // Կափարիչի տեղը մեջքին
  const LX = -2.6, RW = 3.5, RIN = RW - 0.45, RF = 5.7;
  let topY = -Infinity;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; topY = Math.max(topY, surfaceY(LX + RF * Math.cos(a), RF * Math.sin(a))); }
  topY = Math.max(topY, surfaceY(LX, 0)) + 0.9;
  {
    const p = body.attributes.position as BufferAttribute, idx = body.index!;
    const keep: number[] = [];
    const cut = (v: number) => Math.hypot(p.getX(v) - LX, p.getZ(v)) < RW + 0.25 && p.getY(v) > topY - 9;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      if (!cut(a) && !cut(b) && !cut(c)) keep.push(a, b, c);
    }
    body.setIndex(keep);
  }
  add(body, plumage, model);

  // Բերան և կտուց (կտուցը՝ մյուռոնի ծորակ)
  const head = new Vector3(15.5, 91, 0);
  const surfAt = (from: Vector3, dir: Vector3) => from.clone().addScaledVector(dir, rayToSurface(from.x, from.y, from.z, dir.x, dir.y, dir.z));
  const beakDir = new Vector3(1, 0.12, 0).normalize();
  const beakBase = surfAt(head, beakDir);
  const up = new Vector3(0, 1, 0);
  // Կտուց՝ ամուր, հիմքում հաստ, վերինը թեթև կեռ, ներքևինը՝ կարճ, մեջտեղում բաց (ծորակ)։ Կտրվածքը՝ կողքերից սեղմված։
  const beak = (lift: number, angle: number, L: number, r0: number, hook: number) => {
    const dir = beakDir.clone().applyAxisAngle(new Vector3(0, 0, 1), angle);
    const pts: Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      pts.push(beakBase.clone().addScaledVector(beakDir, -1.7).addScaledVector(up, lift).addScaledVector(dir, (L + 1.7) * k).addScaledVector(up, -hook * k * k * k));
    }
    const g = tube(pts, (k) => r0 * Math.pow(1 - k, 0.7) + 0.07, 20);
    const c = beakBase.z;
    const pp = g.attributes.position as BufferAttribute;
    for (let i = 0; i < pp.count; i++) pp.setZ(i, c + (pp.getZ(i) - c) * 0.78);
    g.computeVertexNormals();
    return add(g, polished, model);
  };
  beak(0.42, 0.04, 4.6, 1.55, 0.75);
  beak(-0.7, -0.3, 3.4, 1.05, -0.2);
  const cere = add(new SphereGeometry(1, 20, 14), polished, model); // կտուցի հիմքի ուռուցիկ մասը
  cere.position.copy(beakBase).addScaledVector(up, 0.95).addScaledVector(beakDir, -0.3);
  cere.scale.set(1.5, 0.55, 0.85);
  const mouth = add(new SphereGeometry(0.75, 16, 12), eyeMat, model);
  mouth.position.copy(beakBase).addScaledVector(beakDir, 1.1).add(new Vector3(0, -0.2, 0));
  mouth.scale.set(2, 0.7, 0.75);
  // աչքեր՝ նշաձև, շուրջը՝ ռելիեֆ կոպ
  for (const side of [1, -1]) {
    const dir = new Vector3(0.4, 0.26, 0.88 * side).normalize();
    const at = surfAt(head, dir);
    const xAxis = beakDir.clone().addScaledVector(dir, -beakDir.dot(dir)).normalize();
    const yAxis = new Vector3().crossVectors(dir, xAxis);
    const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(xAxis, yAxis, dir));
    const ball = add(new SphereGeometry(1, 28, 18), eyeMat, model);
    ball.position.copy(at).addScaledVector(dir, -0.3);
    ball.quaternion.copy(q); ball.scale.set(1.3, 0.92, 0.75);
    const lid = add(new TorusGeometry(1.08, 0.3, 12, 36), polished, model);
    lid.position.copy(at).addScaledVector(dir, -0.12);
    lid.quaternion.copy(q); lid.scale.set(1.3, 0.92, 1);
  }

  await pause();
  // ---------- Թևեր ----------
  // Թևը կողքից (x, y) դասավորություն է, որը «հագցվում» է մարմնի վրա. z = մարմնի կողը + շերտ + հետևում բացվածք։
  // Թևը սահուն կոր մակերես է. նախ «թիկնոցի» պես հարթ գրկում է մարմինը (առանց մարմնի փոսիկների),
  // հետո ուսի գծի շուրջը պտտվում է դուրս։ Առջևում (ուսին) պտույտ չկա, այնտեղ թևը կպած է մարմնին,
  // դեպի հետևի ծայրերը սահուն բացվում է, ինչպես նկարներում։
  const girth: number[] = [];
  for (let i = 0; i <= 60; i++) {
    const X = -12 + i * 0.5;
    let m = 0;
    for (let Y = 64; Y <= 82; Y += 1.5) m = Math.max(m, bodyZ(X, Y));
    girth.push(m);
  }
  const girthAt = (X: number) => {
    const f = Math.min(60, Math.max(0, (X + 12) * 2)), i = Math.floor(f), j = Math.min(60, i + 1);
    return girth[i] + (girth[j] - girth[i]) * (f - i);
  };
  const wingPoint = (X: number, Y: number, layer: number, side: number) => {
    const u = (Y - 72.5) / 12.5;
    // առջևում (կրծքի ու վզի մոտ) թևը սահուն մտնում է մարմնի մեջ, որ առջևից ու ներքևից բաց տեղ չերևա
    const zb = bodyZ(X, Y), front = smooth(-1, 9, X);
    const shell = girthAt(X) * (1 - 0.28 * u * u);
    const z = Math.max(zb + 0.3, shell + (zb - shell) * front + 0.3) + 0.26 * layer;
    const alpha = 1.4 * smooth(11, -15, X); // բացվածքը՝ ուսից 0, ծայրերում ~80°
    const py = 82, pz = girthAt(X) * 0.75;
    const dy = Y - py, dz = z - pz;
    return new Vector3(X, py + dy * Math.cos(alpha) + 0.2 * dz * Math.sin(alpha), side * (pz + dz * Math.cos(alpha) - dy * Math.sin(alpha)));
  };
  type Row = { from: number[]; to: number[]; n: number; root: number[]; w: number };
  const ROWS: Row[] = [
    { from: [-23.5, 75.5], to: [-14, 68.5], n: 6, root: [17, 0], w: 3.3 }, // առաջնային թռչող փետուրներ
    { from: [-12.5, 69.8], to: [7, 63.8], n: 7, root: [13, 3.5], w: 3.5 }, // երկրորդային
    { from: [-9, 75.5], to: [11, 66.2], n: 7, root: [9, 3], w: 3.3 }, // մեծ ծածկող
    { from: [-4.5, 78], to: [13, 69.5], n: 7, root: [6, 2.5], w: 2.9 }, // միջին ծածկող
    { from: [0, 79.8], to: [14.5, 72.5], n: 7, root: [4.5, 2], w: 2.5 }, // փոքր ծածկող
    { from: [4, 81], to: [15.5, 75.5], n: 6, root: [3.5, 1.6], w: 2.1 }, // ուսի
  ];
  const wings = new Group();
  model.add(wings);
  for (const side of [1, -1]) {
    ROWS.forEach((row, layer) => {
      for (let q = 0; q < row.n; q++) {
        const t = row.n === 1 ? 0 : q / (row.n - 1);
        const tip = [row.from[0] + (row.to[0] - row.from[0]) * t, row.from[1] + (row.to[1] - row.from[1]) * t];
        const root = [tip[0] + row.root[0], tip[1] + row.root[1]];
        const L = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
        const ax = (tip[0] - root[0]) / L, ay = (tip[1] - root[1]) / L;
        const W = row.w * 1.5 * (layer === 0 ? 1 - 0.15 * t : 1); // լայն, իրար վրա ընկած
        const lay = layer + (layer === 0 ? (1 - t) * 0.25 : t * 0.15);
        const center = (s: number): [number, number] => [root[0] + ax * L * s, root[1] + ay * L * s];
        const at = (s: number, a: number) => {
          const [X, Y] = center(s);
          return wingPoint(X - ay * a * W * 0.5, Y + ax * a * W * 0.5, lay, side);
        };
        const normal = (s: number) => {
          const [X, Y] = center(s);
          const p0 = wingPoint(X, Y, lay, side), px = wingPoint(X + 0.3, Y, lay, side), py = wingPoint(X, Y + 0.3, lay, side);
          const n = px.sub(p0).cross(py.sub(p0)).normalize();
          return n.z * side < 0 ? n.negate() : n;
        };
        add(feather(at, normal, 0.17, 20, 12, layer >= 2 ? 0.9 : 0.45), quillMat, wings);
      }
    });
  }

  await pause();
  // ---------- Պոչ ----------
  const tail = new Group();
  model.add(tail);
  const tailRoot = new Vector3(-14, 72.8, 0);
  const tdir = new Vector3(-1, 0.36, 0).normalize(), tnorm = new Vector3(0.36, 1, 0).normalize(); // ~20° դեպի վեր
  const TN = 11;
  for (let q = 0; q < TN; q++) {
    const t = q / (TN - 1) - 0.5; // -0.5…0.5
    const ang = t * 0.8, L = 23 - Math.abs(t) * 3, W = 5;
    const dir = tdir.clone().multiplyScalar(Math.cos(ang)).addScaledVector(E2, Math.sin(ang));
    // եզրայինները թեքված են (կղմինդրի պես), մեջտեղինը՝ վերևում
    const n0 = tnorm.clone().applyAxisAngle(dir, -t * 2.3);
    const side = new Vector3().crossVectors(dir, n0).normalize();
    const lift = (0.5 - Math.abs(t)) * 1.2;
    const at = (s: number, a: number) => tailRoot.clone().addScaledVector(dir, L * s).addScaledVector(tnorm, lift + 1.2 * s * s).addScaledVector(side, a * W * 0.5);
    add(feather(at, () => n0, 0.3, 22, 14, 0.4), quillMat, tail);
  }

  // Գոտկատեղի փետուրներ՝ կափարիչի և պոչի միջև (շարքերով, առջևինները՝ վերևում)
  const rumpY = (X: number, Z: number, layer: number) => {
    const tailY = X < -13 ? tailRoot.y + 1.6 + (-13 - X) * 0.36 : -Infinity;
    let y = surfaceY(X, Z);
    if (y < 64) y = surfaceY(X, 0) - 0.12 * Z * Z; // եզրից դուրս՝ կողքով իջնող կոր
    return Math.max(y, tailY) + 0.45 + 0.34 * layer;
  };
  for (let r = 0; r < 4; r++) {
    const n = 7, X0 = -7.6 - r * 2.4, L = 6.6 + r * 0.5, spread = 6.2 + r * 0.6, layer = 3 - r;
    for (let q = 0; q < n; q++) {
      const Z0 = -spread + (2 * spread * (q + (r % 2) * 0.5)) / (n - 0.5);
      const dz = Z0 * 0.07;
      const at = (s: number, a: number) => {
        const X = X0 - L * s, Z = Z0 + dz * L * s + a * 1.9;
        return new Vector3(X, rumpY(X, Z, layer), Z);
      };
      const normal = (s: number) => {
        const X = X0 - L * s, Z = Z0 + dz * L * s;
        const p0 = new Vector3(X, rumpY(X, Z, layer), Z);
        const px = new Vector3(X - 0.3, rumpY(X - 0.3, Z, layer), Z).sub(p0), pz = new Vector3(X, rumpY(X, Z + 0.3, layer), Z + 0.3).sub(p0);
        const nn = pz.cross(px).normalize();
        return nn.y < 0 ? nn.negate() : nn;
      };
      add(feather(at, normal, 0.2, 16, 12, 0.9), quillMat, tail);
    }
  }

  await pause();
  // ---------- Ոտքեր ----------
  // Հաստ, թեթև ծալված, թեփուկավոր ոտքեր (ազդրերը՝ փետրավոր, մարմնի մեջ), մատները հանգույցներով փաթաթում են գնդի կորը,
  // ճանկերը կեռ են և մտնում են գնդի մեջ։
  const S0 = new Vector3(0, SPHERE.y, 0), R = SPHERE.r;
  const onSphere = (n: Vector3, t: Vector3, u: number, lift: number) =>
    S0.clone().addScaledVector(n.clone().multiplyScalar(Math.cos(u)).addScaledVector(t, Math.sin(u)), R + lift);
  for (const side of [1, -1]) {
    const nF = new Vector3(1.3, 9.3, 2.7 * side).normalize();
    const ankle = S0.clone().addScaledVector(nF, R + 1.25);
    const scutes = (r0: number, r1: number, n: number) => (s: number) => (r0 + (r1 - r0) * s) * (1 + 0.06 * Math.sin(s * n * TAU));
    const leg = [new Vector3(3.6, 58, 3.5 * side), new Vector3(2.6, 56.2, 3.4 * side), new Vector3(2.4, 54.4, 3.2 * side), ankle];
    add(tube(leg, scutes(1.5, 1.05, 9), 20), satin, model);
    const knob = add(new SphereGeometry(1.15, 18, 12), satin, model);
    knob.position.copy(ankle);
    const fwd = new Vector3(1, 0, 0).addScaledVector(nF, -nF.x).normalize();
    const toe = (angle: number, len: number, r0: number) => {
      const t = fwd.clone().applyAxisAngle(nF, angle);
      const span = len / R, pts = [ankle.clone()];
      for (let i = 1; i <= 14; i++) { const k = i / 14; pts.push(onSphere(nF, t, 0.05 + k * span, 0.75 - 0.25 * k + 0.4 * (1 - k) ** 4)); }
      add(tube(pts, (s) => (r0 - 0.3 * r0 * s) * (1 + 0.13 * Math.max(0, Math.cos(s * 3 * TAU))), 14), satin, model);
      // ճանկ՝ կեռ, դեպի գնդի մակերես
      const claw: Vector3[] = [];
      for (let i = 0; i <= 8; i++) { const k = i / 8; claw.push(onSphere(nF, t, 0.05 + span + k * 0.16, 0.5 - 0.55 * k * k)); }
      add(tube(claw, (s) => r0 * 0.62 * Math.pow(1 - s, 0.8) + 0.02, 12), polished, model);
    };
    toe(-0.62, 5.4, 0.78); toe(0, 6.4, 0.82); toe(0.62, 5.4, 0.78); toe(Math.PI, 3.6, 0.72);
  }

  // ---------- Կափարիչ մեջքին ----------
  const mount = new Group();
  mount.position.set(LX, topY, 0);
  model.add(mount);
  // օղակ (պատ) և ներսի աման՝ մյուռոնով
  add(lathe([[RW, -7], [RW, 0], [RIN, 0], [RIN, -4.6], [0, -4.6]], 96), satin, mount);
  const oilDisk = add(new CircleGeometry(RIN, 48), oil, mount);
  oilDisk.rotation.x = -Math.PI / 2;
  oilDisk.position.y = -1.7;
  // թեք նստատեղ, որ կպչում է մեջքին (փետուրների եզրը ծածկում է)
  {
    const NA = 72, RR = [RW, RW + 0.7, RW + 1.4, RF - 0.5, RF, RF + 0.25];
    const sp: number[] = [], suv: number[] = [], si: number[] = [];
    for (let a = 0; a <= NA; a++) {
      const ang = (a / NA) * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
      const surf = surfaceY(LX + (RF + 0.25) * ca, (RF + 0.25) * sa) - topY;
      RR.forEach((r, j) => {
        const t = j < 2 ? 0 : j === RR.length - 1 ? 1 : smooth(0, 1, (r - RW - 0.7) / (RF - RW - 0.7));
        const yy = j === RR.length - 1 ? surf - 0.6 : (j < 2 ? 0 : (surf + 0.45) * t);
        sp.push(r * ca, yy, -r * sa);
        suv.push(a / NA, j / (RR.length - 1));
      });
    }
    const M = RR.length;
    for (let a = 0; a < NA; a++) for (let j = 0; j < M - 1; j++) {
      const i0 = a * M + j, i1 = (a + 1) * M + j;
      si.push(i0, i0 + 1, i1, i1, i0 + 1, i1 + 1);
    }
    const seat = orient(finish(sp, suv, si), 1, new Vector3(0, 1, 0));
    add(seat, satin, mount);
    const outer: Vector3[] = [];
    for (let a = 0; a < 40; a++) {
      const ang = (a / 40) * TAU, r = RF - 0.35;
      const surf = surfaceY(LX + (RF + 0.25) * Math.cos(ang), (RF + 0.25) * Math.sin(ang)) - topY;
      outer.push(new Vector3(r * Math.cos(ang), (surf + 0.45) * smooth(0, 1, (r - RW - 0.7) / (RF - RW - 0.7)) + 0.2, -r * Math.sin(ang)));
    }
    beads(mount, polished, 0.24, outer);
  }
  // ծխնի՝ պոչի կողմում
  const HX = -(RW + 1.25);
  for (const z of [-1.55, 1.55]) {
    const k2 = add(new CylinderGeometry(0.48, 0.48, 1, 20), satin, mount);
    k2.rotation.x = Math.PI / 2;
    k2.position.set(HX, 0.35, z);
  }
  const hingePlate = add(new CylinderGeometry(0.9, 0.9, 4.1, 20, 1, false, 0, Math.PI), satin, mount);
  hingePlate.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  hingePlate.position.set(HX + 0.6, -0.4, 0);
  hingePlate.scale.set(1, 1, 0.5);
  const pivot = new Group();
  pivot.position.set(HX, 0.35, 0);
  mount.add(pivot);
  const lid = new Group();
  lid.position.set(-HX, -0.35, 0);
  pivot.add(lid);
  const LR = 4.55;
  const lidProf: number[][] = [[0, 0], [LR, 0], [LR + 0.1, 0.15], [LR + 0.1, 0.55], [LR - 0.25, 0.75], [3.95, 0.8]];
  for (let i = 1; i <= 12; i++) { const t = (i / 12) * (Math.PI / 2); lidProf.push([3.95 * Math.cos(t), 0.8 + 2.5 * Math.sin(t)]); }
  add(lathe(lidProf, 96), polished, lid);
  beads(lid, polished, 0.23, ring(38, 4.12, 0.86));
  const barrel = add(new CylinderGeometry(0.46, 0.46, 2, 20), satin, lid);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(HX, 0.35, 0);
  const strap = add(new CylinderGeometry(0.5, 0.5, 1.6, 12), satin, lid);
  strap.rotation.z = Math.PI / 2;
  strap.position.set(HX + 0.75, 0.35, 0);
  strap.scale.set(0.45, 1, 1.6);
  const tab = add(new CylinderGeometry(0.75, 0.75, 0.32, 20, 1, false, -Math.PI / 2, Math.PI), polished, lid); // բռնելու լեզվակ
  tab.position.set(LR - 0.05, 0.35, 0);
  // գագաթին՝ գնդիկ և հայկական խաչ
  const knob = add(new SphereGeometry(0.75, 24, 16), polished, lid);
  knob.position.y = 3.75;
  // ծաղկյա խաչ՝ կենտրոնում շրջանաձև մեդալիոն (երկու կողմից)
  const crossGeo = new ExtrudeGeometry(floralCross(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3, curveSegments: 10 });
  crossGeo.translate(0, 0, -0.07);
  const cs = 3.2;
  const crossMesh = add(crossGeo, polished, lid);
  crossMesh.scale.set(cs, cs, cs);
  crossMesh.position.y = 4.9 + 1.45 * cs;
  for (const zz of [1, -1]) {
    const medal = add(new TorusGeometry(0.3 * cs, 0.055 * cs, 10, 32), polished, lid);
    medal.position.set(0, crossMesh.position.y, zz * 0.2 * cs);
    const boss = add(new SphereGeometry(0.17 * cs, 16, 10), polished, lid);
    boss.position.copy(medal.position);
    boss.scale.z = 0.5;
  }
  const stemC = add(new CylinderGeometry(0.26, 0.4, 1.2, 16), polished, lid);
  stemC.position.y = 4.6;

  const shadow = ctx.shadow(26);
  shadow.position.y = 0.05;
  model.add(shadow);

  // Բացել/փակել
  const OPEN = 1.95;
  let open = false, progress = 0;
  ctx.tick.push((_t, dt) => {
    const goal = open ? 1 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 0.9);
    const e = progress * progress * (3 - 2 * progress);
    pivot.rotation.z = OPEN * e;
  });
  return { toggle: () => { open = !open; return open; }, maxR: 38 * k, topY: TOP * k, centerX: -8 * k };
}

