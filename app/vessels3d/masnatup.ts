// Մասնատուփ՝ ուղղանկյուն տուփ գմբեթավոր կափարիչով (տիրոջ որոշում, 2026-12-12)։
// Նեղ կողմերը՝ միայն խաչ (masnatup-narrow.webp), լայն կողմերը՝ խաչ և վազեր (masnatup-wide.webp)։
// Գմբեթի նիստերը նույնպես. նեղերը՝ խաչ, լայները՝ զարդանախշերով։ Գագաթի խաչը լայն կողմին զուգահեռ է։
// Ոտքերի, փականքի և խաչի եզրագծերը՝ առաջին նկարից (masnatup.json, scripts/vessels3d/masnatup.py)։
import {
  BackSide, BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  Shape, SphereGeometry, Vector2, type Material, type MeshStandardMaterialParameters, type Texture,
} from "three";
import DATA from "./masnatup.json";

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

const { ground: GROUND, crop: CROP, v1: V1 } = DATA;
/** Մարմնի բարձրությունը 100 միավոր է. առաջին նկարում այն 87 պիքսել էր։ */
const F = 100 / 87;
/** Կես լայնություն (լայն կողմ) և կես խորություն (նեղ կողմ)՝ նիստերի նկարների համամասնությամբ (676×345 և 356×336)։ */
const A = 98, B = 53;
const Y = { foot: 31, plinth: 43, strip: 46, body: 146, band: 153, frieze: 166 };
const DOME_H = 78;
/** Կափարիչի բացվելու անկյունը (ռադիան)։ */
const OPEN_ANGLE = 1.9;

const uvOf = (x: number, y: number): [number, number] => [(x - CROP[0]) / (CROP[2] - CROP[0]), 1 - (y - CROP[1]) / (CROP[3] - CROP[1])];

/** Ուղղանկյան 4 կողերը՝ ձախից աջ, ինչպես երևում է դրսից. առջև (լայն), աջ (նեղ), հետև (լայն), ձախ (նեղ)։ */
function edges(a: number, b: number) {
  const fl = [-a, b], fr = [a, b], br = [a, -b], bl = [-a, -b];
  return [[fl, fr], [fr, br], [br, bl], [bl, fl]];
}

function finish(pos: number[], uv: number[], index: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Մեկ կողի շերտ՝ տողերով (ամեն տողում՝ [y, s, v]), s՝ ուղղանկյան փոքրացումը։ */
function strip(edge: number, a: number, b: number, rows: number[][]) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (const [y, s, v] of rows) {
    const [p, q] = edges(a * s, b * s)[edge];
    pos.push(p[0], y, p[1], q[0], y, q[1]);
    uv.push(0, v, 1, v);
  }
  for (let r = 0; r < rows.length - 1; r++) {
    const i = r * 2;
    index.push(i, i + 1, i + 3, i, i + 3, i + 2);
  }
  return finish(pos, uv, index);
}

/** Ուղիղ պատ (ներքևից վերև), ամբողջ նկարը՝ նիստի վրա։ */
const wall = (edge: number, a: number, b: number, y0: number, y1: number) => strip(edge, a, b, [[y0, 1, 0], [y1, 1, 1]]);

/** Հորիզոնական օղակ երկու ուղղանկյան միջև (ներքինը՝ 0, եթե լրիվ հարթություն)։ */
function ring(oa: number, ob: number, ia: number, ib: number, y: number, up: boolean) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const o = edges(oa, ob), i = edges(ia, ib);
  for (let e = 0; e < 4; e++) {
    const base = pos.length / 3;
    const [P, Q] = o[e], [p, q] = i[e];
    for (const c of [P, Q, q, p]) { pos.push(c[0], y, c[1]); uv.push(0.5, 0.5); }
    if (up) index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else index.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  return finish(pos, uv, index);
}

/** Եզրագծից ծավալային կտոր (առաջին նկարի կոորդինատներով)։ mirrorAt՝ աջ կեսի UV-ն ձախից։ */
function extruded(outline: number[][], cx: number, depth: number, mirrorAt?: number) {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x - cx, GROUND - y)));
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: Math.min(1, depth * 0.2), bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  const p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) + cx;
    if (mirrorAt !== undefined && x > mirrorAt) x = 2 * mirrorAt - x;
    uv.setXY(i, ...uvOf(x, GROUND - p.getY(i)));
  }
  g.computeVertexNormals();
  return g;
}

