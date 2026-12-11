// Մասնատուփ՝ ութանկյուն (կտրված անկյուններով քառակուսի) տուփ գմբեթավոր կափարիչով։
// Ամեն ինչ մեկ նկարից (5 տեսք). պատերը՝ կողքի տեսքից, գմբեթի նիստերը՝ masnatup-dome.webp-ից,
// ոտքերը, փականքը և խաչը՝ առջևի տեսքի եզրագծերից (ExtrudeGeometry)։ Տվյալները՝ scripts/vessels3d/masnatup.py։
import {
  BackSide, BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, FrontSide, Group, Mesh, MeshStandardMaterial,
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

const { ground: GROUND, half: HALF, chamfer: CHAMFER, crop: CROP, v1: V1, v2: V2 } = DATA;
const CROSS_TOP = Math.min(...DATA.cross.map((p) => p[1]));
/** Կափարիչի բացվելու անկյունը (ռադիան)։ */
const OPEN_ANGLE = 1.9;

/** Նկարի կետը (պիքսել) → հիմնական տեքստուրայի UV։ */
const uvOf = (x: number, y: number): [number, number] => [(x - CROP[0]) / (CROP[2] - CROP[0]), 1 - (y - CROP[1]) / (CROP[3] - CROP[1])];

/** Ութանկյան գագաթները (վերևից դիտելիս՝ ժամացույցի հակառակ), սկսած առջևի նիստից։ */
function octagon(half: number, chamfer: number) {
  const a = half - chamfer;
  return [[-a, half], [a, half], [half, a], [half, -a], [a, -half], [-a, -half], [-half, -a], [-half, a]];
}

/** Կողքի տեսքում (v2) նիստի հորիզոնական դիրքը. զույգ կողերը՝ նիստ, կենտերը՝ թեք նիստ (աջ-առջևի)։ */
function frontX(edge: number, s: number, half: number, chamfer: number) {
  const a = half - chamfer;
  return edge % 2 === 0 ? -a + 2 * a * s : a + chamfer * s;
}

/** Ուղղահայաց պատերի օղակ (y0՝ ներքև, y1՝ վերև, նկարի պիքսելներով գետնից)։ */
function wallRing(half: number, chamfer: number, y0: number, y1: number) {
  const pts = octagon(half, chamfer);
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let e = 0; e < 8; e++) {
    const [ax, az] = pts[e], [bx, bz] = pts[(e + 1) % 8];
    const base = pos.length / 3;
    for (const [s, x, z] of [[0, ax, az], [1, bx, bz]]) {
      for (const y of [y0, y1]) {
        pos.push(x, y, z);
        uv.push(...uvOf(V2.cx + frontX(e, s, half, chamfer) * V2.k, GROUND - y));
      }
    }
    index.push(base, base + 2, base + 3, base, base + 3, base + 1);
  }
  return finish(pos, uv, index);
}

/** Հորիզոնական օղակ (ներքին և արտաքին ութանկյան միջև)՝ դեպի վերև կամ ներքև։ */
function flatRing(outer: number, inner: number, y: number, up: boolean) {
  const o = octagon(outer, CHAMFER * (outer / HALF)), i = octagon(inner, CHAMFER * (inner / HALF));
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let e = 0; e < 8; e++) {
    pos.push(o[e][0], y, o[e][1], i[e][0], y, i[e][1]);
    uv.push(0.5, 0.5, 0.5, 0.5);
    const a = e * 2, b = ((e + 1) % 8) * 2;
    if (up) index.push(a, b, b + 1, a, b + 1, a + 1); else index.push(a, b + 1, b, a, a + 1, b + 1);
  }
  return finish(pos, uv, index);
}

