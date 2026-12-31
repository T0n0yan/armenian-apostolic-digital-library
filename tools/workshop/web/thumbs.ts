// Մասերի փոքր նկարները կոճակների վրա՝ նկարված հենց իրենց 3D ձևից։
import { AmbientLight, Box3, DirectionalLight, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { wrapStone } from "../../../app/church3d/stone";
import type { Item } from "./catalog";
import { materialOf } from "./looks";
import { build } from "./shapes";

const ready = new Map<string, string>();
let tools: { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera } | null = null;

export function thumb(item: Item): string {
  const key = `${item.space}:${item.type}`, old = ready.get(key);
  if (old) return old;
  if (!tools) {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new Scene(), sun = new DirectionalLight("#fff6e4", 2.6);
    renderer.setSize(160, 160, false);
    sun.position.set(3, 5, 4);
    scene.add(new AmbientLight("#fff3e0", 1.6), sun);
    tools = { renderer, scene, camera: new PerspectiveCamera(28, 1, 0.01, 200) };
  }
  const { renderer, scene, camera } = tools, group = new Group(), paper = new MeshBasicMaterial({ color: "#e4d6b6", side: 2 });
  for (const { look, geometry } of build({ id: "", type: item.type, space: item.space, at: [0, 0, 0], rot: 0, size: item.size, look: item.look, look2: item.look2, count: item.count?.[1] })) group.add(new Mesh(look === "image" ? geometry : wrapStone(geometry), look === "image" ? paper : materialOf(look)));
  scene.add(group);
  const box = new Box3().setFromObject(group), mid = box.getCenter(new Vector3()), far = (box.getSize(new Vector3()).length() / 2 / Math.tan((14 * Math.PI) / 180)) * 0.98;
  camera.position.copy(mid).add(new Vector3(0.7, 0.5, 1).normalize().multiplyScalar(far));
  camera.lookAt(mid);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/png");
  scene.remove(group);
  for (const child of group.children) (child as Mesh).geometry.dispose();
  ready.set(key, url);
  return url;
}

// Ինչ է անում այս ֆայլը. նկարում է մասի կոճակի պատկերը. կանչում է tray.tsx-ը։
