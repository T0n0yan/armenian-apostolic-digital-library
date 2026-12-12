// Մասնատուփ՝ ուղղանկյուն տուփ գմբեթավոր կափարիչով (տիրոջ որոշում, 2026-12-12)։
// Նեղ կողմերը՝ միայն խաչ (masnatup-narrow.webp), լայն կողմերը՝ խաչ և վազեր (masnatup-wide.webp)։
// Գմբեթի նիստերը նույնպես. նեղերը՝ խաչ, լայները՝ զարդանախշերով։ Գագաթի խաչը լայն կողմին զուգահեռ է։
// Փականքի և խաչի եզրագծերը՝ առաջին նկարից (ոտքերը հանված են) (masnatup.json, scripts/vessels3d/masnatup.py)։
import {
  BackSide, BoxGeometry, BufferAttribute, FrontSide, PlaneGeometry, BufferGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  Shape, SphereGeometry, TorusGeometry, Vector2, type Material, type MeshStandardMaterialParameters, type Texture,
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

/**
 * Հայկական խաչի եզրագիծ (կենտրոնը՝ 0,0)։ Ամեն թև դեպի ծայրը լայնանում է և ավարտվում երկու կլոր ճյուղով
 * (մեջտեղում՝ կտրվածք), ներքևի թևը ավելի երկար է։ inset՝ ներքին (բարձրացված) եզրագծի համար։
 * Վերադարձնում է նաև ճյուղերի գագաթները (գնդիկների համար)։
 */
export function armenianCross(inset = 0) {
  const w = 0.17 - inset * 0.9, fw = 0.64 - inset * 2.2, lobes: [number, number][] = [];
  const arms: [number, number][] = [[0, 0.8], [0.8, 0], [0, -1.25], [-0.8, 0]];
  const pts: Vector2[] = [];
  for (const [ax, ay] of arms) {
    const L = Math.hypot(ax, ay) - inset * 1.4, ux = ax / Math.hypot(ax, ay), uy = ay / Math.hypot(ax, ay);
    const px = uy, py = -ux; // թևին ուղղահայաց (աջ)
    const at = (along: number, across: number) => new Vector2(ux * along + px * across, uy * along + py * across);
    const r = fw / 4, endY = L - r;
    const local: [number, number][] = [];
    local.push([w / 2, -w / 2]); // ձախ անկյուն կենտրոնի մոտ (-across)
    for (let i = 0; i <= 8; i++) { // ձախ կողը՝ թեթև կոր լայնացում
      const t = i / 8, a = w / 2 + 0 * t, along = w / 2 + (endY - w / 2) * t;
      local.push([along, -(a + (fw / 2 - w / 2) * Math.pow(t, 2.2))]);
    }
    for (const side of [-1, 1]) { // երկու ճյուղ (կիսաշրջան), մեջտեղում՝ կտրվածք
      const cx = side * fw / 4;
      const a0 = side < 0 ? Math.PI : Math.PI, steps = 10;
      for (let i = 0; i <= steps; i++) {
        const th = a0 - (i / steps) * Math.PI;
        local.push([endY + Math.sin(th) * r, cx + Math.cos(th) * r]);
      }
      if (side < 0) { local.push([endY - r * 0.1, -r * 0.42]); local.push([endY + r * 0.7, -r * 0.2]); local.push([endY + r * 1.25, 0]); local.push([endY + r * 0.7, r * 0.2]); local.push([endY - r * 0.1, r * 0.42]); } // մեջտեղում՝ սրածայր թերթիկ
      const eye = at(endY, cx); // ճյուղի «աչք» (ոլորքի կենտրոն)
      lobes.push([eye.x, eye.y]);
    }
    for (let i = 8; i >= 0; i--) {
      const t = i / 8, along = w / 2 + (endY - w / 2) * t;
      local.push([along, w / 2 + (fw / 2 - w / 2) * Math.pow(t, 2.2)]);
    }
    for (const [along, across] of local) pts.push(at(along, across));
  }
  return { shape: new Shape(pts), lobes };
}

export async function buildReliquary(ctx: Ctx) {
  const [wideTex, narrowTex] = await Promise.all([
    ctx.loadTexture("/vessels/masnatup-wide.webp"), ctx.loadTexture("/vessels/masnatup-narrow.webp"),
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
  const top = crossBase - 1.5 + (crossHigh - crossLow) * CF * 1.3;
  // Ոտքեր չկան (տիրոջ որոշում, 2026-12-12). պատվանդանի տակը գետնին է։
  const lift = Y.foot;
  const k = ctx.height / (top - lift);

  const model = new Group();
  model.scale.setScalar(k);
  model.position.y = -lift * k;
  ctx.root.add(model);

  const look = { metalness: 0.35, roughness: 0.5, envMapIntensity: 0.55, bumpScale: 1.6 };
  const wide = ctx.photoMaterial(wideTex, look);
  const narrow = ctx.photoMaterial(narrowTex, look);
  const domeLook = { ...look, envMapIntensity: 0.4, color: 0xd2d2d2 };
  const wideDome = ctx.photoMaterial(wideTex, domeLook);
  const narrowDome = ctx.photoMaterial(narrowTex, domeLook);
  const plain = own(new MeshStandardMaterial({ color: 0x8f8a80, metalness: 0.75, roughness: 0.42, envMapIntensity: 0.6, side: DoubleSide }));
  const silver = own(new MeshStandardMaterial({ color: 0xbdb8ae, metalness: 0.9, roughness: 0.34, envMapIntensity: 0.9 }));
  const bright = own(new MeshStandardMaterial({ color: 0xe3ded3, metalness: 0.95, roughness: 0.22, envMapIntensity: 1.1 }));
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

  // Փականք՝ ծխնիով կախված կափարիչի զարդագոտուց. դիմացը՝ նկարի փորագրությունը, կողքերը՝ մետաղ,
  // վերևում՝ ծխնու գլան և օղակներ, անկյուններում՝ գամեր, տակը՝ մարմնի վրա ամրացված օղակ (կեռ), որին հագնվում է։
  const haspTop = Math.min(...DATA.hasp.map((p) => p[1]));
  const haspBottom = Math.max(...DATA.hasp.map((p) => p[1]));
  const hs = F * 0.6, haspH = (haspBottom - haspTop) * hs;
  // դիմացը՝ նույն արծաթը, ինչ տուփը, իսկ նկարի փորագրությունը՝ միայն ռելիեֆ (bump), որ նկարի դեղնավուն գույնը չերևա
  const haspFace = own(new MeshStandardMaterial({ color: 0xc9c4b9, metalness: 0.92, roughness: 0.28, envMapIntensity: 1 }));
  const haspBase = own(new MeshStandardMaterial({ color: 0x6e695f, metalness: 0.85, roughness: 0.45, envMapIntensity: 0.7 }));
  const haspPivot = new Group();
  haspPivot.position.set(0, Y.frieze - 1.5, B + 4.6);
  lid.add(haspPivot);
  // Փականքը՝ երկու շերտ. մուգ հիմք և բարձրացված արծաթե վահանակ, վրան՝ փոքր հայկական խաչ, անկյուններում գամեր, ներքևում՝ անցք կեռի համար։
  const haspW = 26, haspTopY = 1.5, haspMidY = haspTopY - haspH * 0.45;
  // Համաչափ ձև. վերևը՝ ուղիղ (ծխնի), կողքերին՝ զարդային ներս ծռվածք, ներքևը՝ կլորացված։
  const haspShape = (k: number) => {
    const W = haspW * k, H = haspH * k, pts: Vector2[] = [];
    const right: [number, number][] = [[W / 2, 0], [W / 2, -0.3 * H], [W * 0.36, -0.4 * H], [W * 0.36, -0.48 * H], [W / 2, -0.58 * H], [W / 2, -0.78 * H]];
    for (const [x, y] of right) pts.push(new Vector2(x, y));
    for (let i = 1; i < 16; i++) { const t = (i / 16) * Math.PI; pts.push(new Vector2((W / 2) * Math.cos(t), -0.78 * H - 0.22 * H * Math.sin(t))); }
    for (const [x, y] of [...right].reverse()) pts.push(new Vector2(-x, y));
    return new Shape(pts);
  };
  const plateGeo = (k: number, depth: number) => {
    const g = new ExtrudeGeometry(haspShape(k), { depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: 0.5, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const hasp = add(plateGeo(1, 2.6), haspBase, haspPivot);
  hasp.position.set(0, haspTopY, 0.6);
  const plate = add(plateGeo(0.8, 1.6), haspFace, haspPivot);
  plate.position.set(0, haspTopY - haspH * 0.08, 2.4);
  const mini = armenianCross();
  const miniGeo = new ExtrudeGeometry(mini.shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.02, bevelSegments: 2, curveSegments: 6 });
  const miniCross = add(miniGeo, bright, haspPivot);
  const ms = haspW * 0.22;
  miniCross.scale.set(ms, ms, ms * 4);
  miniCross.position.set(0, haspMidY + ms * 0.25, 3.7);
  const slot = add(new BoxGeometry(haspW * 0.16, haspH * 0.12, 1), own(new MeshStandardMaterial({ color: 0x141210, roughness: 0.9 })), haspPivot);
  slot.position.set(0, haspTopY - haspH * 0.84, 3.6);
  const pinGeo = own(new CylinderGeometry(1.5, 1.5, 18, 20));
  const pin = add(pinGeo, silver, haspPivot);
  pin.rotation.z = Math.PI / 2;
  const mid = add(new CylinderGeometry(2.1, 2.1, 7, 20), dull, haspPivot); // փականքի օղակը ծխնու վրա
  mid.rotation.z = Math.PI / 2;
  for (const x of [-9, 9]) { // ծխնու օղակները՝ կափարիչին ամրացված
    const knuckle = add(new CylinderGeometry(1.9, 1.9, 4.6, 20), dull, lid);
    knuckle.rotation.z = Math.PI / 2;
    knuckle.position.set(x * 0.85, Y.frieze - 1.5, B + 4.6);
  }
  const rivet = own(new SphereGeometry(1.15, 14, 10));
  for (const [x, y] of [[-0.3, 0.14], [0.3, 0.14], [-0.3, 0.68], [0.3, 0.68]]) {
    const r = new Mesh(rivet, bright);
    r.position.set(x * haspW, haspTopY - haspH * y, 3.6);
    r.scale.z = 0.55;
    haspPivot.add(r);
  }
  // Կեռ՝ մարմնի վրա, փականքի ստորին մասի տակ։
  const staple = add(new TorusGeometry(3.4, 1.05, 12, 24, Math.PI), silver, base);
  staple.position.set(0, Y.frieze - 1.5 - haspH * 0.78, B);
  staple.rotation.set(0, -Math.PI / 2, -Math.PI / 2); // կիսաօղակ՝ պատից դեպի դուրս

  // Գագաթ. գունդ և խաչ (լայն կողմից՝ դեմքով, նեղից՝ կողքից)։
  const ball = add(new SphereGeometry(ballR, 32, 20), silver, lid);
  ball.position.y = domeTop + ballR * 0.6;
  // Հայկական խաչ՝ տիրոջ տված նկարից (masnatup-cross.webp). առջևը և հետևը՝ ռելիեֆով թիթեղ, եզրը՝ նկարի եզրագծից։
  const AC = DATA.armCross;
  const [acTex, acRelief] = await Promise.all([ctx.loadTexture(AC.tex), ctx.loadTexture(AC.relief)]);
  acRelief.colorSpace = "";
  const cs = ((crossHigh - crossLow) * CF * 1.3) / AC.h, cw = AC.w * cs, ch = AC.h * cs, thick = 2.6;
  const crossGroup = new Group();
  crossGroup.position.y = crossBase - 1.5;
  lid.add(crossGroup);
  const faceGeo = own(new PlaneGeometry(cw, ch, 220, Math.round((220 * AC.h) / AC.w)));
  const faceMatAC = own(new MeshStandardMaterial({
    map: acTex, alphaTest: 0.5, displacementMap: acRelief, displacementScale: 1.4, displacementBias: -0.5, bumpMap: acRelief, bumpScale: 2,
    metalness: 0.8, roughness: 0.38, envMapIntensity: 0.95, side: FrontSide,
  }));
  for (const sideZ of [1, -1]) {
    const face = new Mesh(faceGeo, faceMatAC);
    face.position.set(0, ch / 2, (sideZ * thick) / 2);
    if (sideZ < 0) face.rotation.y = Math.PI;
    crossGroup.add(face);
  }
  const acShape = new Shape(AC.outline.map(([x, y]) => new Vector2((x - AC.w / 2) * cs, (AC.h - y) * cs)));
  const edgeGeo = new ExtrudeGeometry(acShape, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  edgeGeo.translate(0, 0, -thick / 2);
  const hidden = own(new MeshStandardMaterial({ visible: false }));
  add(edgeGeo, [hidden, silver], crossGroup); // միայն կողքի պատը, առջևն ու հետևը՝ նկարով

  const shadow = ctx.shadow(A + 25);
  shadow.position.y = lift + 0.05;
  model.add(shadow);

  // Բացել/փակել. progress 0…1՝ փականքը բարձրանում է դեպի դուրս, 1…2՝ կափարիչը բացվում է։
  // Փակելիս՝ հակառակ. նախ կափարիչը, հետո փականքը իջնում է կեռի վրա։
  const HASP_OPEN = 2.2;
  let open = false, progress = 0;
  const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
  ctx.tick.push((_t, dt) => {
    const goal = open ? 2 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * (progress < 1 && goal > progress || progress <= 1 && goal < progress ? 1.6 : 1.1));
    haspPivot.rotation.x = -HASP_OPEN * ease(progress);
    hinge.rotation.x = -OPEN_ANGLE * ease(progress - 1);
  });
  return { toggle: () => { open = !open; return open; }, maxR: (A + 20) * k, topY: (top - lift) * k };
}
