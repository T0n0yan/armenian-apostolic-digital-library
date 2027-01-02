// Եկեղեցիների դրսի պատրաստի մոդելները (GLB, scripts/church3d)՝ բեռնել, քարաշարը դնել, մաքրել։
import { CanvasTexture, Mesh, RepeatWrapping, SRGBColorSpace, type BufferGeometry, type Group, type MeshStandardMaterial, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { drawStone, stoneOf, wrapStone, type StoneKind } from "./stone";

/**
 * Մոդելների հասցեները. ամեն տարբերակ իր անունն ունի (`/assets/narekatsi-….glb`), ուստի հին բաց էջը նոր մոդել չի ստանում
 * (2026-12-25. հին կոդը նոր քարաշարը չէր ճանաչում, և պատերը հարթ էին)։
 */
const URLS = import.meta.glob<string>("./models/*.glb", { eager: true, query: "?url", import: "default" });

/** Ֆայլն այլևս չկա՝ կայքը թարմացվել է, իսկ էջը հին է. root.tsx-ը այն մեկ անգամ վերաբեռնում է։ */
const refreshIfOld = (error: unknown) => {
  if ((error as { response?: Response } | null)?.response?.status === 404) window.dispatchEvent(new Event("vite:preloadError"));
};

/** `sharp`՝ որքան սուր պահել հյուսվածքը թեք մակերեսներին (սարքի առավելագույնը), `dress`՝ ինչ ավելացնել ամեն նյութին (գիշերային լույսը)։ */
export function createModels(sharp: number, dress: (material: MeshStandardMaterial) => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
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
    /** Քարաշարը և գիշերային լույսը՝ առանձին նյութին (խաչքարեր, pieces-scene.ts)։ */
    stone(material: MeshStandardMaterial) {
      const kind = stoneOf(material.name);
      material.map = kind && texture(kind);
      material.flatShading = true;
      dress(material);
    },
    /** `onShare`՝ ֆայլի որ մասն է արդեն եկել (0–1)։ */
    load(id: string, onShare?: (share: number) => void) {
      const old = ready.get(id);
      if (old) return old;
      const next = loader.loadAsync(URLS[`./models/${id}.glb`], (event) => { if (event.lengthComputable) onShare?.(Math.min(1, event.loaded / event.total)); }).then(async ({ scene: model }) => {
        let oak: MeshStandardMaterial | undefined;
        model.traverse((node: Object3D) => {
          if (!(node instanceof Mesh)) return;
          const material = node.material as MeshStandardMaterial;
          const kind = stoneOf(material.name || node.name);
          // `_round`՝ կլոր թմբուկ մոդելի կենտրոնում (scripts/church3d/vank.py)
          node.geometry = wrapStone(node.geometry as BufferGeometry, kind === "black" || material.name.endsWith("_round"), material.name.startsWith("oakacross"));
          material.map = kind && texture(kind);
          if (kind === "oak") oak = material;
          material.flatShading = true;
          dress(material);
          node.castShadow = true;
          node.receiveShadow = true;
        });
        // Նարեկացու դռան փորագրությունը բեռնվում է միայն այդ եկեղեցու հետ
        if (oak) model.add((await import("./narekatsi-door/door")).dressDoor(oak, sharp, dress));
        return model;
      });
      ready.set(id, next);
      next.catch((error) => { ready.delete(id); refreshIfOld(error); });
      return next;
    },
    dispose() {
      for (const item of ready.values()) void item.then((model) => model.traverse((node) => { if (node instanceof Mesh) { const material = node.material as MeshStandardMaterial; node.geometry.dispose(); material.map?.dispose(); material.dispose(); } })).catch(() => undefined);
    },
  };
}

// Ինչ է անում այս ֆայլը. բեռնում է եկեղեցիների դրսի մոդելները և հագցնում քարաշարը. կանչում է types-viewer.ts-ը։
