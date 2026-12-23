// Տապանակի ձևերը. միավորը՝ նավակի կիսալայնությունը, x՝ երկայնքով, z՝ լայնքով, rim-ը՝ y = 0։
import { BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, EquirectangularReflectionMapping, ExtrudeGeometry, LatheGeometry, Path, Shape, SRGBColorSpace, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** A, B՝ նավակի կիսառանցքները, HINGE՝ ծխնիների տեղը, DEEP՝ նավակի խորությունը, STEM՝ ոտքի բարձրությունը։ */
export const A = 2.65, B = 1, HINGE = 0.66, DEEP = 1.12, STEM = 1.18;

function mesh(pos: number[], index: number[], uv?: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  if (uv) g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

/** Նավակի պատի կետը. t՝ անկյունը, s՝ 0 հատակում, 1 եզրին։ */
export function hull(t: number, s: number, inset = 0) {
  const a = 0.8 + (A - 0.8) * s ** 0.7, b = 0.42 + (B - 0.42) * s ** 0.62;
  return new Vector3(Math.cos(t) * (a - inset * 1.6), -DEEP * (1 - s) + (s < 1 ? inset : 0), Math.sin(t) * (b - inset));
}

/** Նավակի պատը (inset > 0՝ ներսինը, նայում է ներս)՝ հատակով։ */
export function hullWall(inset = 0) {
  const SEG = 160, ROWS = 36, pos: number[] = [], index: number[] = [];
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i < SEG; i++) pos.push(...hull((i / SEG) * Math.PI * 2, (j / ROWS) ** 1.5, inset).toArray());
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < SEG; i++) {
    const a = j * SEG + i, b = j * SEG + ((i + 1) % SEG), c = a + SEG, d = b + SEG;
    if (inset) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d);
  }
  const mid = pos.length / 3; pos.push(0, -DEEP + inset, 0);
  for (let i = 0; i < SEG; i++) { const n = (i + 1) % SEG; index.push(...(inset ? [mid, n, i] : [mid, i, n])); }
  return mesh(pos, index);
}

/** Կափարիչի կամ մեջտեղի թիթեղի եզրագիծը (x0-ից x1), թեթև կլորացված եզրով հաստությամբ։ */
export function plate(x0: number, x1: number, thick: number) {
  const shape = new Shape(), points: Vector2[] = [], N = 90, at = (x: number) => (B - 0.008) * Math.sqrt(Math.max(0, 1 - (x / (A - 0.01)) ** 2));
  const xs = Array.from({ length: N + 1 }, (_, i) => x0 + (x1 - x0) * Math.sin((i / N) * (x1 >= A ? Math.PI / 2 : 1)) / Math.sin(x1 >= A ? Math.PI / 2 : 1));
  for (const x of xs) points.push(new Vector2(x, -at(x)));
  for (const x of xs.reverse()) points.push(new Vector2(x, at(x)));
  shape.setFromPoints(points);
  const g = new ExtrudeGeometry(shape, { depth: thick - 0.024, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelOffset: -0.012, bevelSegments: 3 });
  g.translate(0, 0, 0.012); g.rotateX(-Math.PI / 2);
  return g;
}

/** Ռելիեֆ՝ ցանցով. at(u, v, h)՝ կետը մակերեսի վրա, h՝ բարձրությունը, v0–v1՝ տեղը ընդհանուր նկարում (վերևից)։ */
export function relief(cols: number, rows: number, v0: number, v1: number, height: (u: number, v: number) => number, at: (u: number, v: number, h: number) => Vector3) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], base: number[] = [], high: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows, y = v0 + (v1 - v0) * v;
    const h = height(u, y); high.push(h);
    pos.push(...at(u, v, h - 0.006).toArray()); base.push(...at(u, v, 0).toArray()); uv.push(u, 1 - y);
  }
  // Դատարկ տեղերը (առանց զարդի) չենք կառուցում
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
    if (Math.max(high[a], high[b], high[c], high[d]) > 0.004) index.push(a, c, b, b, c, d);
  }
  // Լույսը հաշվում է նորմալների քարտեզը, ուստի ցանցի սեփական նորմալները՝ հարթ մակերեսինն են
  const g = mesh(base, index, uv);
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  return g;
}

