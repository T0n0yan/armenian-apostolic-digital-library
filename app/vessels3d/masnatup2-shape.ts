import { BufferAttribute, BufferGeometry, Shape, ShapeGeometry, Vector2 } from "three";
import DATA from "./masnatup2.json";

/** Լայնությունը՝ 100 միավոր։ */
export const W = 100;
export const D = DATA.dims.depth * W, LID = DATA.dims.lid * W, BODY = DATA.dims.body * W, FEET = DATA.dims.feet * W;
/** Առջևի նկարի պիքսելը՝ միավորով։ */
export const PX = W / DATA.front.w;

export type Kind = "front" | "back" | "side";

/** Եզրագծի կետերը (x, z)՝ առջևը +z։ */
export const OUTLINE = DATA.top.outline.map(([x, y]) => new Vector2(x * W, y * W));

function geometry(pos: number[], uv: number[], index: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Առջևի/հետևի ուղիղ եզրի կես երկարությունը (որտեղից սկսվում են անկյունների կլոր ելուստները)։ */
function flatHalf(sign: 1 | -1) {
  const pts = OUTLINE.filter((p) => Math.sign(p.y) === sign);
  const c = pts.reduce((b, p) => (Math.abs(p.x) < Math.abs(b.x) ? p : b), pts[0]);
  return Math.max(...pts.filter((p) => Math.abs(p.y - c.y) < W * 0.012).map((p) => Math.abs(p.x)));
}
const FRONT_X = flatHalf(1), BACK_X = flatHalf(-1);
/** Եզրագծի կուտակային երկարությունը (կողքերի շերտը առանց կարի կրկնելու համար)։ */
const ARC: number[] = [0];
for (let i = 1; i <= OUTLINE.length; i++) ARC.push(ARC[i - 1] + OUTLINE[i - 1].distanceTo(OUTLINE[i % OUTLINE.length]));
/** Եզրագծի հատվածի տեսակը (այժմ միայն ներքին բաժանման համար. բոլորը նույն գոտին են)։ */
function segKind(i: number): Kind {
  const n = OUTLINE.length, a = OUTLINE[i], b = OUTLINE[(i + 1) % n];
  const mid = a.clone().add(b).multiplyScalar(0.5);
  let nz = -(b.x - a.x);
  const nx = b.y - a.y, len = Math.hypot(nx, nz) || 1; nz /= len;
  if ((nx / len) * mid.x + nz * mid.y < 0) nz = -nz;
  return nz > 0.7 && Math.abs(mid.x) <= FRONT_X ? "front" : nz < -0.7 && Math.abs(mid.x) <= BACK_X ? "back" : "side";
}
const KINDS = OUTLINE.map((_, i) => segKind(i));
/**
 * Պատի u՝ ՄԵԿ անընդհատ գոտի ամբողջ տուփի շուրջը։ Սկիզբը՝ առջևի մեջտեղը (կենտրոնական շուշան), այնտեղից
 * եզրագծի երկարությամբ հայելային կրկնություն (ping-pong). կես պարագիծը՝ ամբողջ թվով կես-կրկնություններ,
 * ուստի հետևի մեջտեղն էլ է շուշան, իսկ ձախն ու աջը իրար հայելի են։
 */
const WALL_U: number[] = (() => {
  const n = OUTLINE.length;
  let i0 = 0;
  OUTLINE.forEach((p, i) => { const q = OUTLINE[i0]; if (p.y > 0 && Math.abs(p.x) < Math.abs(q.x) + (q.y > 0 ? 0 : 1e9)) i0 = i; });
  const per = ARC[n], ph = per / 2 / Math.max(1, Math.round(per / 2 / DATA.wall.tileUnits));
  const u = new Array<number>(n);
  for (let k = 0; k < n; k++) {
    const i = (i0 + k) % n, sArc = ((ARC[i] - ARC[i0]) + per) % per, x = (sArc / ph) % 2;
    u[i] = x <= 1 ? x : 2 - x;
  }
  return u;
})();

/**
 * Պատեր եզրագծի երկայնքով y0…y1 բարձրության միջև։ Առջևի և հետևի ուղիղ մասը՝ իրենց նկարներով (u = x),
 * մնացածը (կլոր անկյուններ, նեղ կողմեր)՝ կողքի շերտով (նույն հորիզոնական գոտիները, u = եզրագծի երկարություն)։
 * v(t)՝ նկարի տողը ըստ բարձրության (t = 0 ներքև, 1 վերև)։
 */
export function walls(y0: number, y1: number, v: Record<Kind, (t: number) => number>, scale = 1) {
  const parts: Record<Kind, { pos: number[]; uv: number[]; index: number[] }> = {
    front: { pos: [], uv: [], index: [] }, back: { pos: [], uv: [], index: [] }, side: { pos: [], uv: [], index: [] },
  };
  const n = OUTLINE.length;
  for (let i = 0; i < n; i++) {
    const a = OUTLINE[i].clone().multiplyScalar(scale), b = OUTLINE[(i + 1) % n].clone().multiplyScalar(scale);
    const mid = OUTLINE[i].clone().add(OUTLINE[(i + 1) % n]).multiplyScalar(0.5);
    let nx = b.y - a.y, nz = -(b.x - a.x);
    const len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
    if (nx * mid.x + nz * mid.y < 0) { nx = -nx; nz = -nz; }
    const kind = KINDS[i];
    const P = parts[kind], base = P.pos.length / 3;
    const ua = WALL_U[i];
    let ub = WALL_U[(i + 1) % n];
    // հայելու գագաթը հատվածի ներսում՝ չշրջել ամբողջ նկարը (մոտավոր, հատվածները կարճ են)
    if (Math.abs(ub - ua) > 0.5) ub = ua;
    for (const [p, u, t] of [[a, ua, 0], [b, ub, 0], [b, ub, 1], [a, ua, 1]] as [Vector2, number, number][]) {
      P.pos.push(p.x, t ? y1 : y0, p.y);
      P.uv.push(u, v[kind](t));
    }
    const outward = (b.x - a.x) * nz - (b.y - a.y) * nx > 0;
    if (outward) P.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else P.index.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  return (Object.keys(parts) as Kind[]).map((k) => ({ kind: k, geo: geometry(parts[k].pos, parts[k].uv, parts[k].index) }));
}

/** Հարթ եզրագծային մակերես (ներքևը, կափարիչի ներսը)՝ y բարձրության վրա։ */
export function flat(y: number, scale: number, up: boolean, uvOf: (x: number, z: number) => [number, number]) {
  // վերև նայող՝ shape (x, -z) և պտույտ -90°, ներքև նայող՝ shape (x, z) և պտույտ +90° (ShapeGeometry-ն միշտ նայում է +z)
  const shape = new Shape(OUTLINE.map((p) => new Vector2(p.x * scale, (up ? -p.y : p.y) * scale)));
  const g = new ShapeGeometry(shape, 1);
  g.rotateX(up ? -Math.PI / 2 : Math.PI / 2);
  g.translate(0, y, 0);
  const p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, ...uvOf(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

// Ինչ է անում այս ֆայլը. մասնատուփի եզրագիծը և պատերի երկրաչափությունը. օգտագործում է masnatup2.ts-ը։
