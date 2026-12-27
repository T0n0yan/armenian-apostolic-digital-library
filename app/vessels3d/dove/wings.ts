import { Group, Vector3 } from "three";
import { feather } from "./geometry";
import type { Kit } from "./kit";
import { bodyZ, surfaceY } from "./shape";
import { smooth } from "./util";

/** Թևերը՝ առանձին փետուրներից։ */
export function addWings(kit: Kit) {
  const { model, add, quillMat } = kit;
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
}

/** Պոչը և գոտկատեղի փետուրները։ */
export function addTail(kit: Kit) {
  const { model, add, quillMat } = kit;
  const tail = new Group();
  model.add(tail);
  const tailRoot = new Vector3(-14, 72.8, 0);
  const tdir = new Vector3(-1, 0.36, 0).normalize(), tnorm = new Vector3(0.36, 1, 0).normalize(); // ~20° դեպի վեր
  const E2 = new Vector3(0, 0, 1), TN = 11;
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
}

// Ինչ է անում այս ֆայլը. թևերն ու պոչը. օգտագործում է aghavni.ts-ը։