/** Ոտքը՝ աստիճանավոր, պտտման մարմին (y՝ հատակից)։ */
export function foot() {
  const parts = [
    [[0, 0], [1.05, 0]], [[1.05, 0], [1.075, 0.02], [1.08, 0.055], [1.06, 0.085], [1.02, 0.095]],
    [[1.02, 0.095], [0.94, 0.11], [0.86, 0.15], [0.8, 0.22], [0.755, 0.31], [0.7, 0.4], [0.655, 0.45]],
    [[0.655, 0.45], [0.67, 0.47], [0.672, 0.5], [0.655, 0.525], [0.62, 0.535]], [[0.62, 0.535], [0.6, 0.55], [0.595, 0.575]],
    [[0.595, 0.575], [0.61, 0.59], [0.605, 0.62], [0.58, 0.635]], [[0.58, 0.635], [0.52, 0.66], [0.45, 0.72], [0.38, 0.81], [0.325, 0.92], [0.3, 1.02], [0.305, 1.1], [0.36, STEM]],
  ];
  return mergeGeometries(parts.map((part) => new LatheGeometry(part.map(([r, y]) => new Vector2(r, y)), 96)))!;
}

/** Եզրագծից թիթեղ. կեսը՝ [x, y], մյուս կեսը՝ հայելին։ round՝ եզրի կլորացումը։ */
export function cutout(half: number[][], thick: number, round: number, hole = 0) {
  const all = [...half, ...half.slice().reverse().filter(([x]) => x > 0.001).map(([x, y]) => [-x, y])].map(([x, y]) => new Vector2(x, y));
  const shape = new Shape(); shape.moveTo(all[0].x, all[0].y); shape.splineThru([...all.slice(1), all[0]]);
  if (hole) { const ring = new Path(); ring.absarc(0, 0, hole, 0, Math.PI * 2, true); shape.holes.push(ring); }
  const g = new ExtrudeGeometry(shape, { depth: Math.max(0.001, thick - round * 2), bevelEnabled: true, bevelSize: round, bevelThickness: round, bevelOffset: -round, bevelSegments: 4, curveSegments: 6 });
  g.translate(0, 0, round);
  return g;
}

/** Ոլորված մետաղալարից օղակ քարի շուրջը (r՝ շառավիղը)։ */
export function rope(r: number, wire: number, turns = 17) {
  const SEG = 170, SIDE = 10, pos: number[] = [], index: number[] = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDE; j++) {
    const t = (i / SEG) * Math.PI * 2, a = (j / SIDE) * Math.PI * 2, w = wire * (0.8 + 0.28 * Math.abs(Math.cos(a + t * turns)));
    pos.push(Math.cos(t) * (r + Math.cos(a) * w), Math.sin(a) * w, Math.sin(t) * (r + Math.cos(a) * w));
  }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDE; j++) {
    const a = i * SIDE + j, b = i * SIDE + ((j + 1) % SIDE), c = ((i + 1) % SEG) * SIDE + j, d = ((i + 1) % SEG) * SIDE + ((j + 1) % SIDE);
    index.push(a, b, c, b, d, c);
  }
  return mesh(pos, index);
}

