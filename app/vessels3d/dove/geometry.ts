import { BufferAttribute, BufferGeometry, Shape, Vector2, Vector3 } from "three";
import { TAU } from "./util";

// ---------- Երկրաչափություն ----------
export function finish(pos: number[], uv: number[], index: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** Կարի (u=0 և u=1) նորմալները՝ միջինացված, որ գիծ չերևա։ */
export function weldSeam(g: BufferGeometry, cols: number, rows: number) {
  const n = g.attributes.normal as BufferAttribute;
  for (let j = 0; j < rows; j++) {
    const a = j * (cols + 1), b = a + cols;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
}
/** Եթե vertex-ի նորմալը ակնկալվածի հակառակն է, եռանկյունների կողմը շրջվում է։ */
export function orient(g: BufferGeometry, vertex: number, expected: Vector3) {
  const n = g.attributes.normal as BufferAttribute;
  if (n.getX(vertex) * expected.x + n.getY(vertex) * expected.y + n.getZ(vertex) * expected.z >= 0) return g;
  const idx = g.index!;
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); }
  g.computeVertexNormals();
  return g;
}
/** Պտտման մարմին [շառավիղ, բարձրություն] կետերից. mod-ը փոխում է շառավիղը ըստ անկյան (տերևներ, ակոսներ)։ */
export function lathe(prof: number[][], segs = 128, mod?: (a: number, y: number, t: number) => number, phase = 0) {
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
export function tube(path: Vector3[], radius: (s: number) => number, radial = 14) {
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
export function feather(at: (s: number, a: number) => Vector3, normal: (s: number) => Vector3, thick: number, NS = 22, NR = 14, point = 0.5) {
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
export function rope(R: number, r: number, y: number, twists: number, segs = 360, radial = 10) {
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
export function floralCross() {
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

// Ինչ է անում այս ֆայլը. երկրաչափական մասերը (պտտման մարմին, խողովակ, փետուր, պարան, խաչ). օգտագործում է aghavni.ts-ը։
