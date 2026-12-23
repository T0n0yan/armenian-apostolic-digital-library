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
export const SPHERE = { y: 41.5, r: 9.5 };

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
export function rayToSurface(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) {
  let r = 0, prev = 0, f = sdf(ox, oy, oz);
  if (f >= 0) return 0;
  while (f < 0 && r < 80) { prev = r; r += Math.max(0.12, -f * 0.85); f = sdf(ox + dx * r, oy + dy * r, oz + dz * r); }
  let lo = prev, hi = r;
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (sdf(ox + dx * m, oy + dy * m, oz + dz * m) < 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const bodyZ = (x: number, y: number) => rayToSurface(x, y, 0, 0, 0, 1);
/** Մակերեսի բարձրությունը (x, z) կետում՝ վերևից։ */
export function surfaceY(x: number, z: number) {
  let y = 110;
  // որքան հեռու է մակերեսը, այնքան մեծ քայլ (0.25-ի պատիկ, որ արդյունքը նույնը լինի)
  for (let d = sdf(x, y, z); y > 40 && d > 0; d = sdf(x, y, z)) y = Math.max(40, y - 0.25 * Math.max(1, Math.floor(d * 1.2)));
  let lo = y, hi = y + 0.25;
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (sdf(x, m, z) < 0) lo = m; else hi = m; }
  return lo;
}

// Ինչ է անում այս ֆայլը. մարմնի ձևի հաշվարկը. որտեղ է մակերեսը. օգտագործում է aghavni.ts-ը։