/** Հղկված կարմիր քար՝ հարթ գագաթով։ */
export function gem(r: number) {
  const g = mergeGeometries([new CylinderGeometry(r * 0.5, r * 0.92, r * 0.42, 10, 1).translate(0, r * 0.21, 0), new CylinderGeometry(r * 0.92, r, r * 0.3, 10, 1).translate(0, -r * 0.15, 0)])!.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

/** Խաչի կեսի եզրագիծը (նկարից. x՝ կենտրոնից, y՝ քարից)։ */
export const CROSS: number[][] = [
  [0, 0.52], [0.035, 0.555], [0.09, 0.56], [0.14, 0.575], [0.215, 0.61], [0.232, 0.585], [0.212, 0.53], [0.205, 0.46], [0.19, 0.395], [0.15, 0.355], [0.1, 0.34],
  [0.08, 0.27], [0.088, 0.18], [0.12, 0.12], [0.18, 0.092], [0.215, 0.14], [0.25, 0.185], [0.3, 0.205], [0.345, 0.2], [0.4, 0.23], [0.435, 0.215], [0.425, 0.15], [0.385, 0.085], [0.36, 0.03],
  [0.36, -0.03], [0.385, -0.085], [0.405, -0.15], [0.395, -0.205], [0.35, -0.205], [0.3, -0.178], [0.245, -0.18], [0.205, -0.155], [0.18, -0.095], [0.12, -0.115], [0.085, -0.17],
  [0.074, -0.29], [0.078, -0.4], [0.1, -0.49], [0.135, -0.54], [0.168, -0.575], [0.165, -0.65], [0.155, -0.71], [0.12, -0.725], [0.06, -0.7], [0, -0.695],
];
/** Խաչի տակի զարդի կեսը (x՝ լայնքով, y՝ երկայնքով)։ */
export const BAND: number[][] = [
  [0, 0.2], [0.09, 0.185], [0.17, 0.125], [0.21, 0.05], [0.25, 0.035], [0.28, 0.09], [0.33, 0.14], [0.37, 0.12], [0.37, 0.065], [0.41, 0.045], [0.46, 0.085], [0.54, 0.125], [0.64, 0.13], [0.74, 0.1], [0.83, 0.045], [0.87, 0],
  [0.83, -0.045], [0.74, -0.1], [0.64, -0.13], [0.54, -0.125], [0.46, -0.085], [0.41, -0.045], [0.37, -0.065], [0.37, -0.12], [0.33, -0.14], [0.28, -0.09], [0.25, -0.035], [0.21, -0.05], [0.17, -0.125], [0.09, -0.185], [0, -0.2],
];

/**
 * Ինչ է արտացոլվում արծաթի մեջ. վերևում՝ լուսավոր սենյակ ու պատուհաններ, ներքևում՝ մանուշակագույն թավիշ,
 * ինչպես լուսանկարներում (ընդհանուր սենյակի հատակը միագույն է, և նավակի պատը հարթ մոխրագույն էր երևում)։
 */
export function velvetRoom() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const ctx = c.getContext("2d")!, sky = ctx.createLinearGradient(0, 0, 0, 512);
  for (const [at, color] of [[0, "#fff6e4"], [0.2, "#e6dac6"], [0.38, "#b9ab98"], [0.47, "#8b7d72"], [0.51, "#e8d3ab"], [0.56, "#a8979f"], [0.66, "#75667c"], [0.8, "#9a8c9c"], [0.9, "#6d5d76"], [1, "#4d3c5a"]] as const) sky.addColorStop(at, color);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
  const glow = (x: number, y: number, w: number, h: number, color: string, blur: number) => { ctx.filter = `blur(${blur}px)`; ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.filter = "none"; };
  for (const [x, w] of [[70, 120], [330, 70], [560, 150], [850, 80]]) { glow(x, 70, w, 120, "#ffffff", 9); glow(x + w * 0.2, 285, w * 0.7, 60, "rgba(255,236,206,0.8)", 16); }
  for (const x of [240, 480, 760, 980]) glow(x, 40, 46, 210, "rgba(38,30,36,0.7)", 14);
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.mapping = EquirectangularReflectionMapping;
  return map;
}

// Ինչ է անում այս ֆայլը. տապանակի բոլոր մակերեսների երկրաչափությունը. կանչում է incense-boat.ts-ը։
