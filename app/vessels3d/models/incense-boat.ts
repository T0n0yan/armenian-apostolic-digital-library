// Տապանակ՝ խնկի նավակաձև անոթ. ձևն ու զարդերը՝ տիրոջ լուսանկարներից և տեսանյութից (scripts/vessels3d/tapanak.py)։
import { BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, NoColorSpace, Quaternion, RepeatWrapping, Vector2, Vector3, type BufferGeometry, type Material, type Object3D } from "three";
import type { Bench } from "./bench";
import { A, BAND, CROSS, cutout, DEEP, foot, gem, HINGE, hull, hullWall, plate, relief, rope, STEM } from "./incense-boat-shape";
import { incenseGrains } from "./incense-grains";
import { contactShadow, metal, readGray } from "./pieces";
import { brushed, silverRoom } from "./silver";
import { HEIGHT } from "./types";

/** Թիթեղի հաստությունը, կափարիչի զարդի և կողքի նռան բաժինը ընդհանուր նկարում, ռելիեֆի ամենաբարձր կետը։ */
const THICK = 0.05, SPLIT = 1024 / 1408, PEAK = 0.16, LONG = (A - HINGE) * 0.94;
const UP = new Vector3(0, 1, 0);

export async function buildIncenseBoat(bench: Bench) {
  const { root, disposables, tick, controls, fit, loadTexture } = bench;
  const path = (name: string) => `/vessels/tapanak-${name}.webp`;
  const [normalMap, wave, tone, gray] = await Promise.all([loadTexture(path("normal")), loadTexture(path("wave")), loadTexture(path("tone")), readGray(path("height"))]);
  normalMap.colorSpace = wave.colorSpace = NoColorSpace;
  wave.wrapS = wave.wrapT = RepeatWrapping; wave.repeat.set(0.42, 0.42);
  const own = <T extends { dispose: () => void }>(item: T) => { disposables.push(item); return item; };
  const add = (g: BufferGeometry, m: Material, to: Object3D, x = 0, y = 0, z = 0) => { const mesh = new Mesh(own(g), m); mesh.position.set(x, y, z); to.add(mesh); return mesh; };

  // Մարմինը՝ հարթ, խոզանակով հղկված արծաթ (փարչի պես), զարդերը՝ մի քիչ ավելի փայլուն
  const room = own(silverRoom()), brush = own(brushed());
  const silver = own(metal("silver")); silver.roughness = 0.2; silver.color.set(0xcfcbc2); silver.envMap = room; silver.envMapIntensity = 0.72;
  const body = own(silver.clone()); body.map = brush; body.bumpMap = brush; body.bumpScale = 0.3; body.roughness = 0.29;
  // Թիթեղի ֆոնը՝ փայլատ ու մուգ (հնացած արծաթ), որ փայլուն զարդը նրա վրա կարդացվի
  const sheet = own(silver.clone()); sheet.normalMap = wave; sheet.normalScale.set(0.5, 0.5); sheet.color.set(0x7d786f); sheet.roughness = 0.5;
  const cast = own(silver.clone()); cast.roughness = 0.26;
  const chased = own(new MeshStandardMaterial({ color: 0xe4e1da, map: tone, envMap: room, normalMap, normalScale: new Vector2(1.7, 1.7), metalness: 1, roughness: 0.24, envMapIntensity: 0.85 }));
  const inside = own(new MeshStandardMaterial({ color: 0x8b877f, metalness: 0.85, roughness: 0.5, envMap: room, envMapIntensity: 0.6, side: DoubleSide }));
  const worn = own(silver.clone()); worn.roughness = 0.46; worn.color.set(0xbdbab3); worn.side = DoubleSide; // կափարիչի տակը՝ խամրած
  const ruby = own(new MeshStandardMaterial({ color: 0xc00d1e, emissive: 0x4a0006, metalness: 0.15, roughness: 0.08, envMapIntensity: 1.6 }));

  const height = (u: number, v: number) => {
    const x = u * (gray.w - 1), y = v * (gray.h - 1), i = Math.min(gray.w - 2, Math.floor(x)), j = Math.min(gray.h - 2, Math.floor(y)), a = x - i, b = y - j;
    const p = (c: number, r: number) => gray.data[(r * gray.w + c) * 4];
    return ((p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b) / 255 * PEAK;
  };
  const stone = own(gem(0.052)), ring = own(rope(0.066, 0.017)), seat = own(new CylinderGeometry(0.066, 0.072, 0.03, 24));
  /** Կարմիր քար՝ ոլորված օղակի մեջ, normal-ի ուղղությամբ։ */
  const jewel = (to: Object3D, at: Vector3, normal = UP, size = 1) => {
    const group = new Group();
    for (const [g, m] of [[seat, cast], [ring, cast], [stone, ruby]] as const) group.add(new Mesh(g, m));
    group.children[1].position.y = 0.012; group.children[2].position.y = 0.022;
    group.position.copy(at); group.quaternion.copy(new Quaternion().setFromUnitVectors(UP, normal)); group.scale.setScalar(size); to.add(group);
  };

  const boat = new Group(), model = new Group(), TALL = STEM + DEEP + 1.55, k = HEIGHT / TALL;
  model.scale.setScalar(k); model.rotation.y = -0.6; // խաչն ու կափարիչը միանգամից երևան
  boat.position.y = STEM + DEEP; model.add(boat); root.add(model);
  add(foot(), silver, model);
  const seam = add(new CylinderGeometry(1, 0.97, 0.035, 96), silver, model, 0, STEM + 0.005, 0); seam.scale.set(0.83, 1, 0.45);
  add(hullWall(), body, boat); add(hullWall(0.035), inside, boat); incenseGrains(bench, boat);

  // Մեջտեղի անշարժ թիթեղը՝ խաչով և երկու քարով
  add(plate(-HINGE + 0.055, HINGE - 0.055, THICK), sheet, boat);
  const band = add(cutout(BAND, 0.06, 0.022), cast, boat, 0, THICK - 0.004, 0); band.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  add(rope(0.13, 0.05, 0), cast, boat, 0, THICK + 0.05, 0);
  for (const s of [-1, 1]) jewel(boat, new Vector3(0, THICK + 0.075, s * 0.62));
  const cross = new Group(); cross.position.set(0, 0.92, 0); cross.rotation.y = Math.PI / 2; boat.add(cross);
  add(cutout(CROSS, 0.05, 0.01), silver, cross, 0, 0, -0.025);
  add(cutout([[0, -0.69], [0.03, -0.69], [0.13, -0.88], [0, -0.88]], 0.05, 0.006), silver, cross, 0, 0, -0.025);
  for (const s of [-1, 1]) jewel(cross, new Vector3(0, 0, s * 0.035), new Vector3(0, 0, s), 1.35);

  // Երկու կափարիչ՝ նույն զարդով, ամեն մեկն իր ծխնու շուրջը
  const deck = plate(HINGE + 0.055, A, THICK), under = plate(HINGE + 0.09, A - 0.07, 0.012);
  const ornament = relief(230, 260, 0, SPLIT, height, (u, v, h) => new Vector3(HINGE + 0.06 + v * LONG, THICK + h, (1 - 2 * u) * 0.96));
  const lids: Group[] = [];
  for (const s of [1, -1]) {
    const half = new Group(), lid = new Group(), inner = new Group();
    half.rotation.y = s > 0 ? 0 : Math.PI; boat.add(half);
    lid.position.set(HINGE, THICK, 0); inner.position.set(-HINGE, -THICK, 0); lid.add(inner); half.add(lid); lids.push(lid);
    add(deck, sheet, inner); add(under, worn, inner, 0, -0.012, 0); add(ornament, chased, inner);
    for (const z of [-1, 1]) jewel(inner, new Vector3(HINGE + 0.06 + 0.47 * LONG, THICK + 0.07, z * 0.255), UP, 0.95);
    // Ծխնին՝ երեք խողովակ և ծայրերի գամերը
    for (const [z, len, to] of [[-0.655, 0.6, half], [0, 0.69, inner], [0.655, 0.6, half]] as const) {
      const tube = add(new CylinderGeometry(0.052, 0.052, len, 28), silver, to, HINGE, THICK + 0.012, z); tube.rotation.x = Math.PI / 2;
    }
    for (const z of [-0.965, 0.965]) add(new CylinderGeometry(0.03, 0.03, 0.03, 20), cast, half, HINGE, THICK + 0.012, z).rotation.x = Math.PI / 2;
    add(new BoxGeometry(0.08, 0.02, 0.66), silver, inner, HINGE + 0.05, THICK - 0.005, 0);
  }

  // Կողքի նուռը՝ երկու երկար կողմերին, պատի թեքությանը կպած
  const wall = (x: number, down: number, h: number) => {
    const s = 1 - down / DEEP, a = hull(0, s).x, t = Math.acos(Math.min(1, Math.max(-1, x / a))), p = hull(t, s);
    const n = hull(t + 0.01, s).sub(p).cross(hull(t, s - 0.01).sub(p)).normalize();
    return { p: p.addScaledVector(n.z < 0 ? n.negate() : n, h), n };
  };
  const fruit = relief(260, 100, SPLIT, 1, height, (u, v, h) => wall((u * 2 - 1) * 1.15, 0.035 + v * 0.8, h).p);
  for (const turn of [0, Math.PI]) {
    const face = new Group(); face.rotation.y = turn; boat.add(face); add(fruit, chased, face);
    for (const s of [-1, 1]) { const { p, n } = wall(s * 0.57, 0.285, 0.045); jewel(face, p, n, 0.95); }
  }
  model.add(contactShadow(1.7));

  let open = false, progress = 0;
  tick.push((_t, dt) => {
    const goal = open ? 1 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 0.8);
    // աջը մի քիչ ուշ է բացվում, որ շարժումը բնական լինի
    lids.forEach((lid, i) => { const q = Math.min(1, Math.max(0, progress * 1.25 - (i ? 0 : 0.25))); lid.rotation.z = 1.72 * q * q * (3 - 2 * q); });
  });
  bench.lidToggle = () => { open = !open; return open; };
  controls.maxPolarAngle = Math.PI / 2 + 0.1;
  bench.target = new Vector3(0, HEIGHT * 0.46, 0);
  bench.distance = fit(HEIGHT * 1.1, A * k * 1.72);
}

// Ինչ է անում այս ֆայլը. տապանակի մոդելը, որի երկու կափարիչը բացվում է. կանչում է build.ts-ը։