export async function buildReliquary(ctx: Ctx) {
  const [wideTex, narrowTex, oldTex] = await Promise.all([
    ctx.loadTexture("/vessels/masnatup-wide.webp"), ctx.loadTexture("/vessels/masnatup-narrow.webp"), ctx.loadTexture(DATA.tex),
  ]);
  const add = (geometry: BufferGeometry, material: Material | Material[], parent: Group) => {
    ctx.track(geometry);
    const mesh = new Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  };
  const own = <T extends { dispose: () => void }>(m: T) => { ctx.track(m); return m; };

  // Գմբեթի տողերը՝ առաջին նկարի եզրագծից (բարձրությունը և փոքրացումը նորմալացված)։
  const prof = DATA.profile;
  const h0 = prof[0][0], h1 = prof[prof.length - 1][0], s0 = prof[0][1];
  const domeRows = prof.map(([h, s]) => [Y.frieze + ((h - h0) / (h1 - h0)) * DOME_H, s / s0, (h - h0) / (h1 - h0)]);
  const domeTop = Y.frieze + DOME_H;
  const ballR = 8;
  const crossLow = Math.min(...DATA.cross.map((p) => GROUND - p[1]));
  const crossHigh = Math.max(...DATA.cross.map((p) => GROUND - p[1]));
  const crossBase = domeTop + ballR * 1.6;
  const CF = F * 0.8; // գագաթի խաչը՝ մի քիչ փոքր, ինչպես նոր նկարներում
  const top = crossBase + (crossHigh - crossLow) * CF;
  const k = ctx.height / top;

  const model = new Group();
  model.scale.setScalar(k);
  ctx.root.add(model);

  const look = { metalness: 0.35, roughness: 0.5, envMapIntensity: 0.55, bumpScale: 1.6 };
  const wide = ctx.photoMaterial(wideTex, look);
  const narrow = ctx.photoMaterial(narrowTex, look);
  const domeLook = { ...look, envMapIntensity: 0.4, color: 0xd2d2d2 };
  const wideDome = ctx.photoMaterial(wideTex, domeLook);
  const narrowDome = ctx.photoMaterial(narrowTex, domeLook);
  const plain = own(new MeshStandardMaterial({ color: 0x8f8a80, metalness: 0.75, roughness: 0.42, envMapIntensity: 0.6, side: DoubleSide }));
  const silver = own(new MeshStandardMaterial({ color: 0xbdb8ae, metalness: 0.9, roughness: 0.34, envMapIntensity: 0.9 }));
  // Փականքը՝ ավելի մուգ, որ ծավալը երևա (նկարում հարթ է)։
  const dull = own(new MeshStandardMaterial({ color: 0x8e887d, metalness: 0.85, roughness: 0.45, envMapIntensity: 0.7 }));
  const gold = ctx.goldMetal();
  // Ներսը ոսկեզօծ է։
  const goldInside = own(new MeshStandardMaterial({ color: 0xb08a4a, metalness: 0.9, roughness: 0.38, envMapIntensity: 0.9, side: BackSide }));
  const goldFlat = own(new MeshStandardMaterial({ color: 0xb08a4a, metalness: 0.9, roughness: 0.38, envMapIntensity: 0.9, side: DoubleSide }));
  const faceMat = (edge: number, dome = false) => (edge % 2 === 0 ? (dome ? wideDome : wide) : (dome ? narrowDome : narrow));

  // Հիմք. պատվանդան, ոսկե շերտ, պատեր (նկարներով), ոսկե գոտի։
  const base = new Group();
  model.add(base);
  const box = (a: number, b: number, y0: number, y1: number, material: Material, parent: Group, inside = false) => {
    for (let e = 0; e < 4; e++) {
      const g = wall(e, a, b, y0, y1);
      add(g, material, parent);
      if (inside) add(g, goldInside, parent);
    }
  };
  box(A + 4, B + 4, Y.foot, Y.plinth, plain, base);
  add(ring(A + 4, B + 4, 0, 0, Y.foot, false), plain, base);
  add(ring(A + 4, B + 4, A + 2.5, B + 2.5, Y.plinth, true), plain, base);
  box(A + 2.5, B + 2.5, Y.plinth, Y.strip, gold, base);
  add(ring(A + 2.5, B + 2.5, A, B, Y.strip, true), gold, base);
  for (let e = 0; e < 4; e++) {
    const g = wall(e, A, B, Y.strip, Y.body);
    add(g, faceMat(e), base);
    add(g, goldInside, base);
  }
  add(ring(A + 1.5, B + 1.5, A, B, Y.body, false), gold, base);
  box(A + 1.5, B + 1.5, Y.body, Y.band, gold, base, true);
  add(ring(A + 1.5, B + 1.5, A - 3, B - 3, Y.band, true), goldFlat, base);
  add(ring(A - 0.5, B - 0.5, 0, 0, Y.strip + 3, true), goldFlat, base); // ներքին հատակ

  // Ոտքեր՝ անկյուններում, անկյունագծով դեպի դուրս։
  const footGeo = own(extruded(DATA.foot, 78.2, 9, 78.2));
  const footMat = [ctx.photoMaterial(oldTex, { metalness: 0.3, roughness: 0.6, envMapIntensity: 0.35, bumpScale: 1.2, color: 0x8c8c8c }), plain];
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    const foot = new Mesh(footGeo, footMat);
    foot.scale.setScalar(F);
    foot.position.set(sx * (A - 4), 0, sz * (B - 4));
    foot.rotation.y = Math.atan2(sx, sz);
    base.add(foot);
  }

  // Կափարիչ՝ ծխնին հետևի լայն կողմում։
  const hinge = new Group();
  hinge.position.set(0, Y.band, -(B + 3));
  model.add(hinge);
  const lid = new Group();
  lid.position.set(0, -Y.band, B + 3);
  hinge.add(lid);
  box(A + 3, B + 3, Y.band, Y.frieze, plain, lid, true);
  add(ring(A + 3, B + 3, A - 3, B - 3, Y.band, false), goldFlat, lid);
  add(ring(A + 3, B + 3, A + 2, B + 2, Y.frieze, true), plain, lid);
  for (let e = 0; e < 4; e++) {
    const g = strip(e, A + 2, B + 2, domeRows);
    add(g, faceMat(e, true), lid);
    add(g, goldInside, lid);
  }
  const last = domeRows[domeRows.length - 1][1];
  add(ring((A + 2) * last, (B + 2) * last, 0, 0, domeTop, true), plain, lid);

  // Փականք՝ առջևի լայն կողմի մեջտեղում, զարդագոտուց կախված։
  const haspTop = Math.min(...DATA.hasp.map((p) => p[1]));
  const hasp = add(extruded(DATA.hasp, V1.cx, 2.5), dull, lid);
  const hs = F * 0.6;
  hasp.scale.set(hs, hs, 1);
  hasp.position.set(0, Y.frieze - (GROUND - haspTop) * hs, B + 4.5);

  // Գագաթ. գունդ և խաչ (լայն կողմից՝ դեմքով, նեղից՝ կողքից)։
  const ball = add(new SphereGeometry(ballR, 32, 20), silver, lid);
  ball.position.y = domeTop + ballR * 0.6;
  const cross = add(extruded(DATA.cross, V1.cx, 4.5), silver, lid);
  cross.scale.set(CF / V1.k, CF, 1);
  cross.position.y = crossBase - crossLow * CF;

  model.add(ctx.shadow(A + 25));

  // Բացել/փակել. սահուն, սկզբում փակ։
  let open = false, progress = 0;
  ctx.tick.push((_t, dt) => {
    const goal = open ? 1 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 0.9);
    const ease = progress * progress * (3 - 2 * progress);
    hinge.rotation.x = -OPEN_ANGLE * ease;
  });
  return { toggle: () => { open = !open; return open; }, maxR: (A + 20) * k, topY: top * k };
}