/** Գմբեթ. ամեն տողում՝ փոքրացված ութանկյուն, ամեն կող՝ առանձին շերտ (սուր կողեր)։ */
function dome() {
  const rows = DATA.profile;
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const panelU = 512 / 640;
  for (let e = 0; e < 8; e++) {
    const base = pos.length / 3;
    for (const [h, s, t] of rows) {
      const pts = octagon(HALF * s, CHAMFER * s);
      const [ax, az] = pts[e], [bx, bz] = pts[(e + 1) % 8];
      pos.push(ax, h, az, bx, h, bz);
      if (e % 2 === 0) uv.push(0, t, panelU, t); else uv.push(panelU, t, 1, t);
    }
    for (let r = 0; r < rows.length - 1; r++) {
      const a = base + r * 2, b = a + 2;
      index.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  // Գագաթի փակոց
  const top = rows[rows.length - 1];
  const apex = pos.length / 3;
  pos.push(0, top[0] + 1.5, 0); uv.push(0.4, 1);
  for (let e = 0; e < 8; e++) {
    const a = e * rows.length * 2 + (rows.length - 1) * 2;
    index.push(a, a + 1, apex);
  }
  return finish(pos, uv, index);
}

function finish(pos: number[], uv: number[], index: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Եզրագծից ծավալային կտոր. UV՝ առջևի տեսքից (v1)։ mirrorAt՝ աջ կեսի UV-ն ձախից (ստվերի պատճառով)։ */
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
  const [tex, domeTex] = await Promise.all([ctx.loadTexture(DATA.tex), ctx.loadTexture(DATA.dome)]);
  const k = ctx.height / (GROUND - CROSS_TOP);
  const add = (geometry: BufferGeometry, material: Material | Material[], parent: Group) => {
    ctx.track(geometry);
    const mesh = new Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  };
  const model = new Group();
  model.scale.setScalar(k);
  ctx.root.add(model);

  // Հնացած արծաթ՝ լուսանկարի վրա (ավելի փայլատ, քան մյուս իրերը)։
  const silver = ctx.photoMaterial(tex, { side: FrontSide, metalness: 0.35, roughness: 0.5, envMapIntensity: 0.55, bumpScale: 1.6 });
  // Գմբեթը վերևից ավելի շատ լույս է ստանում, քան լուսանկարում. մի քիչ մգեցված։
  const domeMat = ctx.photoMaterial(domeTex, { side: FrontSide, metalness: 0.3, roughness: 0.55, envMapIntensity: 0.4, bumpScale: 1.6, color: 0xc8c8c8 });
  const plain = new MeshStandardMaterial({ color: 0x6f6a62, metalness: 0.6, roughness: 0.55, envMapIntensity: 0.45, side: DoubleSide });
  // Ներսը ոսկեզօծ է (ինչպես բաց տուփի տեսքում)։
  const goldInside = new MeshStandardMaterial({ color: 0xb08a4a, metalness: 0.9, roughness: 0.38, envMapIntensity: 0.9, side: BackSide });
  const goldFlat = goldInside.clone(); goldFlat.side = DoubleSide;
  for (const m of [plain, goldInside, goldFlat]) ctx.track(m);

  const L = DATA.levels;
  const h = (y: number) => GROUND - y;
  const ring = (name: keyof typeof L, parent: Group, inside = false) => {
    const [top, bottom, out] = L[name];
    const g = wallRing(HALF + out, CHAMFER + out * 0.41, h(bottom), h(top));
    add(g, silver, parent);
    if (inside) add(g, goldInside, parent);
    return { top: h(top), bottom: h(bottom), half: HALF + out };
  };

  // Հիմք. ոտքեր, պատվանդան, պատեր, ոսկեգույն գոտի։
  const base = new Group();
  model.add(base);
  const plinth = ring("plinth", base);
  const body = ring("body", base, true);
  const band = ring("band", base, true);
  add(flatRing(plinth.half, HALF, plinth.top, true), plain, base);
  add(flatRing(plinth.half, 0.01, plinth.bottom, false), plain, base);
  add(flatRing(band.half, HALF, band.bottom, false), plain, base);
  add(flatRing(band.half, HALF - 4, band.top, true), goldFlat, base);
  add(flatRing(HALF - 0.5, 0.01, body.bottom + 3, true), goldFlat, base); // ներքին հատակ

  const footGeo = extruded(DATA.foot, 78.2, 9, 78.2);
  // Եզրագծից ծավալի կողերը նկարում չկան. դրանք՝ պարզ մետաղ (ExtrudeGeometry-ի 2-րդ խումբը)։
  const footMat = [ctx.photoMaterial(tex, { metalness: 0.3, roughness: 0.6, envMapIntensity: 0.35, bumpScale: 1.2, color: 0xb4b4b4 }), plain];
  for (let i = 0; i < 4; i++) {
    const foot = new Mesh(footGeo, footMat);
    const a = i * Math.PI / 2;
    const c = HALF - CHAMFER / 2 + 2;
    // Առջևի ձախ անկյունից սկսած՝ ժամացույցի հակառակ
    foot.position.set(-c * Math.cos(a) + c * Math.sin(a), 0, c * Math.cos(a) + c * Math.sin(a));
    foot.rotation.y = -Math.PI / 4 + a;
    base.add(foot);
  }
  ctx.track(footGeo);

  // Կափարիչ՝ ծխնին հետևի կողմում, պտտվում է X առանցքի շուրջը։
  const hinge = new Group();
  const frieze0 = L.frieze;
  hinge.position.set(0, h(frieze0[1]), -(HALF + frieze0[2]));
  model.add(hinge);
  const lid = new Group();
  lid.position.set(0, -h(frieze0[1]), HALF + frieze0[2]);
  hinge.add(lid);
  const frieze = ring("frieze", lid, true);
  add(flatRing(frieze.half, HALF - 4, frieze.bottom, false), goldFlat, lid);
  const domeGeo = dome();
  add(domeGeo, domeMat, lid);
  add(domeGeo, goldInside, lid);
  add(flatRing(frieze.half, HALF * DATA.profile[0][1] - 0.5, frieze.top, true), plain, lid);

  const gold = ctx.goldMetal();
  const goldPhoto = [ctx.photoMaterial(tex, { metalness: 0.55, roughness: 0.38, envMapIntensity: 0.8, bumpScale: 1 }), gold];
  const hasp = add(extruded(DATA.hasp, V1.cx, 2.5), goldPhoto, lid);
  hasp.position.z = frieze.half + 1.5;
  hasp.scale.x = 1 / V1.k;
  const [bx, by, br] = DATA.ball;
  const ballGeo = new SphereGeometry(br, 32, 20);
  const ball = add(ballGeo, gold, lid);
  ball.position.set((bx - V1.cx) / V1.k, h(by), 0);
  const cross = add(extruded(DATA.cross, V1.cx, 4.5), goldPhoto, lid);
  cross.scale.x = 1 / V1.k;

  model.add(ctx.shadow(HALF + 20));

  // Բացել/փակել. սահուն, սկզբում փակ (ինչպես լուսանկարում)։
  let open = false, progress = 0;
  ctx.tick.push((_t, dt) => {
    const goal = open ? 1 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 0.9);
    const ease = progress * progress * (3 - 2 * progress);
    hinge.rotation.x = -OPEN_ANGLE * ease;
  });
  const maxR = (HALF + 20) * k;
  return { toggle: () => { open = !open; return open; }, maxR, topY: (GROUND - CROSS_TOP) * k };
}
