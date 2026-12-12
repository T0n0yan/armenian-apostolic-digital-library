// Մասնատուփ «Սուրբ Էջմիածին» (masnatup2)՝ տիրոջ տված 4 նկարից (վերև, ներքև, առջև, հետև)։
// Ձևը՝ վերևի նկարի եզրագծից (ուղղանկյուն՝ անկյուններում կլոր ելուստներով), բարձրությունները՝ առջևի նկարից։
// Կափարիչի դեմքը (Գառը խաչով, «ՍՈՒՐԲ ԷՋՄԻԱԾԻՆ» գրությունը, պսակ, օղակներ)՝ ռելիեֆով։ Տակը՝ խաչ և շուշանազարդ եզր, 4 գնդաձև ոտք։
// Բացելիս՝ նախ առջևի փականքն է բարձրանում, հետո կափարիչը (հետևի երկար ծխնու շուրջը)։ Տվյալները՝ scripts/vessels3d/masnatup2.py։
import {
  BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, FrontSide, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, Vector2, type Material, type MeshStandardMaterialParameters, type Texture,
} from "three";
import DATA from "./masnatup2.json";

type Ctx = {
  root: Group;
  height: number;
  loadTexture: (url: string) => Promise<Texture>;
  photoMaterial: (map: Texture, extra?: Partial<MeshStandardMaterialParameters>) => MeshStandardMaterial;
  track: (item: { dispose: () => void }) => void;
  tick: ((t: number, dt: number) => void)[];
  goldMetal: () => MeshStandardMaterial;
  shadow: (radius: number) => Mesh;
};

/** Լայնությունը՝ 100 միավոր։ */
const W = 100;
const D = DATA.dims.depth * W, LID = DATA.dims.lid * W, BODY = DATA.dims.body * W, FEET = DATA.dims.feet * W;
/** Առջևի նկարի պիքսելը՝ միավորով։ */
const PX = W / DATA.front.w;

type Kind = "front" | "back" | "side";

/** Եզրագծի կետերը (x, z)՝ առջևը +z։ */
const OUTLINE = DATA.top.outline.map(([x, y]) => new Vector2(x * W, y * W));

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
/** Եզրագծի հատվածի տեսակը (առջև/հետև՝ ուղիղ մասը, մնացածը՝ կողք)։ */
function segKind(i: number): Kind {
  const n = OUTLINE.length, a = OUTLINE[i], b = OUTLINE[(i + 1) % n];
  const mid = a.clone().add(b).multiplyScalar(0.5);
  let nx = b.y - a.y, nz = -(b.x - a.x);
  const len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
  if (nx * mid.x + nz * mid.y < 0) { nx = -nx; nz = -nz; }
  return nz > 0.7 && Math.abs(mid.x) <= FRONT_X ? "front" : nz < -0.7 && Math.abs(mid.x) <= BACK_X ? "back" : "side";
}
const KINDS = OUTLINE.map((_, i) => segKind(i));
/** Առջևի նկարի ուղիղ մասի եզրը (u), ներսում՝ առանց դրսի շրջանակի և գամերի։ */
const U_EDGE = Math.min(0.5 + FRONT_X / W, 0.88);
/**
 * Կողքի կետերի u. առջևի նկարը հայելային «շարունակվում է» առջևի եզրից (ինչպես արտացոլանք),
 * հասնում է մեջտեղին և նորից հետ (ping-pong). ամբողջ կողքը սիմետրիկ է իր մեջտեղի նկատմամբ,
 * այնպես որ զարդանախշը և գոտիները երկու ծայրում էլ կոկիկ միանում են։
 */
const SIDE_U: number[] = (() => {
  const n = OUTLINE.length, u = new Array<number>(n + 1).fill(0.5);
  const P = U_EDGE - 0.5;
  const pp = (s: number) => { const m = s % (2 * P); return m <= P ? m : 2 * P - m; };
  for (let i = 0; i < n; i++) {
    if (KINDS[i] !== "side" || KINDS[(i - 1 + n) % n] === "side") continue; // կողքի շարքի սկիզբ
    let j = i, L = 0;
    const lens: number[] = [];
    while (KINDS[j % n] === "side" && lens.length < n) { const d = OUTLINE[j % n].distanceTo(OUTLINE[(j + 1) % n]) / W; lens.push(d); L += d; j++; }
    let d = 0;
    for (let k = 0; k <= lens.length; k++) {
      const dd = Math.min(d, L - d);
      u[(i + k) % n] = U_EDGE - pp(dd);
      if (k < lens.length) d += lens[k];
    }
  }
  return u;
})();

