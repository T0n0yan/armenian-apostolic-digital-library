// Եկեղեցու իսկական ներսը պատրաստի GLB-ից (scripts/church3d/narekatsi-room)՝ նախապես հաշված լույսով։
import { BufferAttribute, CanvasTexture, Group, Mesh, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3, type BufferGeometry, type Texture } from "three";
import { createGlbLoader } from "../glb-loader";
import { drawSurface } from "./surfaces";

const URLS = import.meta.glob<string>("../rooms/*.glb", { eager: true, query: "?url", import: "default" });
/** Լույսի ամենամեծ արժեքը և նյութի կոորդինատների չափը. նույն թվերն են build.mjs-ում (LIMIT, SPAN)։ */
const LIMIT = 1.4, SPAN = 32;

export type RoomShell = {
  group: Group;
  /** Մոմերի և լամպերի տեղերը՝ շողի համար։ */
  glows: { small: Vector3[]; large: Vector3[] };
  /** «Վերևից» տեսքում տանիքը, ջահերը և պատերի վերևը թաքնված են, որ ներսը երևա։ */
  setOpen(open: boolean): void;
};

/** `pictures`՝ սրբապատկերների լուսանկարների թղթապանակը, `redraw`՝ երբ նկարը հասավ, `onShare`՝ ֆայլի որ մասն է եկել (0–1)։ */
export async function loadRoom(id: string, pictures: string, redraw: () => void, onShare: (share: number) => void): Promise<RoomShell> {
  const { scene } = await createGlbLoader().loadAsync(URLS[`../rooms/${id}.glb`], (event) => { if (event.lengthComputable) onShare(Math.min(1, event.loaded / event.total)); });
  const group = new Group(), high: Mesh[] = [], caps: Mesh[] = [], skins: MeshBasicMaterial[] = [];
  const dress = (map: Texture, wrap: boolean) => {
    if (wrap) { map.wrapS = map.wrapT = RepeatWrapping; map.repeat.setScalar(SPAN); map.offset.setScalar(-SPAN / 2); }
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  const maps = new Map<string, Texture | null>();
  const mapOf = (name: string) => {
    if (!maps.has(name)) {
      const canvas = name.startsWith("pic-") ? null : drawSurface(name);
      maps.set(name, name.startsWith("pic-") ? dress(new TextureLoader().load(`${pictures}/${name.slice(4)}.webp`, redraw), true) : canvas && dress(new CanvasTexture(canvas), true));
    }
    return maps.get(name)!;
  };
  for (const node of [...scene.children]) node.traverse((mesh) => {
    if (!(mesh instanceof Mesh)) return;
    const name = (mesh.material as { name: string }).name, geometry = mesh.geometry as BufferGeometry, packed = geometry.attributes.color;
    // Լույսը ֆայլում արմատով է պահված. այստեղ վերադարձնում ենք իսկական արժեքը
    const light = new Float32Array(packed.count * 3);
    for (let i = 0; i < packed.count; i++) light.set([packed.getX(i), packed.getY(i), packed.getZ(i)].map((v) => v * v * LIMIT), i * 3);
    geometry.setAttribute("color", new BufferAttribute(light, 3));
    mesh.updateWorldMatrix(true, false);
    const made = new Mesh(geometry, new MeshBasicMaterial({ map: mapOf(name), vertexColors: true }));
    made.applyMatrix4(mesh.matrixWorld);
    group.add(made);
    if (node.name.startsWith("top-")) high.push(made);
    if (node.name.startsWith("cut-")) caps.push(made);
    if (name !== "glow" && name !== "glass") skins.push(made.material);
  });
  const points = (list: unknown) => (list as number[][]).map((p) => new Vector3(...p));
  return { group, glows: { small: points(scene.userData.flames), large: points(scene.userData.bulbs) }, setOpen(open) {
    for (const mesh of high) mesh.visible = !open;
    for (const mesh of caps) mesh.visible = open;
    for (const skin of skins) skin.color.setScalar(open ? 1.35 : 1); // վերևից լույսն էլ է վերևից ընկնում
  } };
}

// Ինչ է անում այս ֆայլը. բեռնում է եկեղեցու իր ներսը և հագցնում քարն ու փայտը. կանչում է inside-stage.tsx-ը։
