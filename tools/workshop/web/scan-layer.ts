// Սկանը 3D էկրանին՝ կիսաթափանցիկ, մեր մասերի տակ։
import { Box3, DoubleSide, Group, Mesh, MeshBasicMaterial, Plane, Quaternion, Vector3, type BufferGeometry, type Raycaster } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { groundOf } from "./ground";
import { server } from "./server";
import { store } from "./store";
import type { Scan, Space, V3 } from "./types";

const UP = new Vector3(0, 1, 0);
/** Նոր սկանը. `up`-ը գիտենալիս միանգամից ուղիղ է կանգնում։ */
export const freshScan = (file: string, up: V3 | null = null): Scan => ({ file, at: [0, 0, 0], scale: 0, turn: 0, tilt: up ? (new Quaternion().setFromUnitVectors(new Vector3(...up), UP).toArray() as Scan["tilt"]) : [0, 0, 0, 1], cut: 0, clear: 0 });
const turnOf = (scan: Scan) => new Quaternion().setFromAxisAngle(UP, (scan.turn * Math.PI) / 180);

/** Սկանի սկզբնական տեղը. հատակը՝ գետնին, մեջտեղը՝ կենտրոնում, չափը՝ մոտավոր, մինչև մարդը չափի։ */
function settle(geometry: BufferGeometry, scan: Scan, space: Space): Scan {
  const at = geometry.attributes.position, step = Math.max(1, Math.floor(at.count / 6000)), lists: [number[], number[]] = [[], []];
  const p = new Vector3(), { tilt, y, turn } = groundOf(geometry, new Quaternion(...scan.tilt)), whole = turnOf({ ...scan, turn }).multiply(tilt);
  for (let i = 0; i < at.count; i += step) { p.fromBufferAttribute(at, i).applyQuaternion(whole); lists[0].push(p.x); lists[1].push(p.z); }
  for (const list of lists) list.sort((a, b) => a - b);
  const pick = (axis: 0 | 1, share: number) => lists[axis][Math.floor((lists[axis].length - 1) * share)];
  const wide = Math.max(pick(0, 0.93) - pick(0, 0.07), pick(1, 0.93) - pick(1, 0.07)) || 1, scale = (space === "out" ? 16 : 12) / wide;
  return { ...scan, turn: Math.round(turn * 10) / 10, tilt: tilt.toArray() as Scan["tilt"], scale, at: [(-scale * (pick(0, 0.93) + pick(0, 0.07))) / 2, -scale * y, (-scale * (pick(1, 0.93) + pick(1, 0.07))) / 2] };
}

export class ScanLayer {
  readonly group = new Group();
  private file = "";
  private mesh: Mesh<BufferGeometry, MeshBasicMaterial> | null = null;
  private planes = [new Plane(new Vector3(1, 0, 0)), new Plane(new Vector3(-1, 0, 0)), new Plane(new Vector3(0, 0, 1)), new Plane(new Vector3(0, 0, -1)), new Plane(new Vector3(0, -1, 0))];
  constructor(private redraw: () => void) {}

  sync(id: string, space: Space, scan: Scan | undefined, ghost: number) {
    const file = scan ? `${id}/${scan.file}` : "";
    if (file !== this.file) { this.file = file; this.clear(); if (scan) void this.load(file, id, space, scan); }
    this.group.visible = Boolean(scan && scan.scale && ghost > 0.01);
    if (!scan || !this.mesh) return;
    this.group.position.set(...scan.at);
    this.group.quaternion.copy(turnOf(scan)).multiply(new Quaternion(...scan.tilt));
    this.group.scale.setScalar(scan.scale || 1);
    const { material } = this.mesh, full = ghost > 0.97;
    if (material.transparent === full) { material.transparent = !full; material.needsUpdate = true; }
    material.opacity = ghost;
    const wide = scan.cut || 1e5;
    this.planes.forEach((plane, i) => { plane.constant = i < 4 ? wide : scan.clear || 1e5; });
  }
  private async load(file: string, id: string, space: Space, scan: Scan) {
    try {
      const { scene } = await new GLTFLoader().loadAsync(server.file(id, scan.file));
      if (this.file !== file) return;
      scene.traverse((node) => { if (node instanceof Mesh && !this.mesh) { const map = node.material.map; this.mesh = new Mesh(node.geometry, new MeshBasicMaterial({ map, color: map ? "#ffffff" : "#c9b8a0", side: DoubleSide, clippingPlanes: this.planes })); } });
      if (!this.mesh) return;
      this.group.add(this.mesh);
      if (!scan.scale) store.scan(space, settle(this.mesh.geometry, scan, space)); else store.set({});
      this.redraw();
    } catch { if (this.file === file) { this.file = ""; store.say("Սկանը չբացվեց։ Փակիր ու նորից բացիր եկեղեցին։"); } }
  }
  private clear() { if (!this.mesh) return; this.group.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.map?.dispose(); this.mesh.material.dispose(); this.mesh = null; }

  /** Մատի տակի կետը սկանի վրա (կտրված մասերը չեն հաշվվում)։ */
  hit(ray: Raycaster): V3 | null {
    if (!this.mesh || !this.group.visible) return null;
    const hit = ray.intersectObject(this.mesh).find(({ point }) => this.planes.every((plane) => plane.distanceToPoint(point) >= 0));
    return hit ? hit.point.toArray() : null;
  }
  box() { return this.mesh && this.group.visible ? new Box3().setFromObject(this.mesh) : null; }
}

/** Երկու կետի արանքն իրականում `meters` է. ամբողջ սկանը բերվում է այդ չափին։ */
export function measured(scan: Scan, [a, b]: readonly V3[], meters: number): Scan {
  const ratio = meters / Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  return { ...scan, scale: scan.scale * ratio, at: scan.at.map((v) => v * ratio) as V3, cut: scan.cut * ratio, clear: scan.clear * ratio, measured: true };
}
/** Գետնի երեք կետից՝ սկանը դառնում է հորիզոնական և իջնում գետնին։ */
export function levelled(scan: Scan, points: readonly V3[]): Scan | null {
  const [a, b, c] = points.map((point) => new Vector3(...point)), up = b.clone().sub(a).cross(c.clone().sub(a));
  if (up.length() < 0.05) return null;
  up.normalize();
  if (up.y < 0) up.negate();
  const fix = new Quaternion().setFromUnitVectors(up, UP), turn = turnOf(scan), at = new Vector3(...scan.at);
  const tilt = turn.clone().invert().multiply(fix).multiply(turn).multiply(new Quaternion(...scan.tilt)), low = a.clone().sub(at).applyQuaternion(fix).add(at).y;
  return { ...scan, tilt: tilt.toArray() as Scan["tilt"], at: [scan.at[0], scan.at[1] - low, scan.at[2]] };
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս, չափում և ուղղում է սկանը. կանչում են stage.ts-ը, stage-input.ts-ը և scan.tsx-ը։
