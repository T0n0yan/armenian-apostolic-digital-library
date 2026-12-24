// Եկեղեցիների դրսի պատրաստի մոդելները (GLB, scripts/church3d)՝ բեռնել, քարաշարը դնել, մաքրել։
import { CanvasTexture, Mesh, RepeatWrapping, SRGBColorSpace, type BufferGeometry, type Group, type MeshStandardMaterial, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { drawStone, stoneOf, wrapStone, type StoneKind } from "./stone";

/** Մոդելը փոխելիս մեծացնել `v`-ն. ֆայլերը բրաուզերում պահվում են մեկ տարի (public/_headers)։ */
const url = (id: string) => `/church3d/types/${id}.glb?v=5`;

/** `sharp`՝ որքան սուր պահել հյուսվածքը թեք մակերեսներին (սարքի առավելագույնը)։ */
export function createModels(sharp: number) {
  const loader = new GLTFLoader();
  const ready = new Map<string, Promise<Group>>();
  const maps = new Map<StoneKind, CanvasTexture>();

  const texture = (kind: StoneKind) => {
    const old = maps.get(kind);
    if (old) return old;
    const { canvas, repeat } = drawStone(kind);
    const map = new CanvasTexture(canvas);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.setScalar(repeat);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = Math.min(8, sharp);
    maps.set(kind, map);
    return map;
  };

  return {
    load(id: string) {
      const old = ready.get(id);
      if (old) return old;
      const next = loader.loadAsync(url(id)).then(({ scene: model }) => {
        model.traverse((node: Object3D) => {
          if (!(node instanceof Mesh)) return;
          const material = node.material as MeshStandardMaterial;
          const kind = stoneOf(material.name || node.name);
          node.geometry = wrapStone(node.geometry as BufferGeometry);
          material.map = kind && texture(kind);
          material.flatShading = true;
          node.castShadow = true;
          node.receiveShadow = true;
        });
        return model;
      });
      ready.set(id, next);
      next.catch(() => ready.delete(id));
      return next;
    },
    dispose() {
      for (const item of ready.values()) void item.then((model) => model.traverse((node) => { if (node instanceof Mesh) { node.geometry.dispose(); (node.material as MeshStandardMaterial).dispose(); } })).catch(() => undefined);
      for (const map of maps.values()) map.dispose();
    },
  };
}

// Ինչ է անում այս ֆայլը. բեռնում է եկեղեցիների դրսի մոդելները և հագցնում քարաշարը. կանչում է types-viewer.ts-ը։
