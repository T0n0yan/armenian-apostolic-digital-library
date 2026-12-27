// Մասնատուփ «Սուրբ Էջմիածին» (masnatup2)՝ տիրոջ տված 4 նկարից (վերև, ներքև, առջև, հետև)։
// Ձևը՝ վերևի նկարի եզրագծից (ուղղանկյուն՝ անկյուններում կլոր ելուստներով), բարձրությունները՝ առջևի նկարից։
// Կափարիչի դեմքը (Գառը խաչով, «ՍՈՒՐԲ ԷՋՄԻԱԾԻՆ» գրությունը, պսակ, օղակներ)՝ ռելիեֆով։ Տակը՝ խաչ և շուշանազարդ եզր, 4 գնդաձև ոտք։
// Բացելիս՝ նախ առջևի փականքն է բարձրանում, հետո կափարիչը (հետևի երկար ծխնու շուրջը)։ Տվյալները՝ scripts/vessels3d/masnatup2.py։
import { BufferGeometry, CylinderGeometry, DoubleSide, FrontSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Shape, ShapeGeometry,
  SphereGeometry, Vector2, type Material, type MeshStandardMaterialParameters, type Texture } from "three";
import { W, D, PX, type Kind, OUTLINE, walls, flat, LID, BODY, FEET } from "./masnatup2-shape";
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

export async function buildReliquary2(ctx: Ctx) {
  const T = await Promise.all([DATA.top.tex, DATA.top.relief, DATA.bottom.tex, DATA.bottom.relief, DATA.front.tex, DATA.back.tex, DATA.front.flap.tex, DATA.wall.tex].map((u) => ctx.loadTexture(u)));
  const [topTex, topRelief, bottomTex, bottomRelief, , , flapTex, wallTex] = T;
  topRelief.colorSpace = ""; bottomRelief.colorSpace = "";
  const own = <M extends { dispose: () => void }>(m: M) => { ctx.track(m); return m; };
  const add = (g: BufferGeometry, m: Material | Material[], parent: Group) => { ctx.track(g); const mesh = new Mesh(g, m); parent.add(mesh); return mesh; };

  const look = { metalness: 0.55, roughness: 0.42, envMapIntensity: 0.6, bumpScale: 1.2 };
  // Բոլոր պատերը՝ մեկ նյութ, մեկ գոտի։
  const wallMat = ctx.photoMaterial(wallTex, look);
  const mats: Record<Kind, MeshStandardMaterial> = {
    front: wallMat, back: wallMat, side: wallMat,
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
  const fs = DATA.front.split, ws = DATA.wall.split;
  for (const { kind, geo } of walls(FEET, top, { front: (t) => t * (1 - ws), back: (t) => t * (1 - ws), side: (t) => t * (1 - ws) })) add(geo, mats[kind], base);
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
  for (const { kind, geo } of walls(top, top + LID, { front: (t) => 1 - ws * (1 - t), back: (t) => 1 - ws * (1 - t), side: (t) => 1 - ws * (1 - t) })) add(geo, mats[kind], lid);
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
