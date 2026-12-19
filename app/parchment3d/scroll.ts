// Մագաղաթը որպես three.js խումբ. երկու գլան (Sculta GLB), փաթաթված թուղթ, ժապավեն և մոմե կնիք։
//   const scroll = await createParchmentScroll(renderer, { maxSpan: 0.8 }); scene.add(scroll.group);
//   scroll.setSeal(1) — կնիքը կոտրված, scroll.setOpen(1) — ամբողջովին բացված։
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { fillPaper, paperIndex, paperLayout, paperUV, type PaperLayout } from "./paper";
import { ribbonLoop, ribbonMaterial, ribbonTail } from "./ribbon";
import { paintParchment } from "./texture";

export type ScrollOptions = { maxSpan: number; height: number; anchored?: boolean; lite?: boolean; sealTurn?: number };

export type ParchmentScroll = {
  group: THREE.Group;
  setOpen(open: number): PaperLayout;
  /** 0՝ կնիքը և ժապավենը տեղում, 1՝ կոտրված և ընկած */
  setSeal(broken: number): void;
  dispose(): void;
};

const smooth = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

export async function createParchmentScroll(renderer: THREE.WebGLRenderer, options: ScrollOptions): Promise<ParchmentScroll> {
  const { maxSpan, height, anchored = false, lite = false } = options;
  const loader = new GLTFLoader();
  const [rollerGltf, sealGltf] = await Promise.all([loader.loadAsync("/parchment/roller.glb"), loader.loadAsync("/parchment/seal.glb")]);
  const group = new THREE.Group();
  group.name = "parchment-scroll";
  const disposables: Array<{ dispose(): void }> = [];

  const canvases = paintParchment(renderer.capabilities.maxTextureSize, lite, height);
  const anisotropy = Math.min(lite ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
  const texture = (source: HTMLCanvasElement, color: boolean) => {
    const map = new THREE.CanvasTexture(source);
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = anisotropy;
    disposables.push(map);
    return map;
  };
  const alphaMap = texture(canvases.alpha, false);
  const frontMat = new THREE.MeshStandardMaterial({ name: "parchment-front", map: texture(canvases.front, true), alphaMap, alphaTest: 0.5, roughness: 0.85 });
  const backMat = new THREE.MeshStandardMaterial({ name: "parchment-back", map: texture(canvases.back, true), alphaMap, alphaTest: 0.5, roughness: 0.9, color: 0xe2cc9f });
  disposables.push(frontMat, backMat);

  // Թուղթը. նույն դիրքերը երկու երեսի համար, հետևի նորմալները՝ հակառակ
  const grid = lite ? { segments: 420, rows: 12 } : { segments: 820, rows: 26 };
  const count = (grid.segments + 1) * (grid.rows + 1);
  const positions = new Float32Array(count * 3);
  const backNormals = new Float32Array(count * 3);
  const front = new THREE.BufferGeometry();
  front.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  front.setAttribute("uv", new THREE.BufferAttribute(paperUV(grid), 2));
  front.setIndex(paperIndex(grid, false));
  const back = new THREE.BufferGeometry();
  back.setAttribute("position", front.getAttribute("position"));
  back.setAttribute("uv", front.getAttribute("uv"));
  back.setAttribute("normal", new THREE.BufferAttribute(backNormals, 3));
  back.setIndex(paperIndex(grid, true));
  disposables.push(front, back);
  const frontMesh = new THREE.Mesh(front, frontMat), backMesh = new THREE.Mesh(back, backMat);
  frontMesh.frustumCulled = backMesh.frustumCulled = false;
  group.add(frontMesh, backMesh);

  // Գլանը. ծայրերը GLB-ից (վերևինը՝ խաչով), ձողը՝ թղթի բարձրությամբ
  const parts = Object.fromEntries(["cap_wood", "cap_gold", "cross"].map((name) => [name, rollerGltf.scene.getObjectByName(name) as THREE.Mesh]));
  for (const mesh of Object.values(parts)) disposables.push(mesh.geometry, mesh.material as THREE.Material);
  const walnut = parts.cap_wood.material as THREE.MeshStandardMaterial;
  walnut.envMapIntensity = 0.6;
  const gold = parts.cap_gold.material as THREE.MeshStandardMaterial;
  gold.envMapIntensity = 1.3; gold.roughness = 0.26;
  (parts.cross.material as THREE.MeshStandardMaterial).envMapIntensity = 1.3;
  const end = height / 2 + 0.0055;
  const rod = new THREE.CylinderGeometry(0.0095, 0.0095, 2 * end + 0.004, lite ? 20 : 40, 1, true);
  disposables.push(rod);
  const roller = new THREE.Group();
  const top = new THREE.Group(), bottom = new THREE.Group();
  top.add(parts.cap_wood.clone(), parts.cap_gold.clone(), parts.cross.clone());
  bottom.add(parts.cap_wood.clone(), parts.cap_gold.clone());
  top.position.y = end; bottom.position.y = -end; bottom.rotation.x = Math.PI;
  roller.add(new THREE.Mesh(rod, walnut), top, bottom);
  for (const part of [...top.children, ...bottom.children]) part.position.set(0, 0, 0);
  const left = new THREE.Group(), right = new THREE.Group();
  left.add(roller); right.add(roller.clone());
  group.add(left, right);

  // Ժապավենը և կնիքը՝ փակ վիճակի դիրքով
  const closed = paperLayout(0, maxSpan, anchored);
  const ribbonR = Math.max(closed.rL, closed.rR) + 0.0012;
  const centerX = (closed.xL + closed.xR) / 2;
  const ribbonMat = ribbonMaterial();
  const loop = new THREE.Mesh(ribbonLoop(closed.xL - centerX, closed.xR - centerX, ribbonR), ribbonMat);
  loop.position.x = centerX;
  const seal = new THREE.Group();
  seal.position.set(centerX, 0, ribbonR + 0.0004);
  seal.rotation.z = options.sealTurn ?? 0;
  const tails = [ribbonTail(-1), ribbonTail(1)].map((geometry) => new THREE.Mesh(geometry, ribbonMat));
  const halves = ["seal_left", "seal_right"].map((name) => {
    const half = new THREE.Group();
    const mesh = sealGltf.scene.getObjectByName(name) as THREE.Mesh;
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(Math.PI / 2, 0, 0); // Sculta-ի «վերևը» → դեպի դիտողը
    const mat = mesh.material as THREE.MeshStandardMaterial;
    mat.transparent = true; mat.envMapIntensity = 0.9;
    disposables.push(mesh.geometry, mat);
    half.add(mesh);
    return half;
  });
  seal.add(...tails, ...halves);
  disposables.push(loop.geometry, ribbonMat, ...tails.map((tail) => tail.geometry));
  group.add(loop, seal);

  const update = (open: number) => {
    const layout = fillPaper(positions, grid, open, maxSpan, anchored, height);
    front.getAttribute("position").needsUpdate = true;
    front.computeVertexNormals();
    const normals = front.getAttribute("normal").array as Float32Array;
    for (let i = 0; i < normals.length; i++) backNormals[i] = -normals[i];
    back.getAttribute("normal").needsUpdate = true;
    left.position.set(layout.xL, 0, 0); right.position.set(layout.xR, 0, 0);
    left.rotation.y = -layout.turnsL; right.rotation.y = layout.turnsR;
    return layout;
  };

  update(0);
  return {
    group,
    setOpen: update,
    setSeal(broken: number) {
      const t = Math.min(1, Math.max(0, broken));
      const visible = t < 1;
      loop.visible = seal.visible = visible;
      if (!visible) return;
      // կեսերը բաժանվում են, պտտվում և ընկնում, ժապավենը թուլանում է և անհետանում
      halves.forEach((half, i) => {
        const side = i === 0 ? -1 : 1;
        half.position.set(side * 0.012 * smooth(0, 0.35, t) + side * 0.03 * t * t, -0.32 * t * t, 0.01 * t);
        half.rotation.set(0.9 * t * t, -side * 0.6 * t, side * 0.7 * t);
        ((half.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 1 - smooth(0.55, 1, t);
      });
      tails.forEach((tail) => { tail.position.y = -0.3 * t * t; });
      ribbonMat.opacity = 1 - smooth(0.15, 0.75, t);
      loop.scale.set(1 + 0.12 * t, 1, 1 + 0.25 * t);
      loop.position.y = -0.04 * t * t;
    },
    dispose() { for (const item of disposables) item.dispose(); },
  };
}

// Ինչ է անում այս ֆայլը. հավաքում է մագաղաթի 3D մոդելը (գլաններ, թուղթ, ժապավեն, կնիք) և կառավարում բացումը։ Կանչում է viewer.ts-ը։