/**
 * Պատեր եզրագծի երկայնքով y0…y1 բարձրության միջև։ Առջևի և հետևի ուղիղ մասը՝ իրենց նկարներով (u = x),
 * մնացածը (կլոր անկյուններ, նեղ կողմեր)՝ կողքի շերտով (նույն հորիզոնական գոտիները, u = եզրագծի երկարություն)։
 * v(t)՝ նկարի տողը ըստ բարձրության (t = 0 ներքև, 1 վերև)։
 */
function walls(y0: number, y1: number, v: Record<Kind, (t: number) => number>, scale = 1) {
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
    const ua = kind === "front" ? a.x / scale / W + 0.5 : kind === "back" ? 0.5 - a.x / scale / W : SIDE_U[i];
    const ub = kind === "front" ? b.x / scale / W + 0.5 : kind === "back" ? 0.5 - b.x / scale / W : SIDE_U[(i + 1) % n];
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
function flat(y: number, scale: number, up: boolean, uvOf: (x: number, z: number) => [number, number]) {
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

export async function buildReliquary2(ctx: Ctx) {
  const T = await Promise.all([DATA.top.tex, DATA.top.relief, DATA.bottom.tex, DATA.bottom.relief, DATA.front.tex, DATA.back.tex, DATA.front.flap.tex].map((u) => ctx.loadTexture(u)));
  const [topTex, topRelief, bottomTex, bottomRelief, frontTex, backTex, flapTex] = T;
  topRelief.colorSpace = ""; bottomRelief.colorSpace = "";
  const own = <M extends { dispose: () => void }>(m: M) => { ctx.track(m); return m; };
  const add = (g: BufferGeometry, m: Material | Material[], parent: Group) => { ctx.track(g); const mesh = new Mesh(g, m); parent.add(mesh); return mesh; };

  const look = { metalness: 0.55, roughness: 0.42, envMapIntensity: 0.6, bumpScale: 1.2 };
  const mats: Record<Kind, MeshStandardMaterial> = {
    front: ctx.photoMaterial(frontTex, look), back: ctx.photoMaterial(backTex, look), side: ctx.photoMaterial(frontTex, look),
  };
  const silver = own(new MeshStandardMaterial({ color: 0xa9a49a, metalness: 0.9, roughness: 0.36, envMapIntensity: 0.85 }));
  const inside = own(new MeshStandardMaterial({ color: 0x8d6a35, metalness: 0.85, roughness: 0.45, envMapIntensity: 0.7, side: DoubleSide }));

  const k = (ctx.height * 1.55) / W;
  const model = new Group();
  model.scale.setScalar(k);
  ctx.root.add(model);
  const base = new Group();
  model.add(base);
  const top = FEET + BODY;

  // Մարմին։
  const fs = DATA.front.split, bs = DATA.back.split;
  for (const { kind, geo } of walls(FEET, top, { front: (t) => t * (1 - fs), back: (t) => t * (1 - bs), side: (t) => t * (1 - fs) })) add(geo, mats[kind], base);
  // ներսը՝ ոսկեզօծ, հատակ
  for (const { geo } of walls(FEET + 1.5, top, { front: () => 0, back: () => 0, side: () => 0 }, 0.95)) add(geo, inside, base);
  add(flat(FEET + 1.5, 0.95, true, () => [0, 0]), inside, base);
  // եզրի «շուրթ» (պատի հաստությունը)
  const rim = new Shape(OUTLINE.map((p) => new Vector2(p.x, -p.y)));
  rim.holes.push(new Shape(OUTLINE.map((p) => new Vector2(p.x * 0.95, -p.y * 0.95)).reverse()));
  const rimGeo = new ShapeGeometry(rim, 1); rimGeo.rotateX(-Math.PI / 2); rimGeo.translate(0, top, 0);
  add(rimGeo, silver, base);
  // տակը (խաչ, շուշանազարդ եզր)՝ ներքև նայող
  const bAspect = DATA.bottom.h / DATA.bottom.w;
  const bottomMat = ctx.photoMaterial(bottomTex, { ...look, bumpMap: bottomRelief, bumpScale: 2, side: DoubleSide });
  add(flat(FEET, 1, false, (x, z) => [0.5 - x / W, 1 - (z / W / bAspect + 0.5)]), bottomMat, base);
  // գնդաձև ոտքեր՝ անկյուններում (տակի նկարի գնդիկների տեղերում)
  const footGeo = own(new SphereGeometry(FEET * 0.75, 24, 16));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const f = new Mesh(footGeo, silver);
    f.position.set(sx * W * 0.42, FEET * 0.75, sz * (D / 2 - W * 0.07));
    base.add(f);
  }

  // Կափարիչ՝ ծխնին հետևում։
  const backZ = Math.min(...OUTLINE.map((p) => p.y)), frontZ = Math.max(...OUTLINE.filter((p) => Math.abs(p.x) < W * 0.1).map((p) => p.y));
  const hinge = new Group();
  hinge.position.set(0, top, backZ);
  model.add(hinge);
  const lid = new Group();
  lid.position.set(0, -top, -backZ);
  hinge.add(lid);
  for (const { kind, geo } of walls(top, top + LID, { front: (t) => 1 - fs * (1 - t), back: (t) => 1 - bs * (1 - t), side: (t) => 1 - fs * (1 - t) })) add(geo, mats[kind], lid);
  add(flat(top + 0.4, 0.97, false, () => [0, 0]), inside, lid);
  // դեմքը՝ Գառը, գրությունը, պսակը՝ ռելիեֆով (եզրագծից դուրսը՝ թափանցիկ)
  const faceGeo = own(new PlaneGeometry(W, D, 260, Math.round(260 * D / W)));
  faceGeo.rotateX(-Math.PI / 2);
  const face = new Mesh(faceGeo, own(new MeshStandardMaterial({
    map: topTex, alphaTest: 0.5, displacementMap: topRelief, displacementScale: 1.4, displacementBias: -0.7, bumpMap: topRelief, bumpScale: 1.2,
    metalness: 0.6, roughness: 0.4, envMapIntensity: 0.65, side: FrontSide,
  })));
  face.position.y = top + LID;
  lid.add(face);
  // հետևի երկար ծխնի (օղակներով)
  const knuckle = own(new CylinderGeometry(1.4, 1.4, 6.6, 18));
  for (let i = 0; i < 8; i++) {
    const c = new Mesh(knuckle, silver);
    c.rotation.z = Math.PI / 2;
    c.position.set(-W * 0.28 + i * 7.1 + 3.3, top, backZ - 0.9);
    model.add(c);
  }

  // Առջևի փականք՝ ծխնի (կափարիչի վրա) և կախված թիթեղ։ Թիթեղը՝ նկարից կտրված (սրածայր, գնդիկով)։
  const [fx0, fy0, fx1, fy1] = DATA.front.flap.box;
  const flapW = (fx1 - fx0) * PX, flapH = (fy1 - fy0) * PX;
  const seamRow = DATA.front.origin[1] + fs * DATA.front.h; // կափարիչի/մարմնի սահմանը՝ նկարում
  const flapPivot = new Group();
  flapPivot.position.set(0, top + 0.5, frontZ + 1.2);
  lid.add(flapPivot);
  const flapGeo = own(new PlaneGeometry(flapW, flapH));
  const flapMat = own(new MeshStandardMaterial({ map: flapTex, alphaTest: 0.5, metalness: 0.7, roughness: 0.35, envMapIntensity: 0.8, side: DoubleSide, bumpMap: flapTex, bumpScale: 1.5 }));
  const flapMesh = new Mesh(flapGeo, flapMat);
  const cx = (fx0 + fx1) / 2 - (DATA.front.origin[0] + DATA.front.w / 2), cy = (fy0 + fy1) / 2 - seamRow;
  flapMesh.position.set(cx * PX, -cy * PX - 0.5, 0.2);
  flapPivot.add(flapMesh);
  const pin = own(new CylinderGeometry(1.2, 1.2, 15, 18));
  for (const [x, len] of [[-6.2, 4.4], [0, 4.4], [6.2, 4.4]]) {
    const c = new Mesh(pin, silver);
    c.scale.y = len / 15;
    c.rotation.z = Math.PI / 2;
    c.position.set(x, 0, 0);
    flapPivot.add(c);
  }

  model.add(ctx.shadow(W * 0.75));

  // Բացել/փակել. 0…1՝ փականքը բարձրանում է, 1…2՝ կափարիչը բացվում է. փակելիս՝ հակառակը։
  let open = false, progress = 0;
  const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
  ctx.tick.push((_t, dt) => {
    const goal = open ? 2 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 1.3);
    flapPivot.rotation.x = -2.3 * ease(progress);
    hinge.rotation.x = -1.75 * ease(progress - 1);
  });
  return { toggle: () => { open = !open; return open; }, maxR: (W / 2) * k, topY: (top + LID + 2) * k };
}
