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

/** Լրացնում է դիրքերը (x՝ երկարությամբ, y՝ բարձրությամբ, z՝ դեպի դիտողը)։ */
export function fillPaper(positions: Float32Array, grid: PaperGrid, open: number, maxSpan: number, anchored: boolean, height: number) {
  const layout = paperLayout(open, maxSpan, anchored);
  const { span, xL, xR, rL, rR } = layout;
  const rolledL = anchored ? (PAPER_LENGTH - maxSpan) / 2 : (PAPER_LENGTH - span) / 2;
  const half = height / 2;
  let k = 0;
  for (let i = 0; i <= grid.segments; i++) {
    const s = (i / grid.segments) * PAPER_LENGTH;
    for (let j = 0; j <= grid.rows; j++) {
      const y = -half + (height * j) / grid.rows;
      let x: number, z: number;
      if (s < rolledL) {
        const t = theta(rL, rolledL - s), r = rL - B * t;
        x = xL - r * Math.sin(t); z = r * Math.cos(t);
      } else if (s > rolledL + span) {
        const t = theta(rR, s - rolledL - span), r = rR - B * t;
        x = xR + r * Math.sin(t); z = r * Math.cos(t);
      } else {
        const u = s - rolledL, f = u / span, w = Math.sin(Math.PI * f) ** 2;
        // կաշվի ալիքավորություն (cockling) և եզրերի թեթև ոլորում, ծայրերում զրո
        const cockle = 0.0024 * w * (noise2(s * 14, y * 16) - 0.5) + 0.0009 * w * (noise2(s * 40 + 7, y * 45) - 0.5);
        const curl = 0.005 * w * Math.pow(Math.abs(y) / half, 4);
        x = xL + u; z = rL + (rR - rL) * f - 0.004 * w * open + cockle + curl;
      }
      positions[k++] = x; positions[k++] = y; positions[k++] = z;
    }
  }
  return layout;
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

// Ինչ է անում այս ֆայլը. հաշվում է մագաղաթի թղթի 3D ձևը տվյալ բացվածության համար։ Կանչում է scroll.ts-ը։
