import { BufferGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type Material } from "three";
import { scaleAt, quillAt, leafAt, bandAt, filigreeAt, paint, patinated, hammered } from "./patterns";
import { pause, TAU } from "./util";

export type Ctx = {
  root: Group;
  height: number;
  track: (item: { dispose: () => void }) => void;
  tick: ((t: number, dt: number) => void)[];
  shadow: (radius: number) => Mesh;
  /** Թույլ հեռախոս (quality.ts)՝ նախշերը կիսով չափ նկարով, մարմինը՝ քիչ կտորներով։ */
  light: boolean;
};

/** Աղավնու բոլոր մասերին ընդհանուր՝ մոդելը, նյութերը և ավելացնելու ֆունկցիաները։ */
export async function createKit(ctx: Ctx) {
  const own = <T extends { dispose: () => void }>(m: T) => { ctx.track(m); return m; };
  const add = (geometry: BufferGeometry, material: Material | Material[], parent: Group) => {
    ctx.track(geometry);
    const mesh = new Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  };
  const beads = (parent: Group, material: Material, r: number, list: Vector3[]) => {
    const g = own(new SphereGeometry(r, 10, 8));
    const mesh = new InstancedMesh(g, material, list.length);
    const m = new Matrix4();
    list.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); mesh.setMatrixAt(i, m); });
    parent.add(mesh);
    return mesh;
  };
  const ring = (n: number, r: number, y: number) => Array.from({ length: n }, (_, i) => new Vector3(r * Math.cos((i / n) * TAU), y, -r * Math.sin((i / n) * TAU)));

  const TOP = 98.5;
  const k = ctx.height / TOP;
  const model = new Group();
  model.scale.setScalar(k);
  ctx.root.add(model);

  // Նյութեր
  const draw: typeof paint = (w, h, fn, alpha) => ctx.light ? paint(w / 2, h / 2, fn, alpha) : paint(w, h, fn, alpha);
  const ham = hammered();
  for (const t of [ham.map, ham.bumpMap, ham.aoRough]) { own(t); t.repeat.set(6, 2); }
  const polished = own(patinated(ham, 0.4, { roughness: 0.6, envMapIntensity: 1.05 }));
  const satin = own(patinated(ham, 0.8, { roughness: 1, envMapIntensity: 0.9 }));
  const dark = own(new MeshStandardMaterial({ color: 0x2e2d2c, metalness: 0.9, roughness: 0.6, envMapIntensity: 0.35, side: DoubleSide }));
  await pause();
  const scales = draw(512, 512, (u, v) => scaleAt(u * 4, v * 4));
  await pause();
  const quill = draw(256, 1024, (u, v) => quillAt(u * 2 - 1, v));
  await pause();
  const band = draw(2048, 192, bandAt);
  await pause();
  const fili = draw(2048, 288, filigreeAt, true);
  await pause();
  const leafTex = draw(256, 512, (u, v) => leafAt(u * 2 - 1, v));
  for (const t of [scales, quill, band, fili, leafTex]) { own(t.map); own(t.bumpMap); own(t.aoRough); }
  const plumage = own(patinated(scales, 3.2));
  const quillMat = own(patinated(quill, 3, { side: DoubleSide }));
  const leafMat = own(patinated(leafTex, 3, { side: DoubleSide }));
  const bandMat = own(patinated(band, 4));
  const filiMat = own(patinated(fili, 4, { alphaTest: 0.5, side: DoubleSide }));
  const octagon = own(patinated(ham, 0.5, { roughness: 0.75, flatShading: true }));
  const garnet = own(new MeshStandardMaterial({ color: 0x6e0f12, metalness: 0.2, roughness: 0.12, envMapIntensity: 1.4 }));
  const oil = own(new MeshStandardMaterial({ color: 0x7a4a0c, metalness: 0.2, roughness: 0.04, envMapIntensity: 1.6 }));
  const eyeMat = own(new MeshStandardMaterial({ color: 0x2c2925, metalness: 0.8, roughness: 0.15, envMapIntensity: 1.3 }));

  return { light: ctx.light, model, k, top: TOP, add, beads, ring, polished, satin, dark, fili, plumage, quillMat, leafMat, bandMat, filiMat, octagon, garnet, oil, eyeMat };
}
export type Kit = Awaited<ReturnType<typeof createKit>>;

// Ինչ է անում այս ֆայլը. նյութերը, մոդելի խումբը և ավելացնելու օգնականները. օգտագործում է aghavni.ts-ը։
