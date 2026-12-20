// Թղթի ձևը. երկու պարույր (փաթաթված մասերը) և նրանց միջև բաց հատվածը։
// `anchored`՝ ձախ (ուղղահայաց ռեժիմում՝ վերևի) գլանը տեղում է մնում, բացվում է միայն մյուսը։
import { PAPER_LENGTH } from "./texture";

const ROD = 0.0102;       // փայտե ձողի շառավիղը + մի քիչ
const LAYER = 0.0011;     // շերտերի հեռավորությունը պարույրում
export const MIN_SPAN = 0.074; // փակ ժամանակ (եզրասկավառակները իրար են դիպչում)

export type PaperGrid = { segments: number; rows: number };

export type PaperLayout = { span: number; xL: number; xR: number; rL: number; rR: number; turnsL: number; turnsR: number };

function hash(n: number) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function noise2(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(i + j * 57), b = hash(i + 1 + j * 57), c = hash(i + (j + 1) * 57), d = hash(i + 1 + (j + 1) * 57);
  return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
}

const radius = (rolled: number) => Math.sqrt(ROD * ROD + (rolled * LAYER) / Math.PI);
const B = LAYER / (2 * Math.PI);
// պարույրի անկյունը ելքի կետից d հեռավորության վրա (d = Rθ − Bθ²/2)
const theta = (r: number, d: number) => (r - Math.sqrt(Math.max(0, r * r - 2 * B * d))) / B;

export function paperLayout(open: number, maxSpan: number, anchored: boolean): PaperLayout {
  const span = MIN_SPAN + (maxSpan - MIN_SPAN) * Math.min(1, Math.max(0, open));
  const rolledL = anchored ? (PAPER_LENGTH - maxSpan) / 2 : (PAPER_LENGTH - span) / 2;
  const rolledR = PAPER_LENGTH - span - rolledL;
  const rL = radius(rolledL), rR = radius(rolledR);
  const xL = anchored ? -maxSpan / 2 : -span / 2;
  return { span, xL, xR: xL + span, rL, rR, turnsL: theta(rL, rolledL), turnsR: theta(rR, rolledR) };
}

/**
 * Թղթի ձևը. ամեն ինչ, որ կախված չէ բացվածությունից (ալիքավորություն, նրա թեքությունները), հաշվվում է մեկ անգամ,
 * իսկ ամեն կադրում՝ միայն ամեն սյան դիրքը (պարույրի հաշվարկը՝ սյանը մեկ անգամ, ոչ թե ամեն կետի)։ Նորմալները՝ անալիտիկ։
 */
export function createPaperShape(grid: PaperGrid, maxSpan: number, anchored: boolean, height: number) {
  const row = grid.rows + 1, count = (grid.segments + 1) * row;
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3), backNormals = new Float32Array(count * 3);
  const half = height / 2;
  const ys = Float32Array.from({ length: row }, (_, j) => -half + (height * j) / grid.rows);
  // եզրերի ոլորում (|y|/half)^4 և նրա ածանցյալը
  const curl = ys.map((y) => 0.005 * (Math.abs(y) / half) ** 4);
  const curlDy = ys.map((y) => (0.02 * Math.sign(y) * (Math.abs(y) / half) ** 3) / half);
  const wave = (s: number, y: number) => 0.0024 * (noise2(s * 14, y * 16) - 0.5) + 0.0009 * (noise2(s * 40 + 7, y * 45) - 0.5);
  const cockle = new Float32Array(count), cockleDs = new Float32Array(count), cockleDy = new Float32Array(count);
  const e = 0.0015;
  for (let i = 0; i <= grid.segments; i++) {
    const s = (i / grid.segments) * PAPER_LENGTH;
    for (let j = 0; j < row; j++) {
      const y = ys[j], k = i * row + j;
      cockle[k] = wave(s, y) + curl[j];
      cockleDs[k] = (wave(s + e, y) - wave(s - e, y)) / (2 * e);
      cockleDy[k] = (wave(s, y + e) - wave(s, y - e)) / (2 * e) + curlDy[j];
    }
  }
  const put = (k: number, x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    const a = k * 3;
    positions[a] = x; positions[a + 1] = y; positions[a + 2] = z;
    normals[a] = nx; normals[a + 1] = ny; normals[a + 2] = nz;
    backNormals[a] = -nx; backNormals[a + 1] = -ny; backNormals[a + 2] = -nz;
  };
  const update = (open: number) => {
    const layout = paperLayout(open, maxSpan, anchored);
    const { span, xL, xR, rL, rR } = layout;
    const rolledL = anchored ? (PAPER_LENGTH - maxSpan) / 2 : (PAPER_LENGTH - span) / 2;
    for (let i = 0; i <= grid.segments; i++) {
      const s = (i / grid.segments) * PAPER_LENGTH, base = i * row;
      if (s < rolledL || s > rolledL + span) {
        const left = s < rolledL;
        const t = left ? theta(rL, rolledL - s) : theta(rR, s - rolledL - span);
        const r = (left ? rL : rR) - B * t, sin = Math.sin(t), cos = Math.cos(t);
        const x = left ? xL - r * sin : xR + r * sin, z = r * cos, nx = left ? -sin : sin;
        for (let j = 0; j < row; j++) put(base + j, x, ys[j], z, nx, 0, cos);
        continue;
      }
      const u = s - rolledL, f = u / span, w = Math.sin(Math.PI * f) ** 2, dw = (Math.PI / span) * Math.sin(2 * Math.PI * f);
      const z0 = rL + (rR - rL) * f - 0.004 * w * open, dz0 = (rR - rL) / span - 0.004 * dw * open;
      for (let j = 0; j < row; j++) {
        const k = base + j;
        const dzdu = dz0 + dw * cockle[k] + w * cockleDs[k], dzdy = w * cockleDy[k];
        const n = 1 / Math.sqrt(dzdu * dzdu + dzdy * dzdy + 1);
        put(k, xL + u, ys[j], z0 + w * cockle[k], -dzdu * n, -dzdy * n, n);
      }
    }
    return layout;
  };
  return { positions, normals, backNormals, update };
}

export function paperUV(grid: PaperGrid) {
  const uv = new Float32Array((grid.segments + 1) * (grid.rows + 1) * 2);
  for (let i = 0, k = 0; i <= grid.segments; i++) for (let j = 0; j <= grid.rows; j++) { uv[k++] = i / grid.segments; uv[k++] = j / grid.rows; }
  return uv;
}

export function paperIndex(grid: PaperGrid, flip: boolean) {
  const index: number[] = [];
  const row = grid.rows + 1;
  for (let i = 0; i < grid.segments; i++) {
    for (let j = 0; j < grid.rows; j++) {
      const a = i * row + j, b = (i + 1) * row + j, c = i * row + j + 1, d = (i + 1) * row + j + 1;
      if (flip) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c);
    }
  }
  return index;
}

// Ինչ է անում այս ֆայլը. հաշվում է մագաղաթի թղթի 3D ձևը տվյալ բացվածության համար։ Կանչում է scroll.ts-ը (նկարների գեներատոր)։
