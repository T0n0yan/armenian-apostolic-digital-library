// Մասնատուփ «Գառն Աստծո» (masnatup3)՝ ձվաձև, ոսկեգույն։ Կափարիչի դեմքը՝ տիրոջ նկարից (scripts/vessels3d/masnatup3.py),
// կողքերն ու տակը հարթ փայլուն մետաղ են (նկարի մատնահետքերը չենք վերցնում), ներսը՝ մանրահատիկ, անփայլ ոսկի։
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, RepeatWrapping, Vector3, type Material } from "three";
import type { Bench } from "./models/bench";
import { contactShadow, metal, speckTexture } from "./models/pieces";
import { HEIGHT } from "./models/types";

/** Լայնությունը՝ 100 միավոր. A, B՝ ձվաձևի կիսառանցքները, SEAM՝ որտեղից է բացվում, TOP՝ կափարիչի վերևը։ */
const A = 50, B = 38.65, SEAM = 18.5, TOP = 28.5, SEG = 180;

/** Ձվաձև պատ. profile՝ [եզրից դուրս, բարձրություն] կետեր։ Մեկ կանչի մեջ՝ սահուն, կանչերի միջև՝ սուր անկյուն։ */
function band(profile: number[][]) {
  const pos: number[] = [], index: number[] = [], n = profile.length;
  for (let i = 0; i < SEG; i++) {
    const t = (i / SEG) * Math.PI * 2;
    for (const [o, y] of profile) pos.push(Math.sin(t) * (A + o), y, Math.cos(t) * (B + o));
  }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j, b = ((i + 1) % SEG) * n + j;
    index.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return geometry(pos, index);
}
/** Ձվաձև հարթություն (դեմք, հատակ)՝ օղակներով, որ ռելիեֆը ծավալ ունենա. uv-ն՝ նկարի տեղերով։ */
function disc(y: number, inset: number, rings: number, seg: number, up: boolean) {
  const pos: number[] = [0, y, 0], uv: number[] = [0.5, 0.5], index: number[] = [];
  for (let r = 1; r <= rings; r++) for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2, x = Math.sin(t) * ((A - inset) * r) / rings, z = Math.cos(t) * ((B - inset) * r) / rings;
    pos.push(x, y, z); uv.push(0.5 + x / A / 2, 0.5 - z / B / 2);
  }
  const at = (r: number, i: number) => (r === 0 ? 0 : 1 + (r - 1) * seg + (i % seg));
  for (let r = 0; r < rings; r++) for (let i = 0; i < seg; i++) {
    const a = at(r, i), b = at(r, i + 1), c = at(r + 1, i), d = at(r + 1, i + 1);
    for (const [p, q, s] of r === 0 ? [[a, c, d]] : [[a, c, d], [a, d, b]]) index.push(p, up ? q : s, up ? s : q);
  }
  return geometry(pos, index, uv);
}
function geometry(pos: number[], index: number[], uv?: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  if (uv) g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export async function buildReliquary3(bench: Bench) {
  const { root, tick, disposables, controls, fit, loadTexture } = bench;
  const [map, relief] = await Promise.all([loadTexture("/vessels/masnatup3-top.webp"), loadTexture("/vessels/masnatup3-relief.webp")]);
  relief.colorSpace = "";
  const own = <M extends Material>(m: M) => { disposables.push(m); return m; };
  const add = (g: BufferGeometry, m: Material, parent: Group, x = 0, y = 0, z = 0) => {
    disposables.push(g);
    const mesh = new Mesh(g, m); mesh.position.set(x, y, z); parent.add(mesh);
    return mesh;
  };
  const gold = own(metal("gold")); gold.color.set(0xcba04c); gold.roughness = 0.3; gold.envMapIntensity = 0.72; gold.side = DoubleSide;
  const grain = speckTexture(bench, "#c9a862", "#f0d898", "#a5823f", 9000); grain.wrapS = grain.wrapT = RepeatWrapping; grain.repeat.set(9, 7);
  const matte = own(new MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 0.6, metalness: 0.75, roughness: 0.55, envMapIntensity: 0.75, color: 0xd9c9a6, side: DoubleSide }));
  const inner = own(metal("gold")); inner.color.set(0xb58a3e); inner.roughness = 0.42; inner.envMapIntensity = 0.8; inner.side = DoubleSide;

  const model = new Group(), k = (HEIGHT * 1.55) / 100;
  model.scale.setScalar(k);
  root.add(model);
  // Մարմին՝ հարթ տակ, ներքևի գոտի, բարակ եզրաթել, վերևի (մի քիչ ներս) պատ, որի վրա նստում է կափարիչը
  add(disc(0, 1.2, 1, SEG, false), gold, model);
  add(band([[-1.2, 0], [-0.7, 0.12], [-0.35, 0.45], [-0.25, 1], [-0.25, 9.6]]), gold, model);
  add(band([[-0.25, 9.6], [0.25, 9.8], [0.45, 10.2], [0.25, 10.6], [-0.9, 10.9]]), gold, model);
  add(band([[-0.9, 10.9], [-0.9, 23.6], [-1.1, 23.9]]), gold, model);
  add(band([[-1.1, 23.9], [-1.7, 23.9], [-1.9, 23.6]]), gold, model);
  add(band([[-1.9, 23.6], [-1.9, 1.4]]), inner, model);
  add(disc(1.4, 1.9, 1, SEG, true), matte, model);

  // Կափարիչ՝ հետևի ծխնու շուրջը
  const hinge = new Group(), lid = new Group();
  hinge.position.set(0, SEAM, -B - 0.9);
  lid.position.set(0, -SEAM, B + 0.9);
  hinge.add(lid); model.add(hinge);
  add(band([[-0.7, SEAM], [-0.1, SEAM], [0, SEAM + 0.15], [0, TOP - 0.6], [-0.2, TOP - 0.15], [-0.75, TOP]]), gold, lid);
  add(band([[-0.7, SEAM], [-0.7, TOP - 1.2]]), inner, lid);
  const face = own(new MeshStandardMaterial({ map, displacementMap: relief, displacementScale: 4.2, displacementBias: -1.76, bumpMap: relief, bumpScale: 2.2, color: 0xe6dcb8, metalness: 0.78, roughness: 0.36, envMapIntensity: 0.85 }));
  add(disc(TOP, 0.7, 130, 420, true), face, lid);
  // ներսից երևում է նույն պատկերի հակառակը՝ դրվագված թիթեղի հետևը
  const back = own(new MeshStandardMaterial({ map, color: 0xc9b48c, displacementMap: relief, displacementScale: -3.4, displacementBias: 1.43, bumpMap: relief, bumpScale: -5, metalness: 0.7, roughness: 0.42, envMapIntensity: 0.85 }));
  add(disc(TOP - 1.3, 0.75, 90, 300, false), back, lid);

  // Ծխնի (հետևում) և փականք (առջևում). երկու գնդիկ՝ իրար վրա «չխկացող»
  for (const [i, x] of [-9, -3, 3, 9].entries()) {
    const c = add(new CylinderGeometry(1, 1, 5.8, 20), gold, i % 2 ? model : lid, x, SEAM, -B - 0.9);
    c.rotation.z = Math.PI / 2;
  }
  add(new BoxGeometry(24, 3.6, 2.2), gold, lid, 0, SEAM + 3, -B - 0.4);
  add(new BoxGeometry(24, 3.6, 2.2), gold, model, 0, SEAM - 3, -B + 0.2);
  add(new BoxGeometry(22, 3.4, 3.4), gold, lid, 0, TOP - 3.4, B + 0.7);
  for (const [y, z, to] of [[SEAM + 2.2, B - 0.1, lid], [SEAM - 2.4, B - 1, model]] as const) add(new CapsuleGeometry(1.3, 3.4, 10, 20), gold, to, 0, y, z).rotation.z = Math.PI / 2;
  model.add(contactShadow(66));

  let open = false, progress = 0;
  tick.push((_t, dt) => {
    const goal = open ? 1 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 0.9);
    hinge.rotation.x = -1.85 * progress * progress * (3 - 2 * progress);
  });
  bench.lidToggle = () => { open = !open; return open; };
  controls.maxPolarAngle = Math.PI - 0.35; // տակն էլ երևա
  bench.target = new Vector3(0, TOP * k * 0.75, 0);
  bench.distance = fit(TOP * k * 1.3, 50 * k * 2.75);
}

// Ինչ է անում այս ֆայլը. ոսկեգույն ձվաձև մասնատուփը, որի կափարիչը բացվում է. կանչում է models/build.ts-ը։
