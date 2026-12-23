import { BufferAttribute, DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Bench } from "./bench";
import { contactShadow } from "./pieces";
import { HEIGHT } from "./types";

/** Տեքստուրան երեք տեսքի շարք է՝ դիմաց | կողք | հետև. [կենտրոն, 1]՝ կետերով (scripts/vessels3d/geghard.py)։ */
const W = 1144, H = 1224, BASE = 1217, UNIT = 100;
const CENTER = { front: 246, side: 572, back: 898 };
/** Մոդելի բարձրությունը Sculta-ի միավորներով։ */
const TALL = 12.1;

/** Կոթառն ու հանգույցը այս բարձրությունից ցած են. միայն դրանք ունեն կողքի տեսք (շեղբը բարակ է)։ */
const SOCKET = 4.5;

/**
 * Ամեն եռանկյունին գույնը վերցնում է այն տեսքից, որին նայում է (դիմաց, կողք, հետև)։
 * Կոթառի ներսը (դեպի առանցքը նայող պատերը) առանձին խումբ է՝ մուգ նյութի համար։
 */
function wrap(source: BufferGeometry) {
  const g = source.index ? source.toNonIndexed() : source;
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const inside: number[] = [], outside: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const low = Math.max(a.y, b.y, c.y) < SOCKET + 0.1;
    const side = low && Math.abs(n.x) > Math.abs(n.z);
    const inward = low && n.x * (a.x + b.x + c.x) + n.z * (a.z + b.z + c.z) < -1e-6;
    (inward ? inside : outside).push(i, i + 1, i + 2);
    [a, b, c].forEach((v, k) => {
      const x = side ? CENTER.side - Math.sign(n.x) * v.z * UNIT : n.z >= 0 ? CENTER.front + v.x * UNIT : CENTER.back - v.x * UNIT;
      uv[(i + k) * 2] = x / W; uv[(i + k) * 2 + 1] = 1 - (BASE - v.y * UNIT) / H;
    });
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  g.setIndex([...outside, ...inside]);
  g.addGroup(0, outside.length, 0); g.addGroup(outside.length, inside.length, 1);
  return g;
}

/** Սուրբ Գեղարդ. ձևը՝ Sculta-ով տիրոջ նկարի եզրագծերից, մակերեսը՝ նույն նկարից։ */
export async function buildLance(bench: Bench) {
  const { root, disposables, controls, fit, loadTexture, photoMaterial } = bench;
  const [map, model] = await Promise.all([loadTexture("/vessels/geghard.webp"), new GLTFLoader().loadAsync("/vessels/geghard.glb")]);
  const iron = photoMaterial(map, { metalness: 0.55, roughness: 0.5, bumpScale: 1.1, envMapIntensity: 1.1, color: 0xffffff });
  const dark = new MeshStandardMaterial({ color: 0x0d0b0a, roughness: 1, side: DoubleSide });
  disposables.push(dark);
  const lance = new Group(), scale = HEIGHT / TALL;
  model.scene.updateMatrixWorld(true);
  model.scene.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    const g = wrap(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    disposables.push(g, mesh.geometry, mesh.material as MeshStandardMaterial);
    lance.add(new Mesh(g, [iron, dark]));
  });
  lance.scale.setScalar(scale);
  const shadow = contactShadow(0.3);
  root.add(lance, shadow);
  controls.maxPolarAngle = Math.PI - 0.5; // տակից երևում է սնամեջ կոթառը
  bench.target = new Vector3(0, HEIGHT / 2, 0);
  bench.distance = fit(HEIGHT * 1.05, 0.9);
}

// Ինչ է անում այս ֆայլը. Սուրբ Գեղարդի մոդելը (geghard.glb + geghard.webp). կանչում է build.ts-ը։
