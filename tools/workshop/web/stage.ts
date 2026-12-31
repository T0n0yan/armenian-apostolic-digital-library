// 3D էկրանը՝ եկեղեցու մասերը, լույսը, տեսախցիկը։ Նկարվում է միայն փոփոխության պահին, որ հեռախոսը չտաքանա։
import { Box3, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MOUSE, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, TextureLoader, TOUCH, Vector3, WebGLRenderer, type Material } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { wrapStone } from "../../../app/church3d/stone";
import { itemOf } from "./catalog";
import { Handles } from "./handles";
import { materialOf } from "./looks";
import { finishLine, Marks } from "./marks";
import { ScanLayer } from "./scan-layer";
import { server } from "./server";
import { build, holesOf } from "./shapes";
import { Input } from "./stage-input";
import { store } from "./store";
import type { Part } from "./types";

const EYE = 1.65;
export class Stage {
  readonly canvas = document.createElement("canvas");
  readonly camera = new PerspectiveCamera(42, 1, 0.1, 900);
  readonly parts = new Group();
  readonly scan = new ScanLayer(() => this.draw());
  readonly controls: OrbitControls;
  readonly walk = { turn: 0, tilt: 0 };
  readonly finish = finishLine;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private sun = new DirectionalLight("#fff3dc", 2.4);
  private marks = new Marks();
  private handles: Handles;
  private input: Input;
  private built = new Map<string, { key: string; group: Group }>();
  private images = new Map<string, Material>();
  private frame = 0;
  private seen = { mode: "build", space: "out", id: "" };
  private count = 0;
  private quit: () => void;

  constructor(private host: HTMLElement) {
    this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.localClippingEnabled = true;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.scene.background = new Color("#efe5cd");
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 120 });
    this.sun.shadow.normalBias = 0.05;
    this.sun.position.set(24, 38, 20);
    this.scene.add(new HemisphereLight("#fdf6e6", "#a48f74", 1.7), this.sun, this.scan.group, this.parts, this.marks.group);
    host.append(this.canvas);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { maxPolarAngle: Math.PI / 2 - 0.01, minDistance: 1, maxDistance: 180, zoomToCursor: true });
    this.controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };
    this.controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
    this.controls.addEventListener("change", () => this.draw());
    this.handles = new Handles(host, this.camera);
    this.input = new Input(this);
    const size = new ResizeObserver(() => this.fit());
    size.observe(host);
    const off = store.subscribe(() => this.sync());
    store.look = (way) => this.show(way);
    this.quit = () => { size.disconnect(); off(); };
    this.fit(); this.sync(); this.show("all");
  }
  dispose() { this.quit(); this.input.dispose(); this.controls.dispose(); cancelAnimationFrame(this.frame); this.renderer.dispose(); this.host.replaceChildren(); }

  private fit() { const { clientWidth: w, clientHeight: h } = this.host; if (!w || !h) return; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = w < h ? 55 : 42; this.camera.updateProjectionMatrix(); this.draw(); }
  draw() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.marks.scale(this.reach(7));
      this.renderer.render(this.scene, this.camera);
      this.handles.place();
      const { x, z } = this.camera.position, { target } = this.controls;
      store.view = (Math.atan2(x - target.x, z - target.z) * 180) / Math.PI;
    });
  }
  /** Քանի մետր է էկրանի `pixels` կետը՝ նայած տեղում։ */
  reach(pixels: number) { return (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.position.distanceTo(this.controls.target) * pixels) / this.host.clientHeight; }

  // ---------- եկեղեցին ----------
  private image(part: Part) {
    const { project } = store.state, guide = itemOf(part.space, part.type)?.guide, key = `${part.image}|${guide}`, old = this.images.get(key);
    if (old) return old;
    const material = new MeshBasicMaterial({ color: part.image ? "#ffffff" : "#d8cbb0", side: guide ? 2 : 0, transparent: guide, opacity: guide ? 0.72 : 1 });
    if (part.image && project) material.map = new TextureLoader().load(server.file(project.id, part.image), (map) => { map.colorSpace = SRGBColorSpace; material.needsUpdate = true; this.draw(); });
    this.images.set(key, material);
    return material;
  }
  private sync() {
    const { project, space, mode, line, picks, ghost } = store.state;
    if (!project) return;
    const shown = project.parts.filter((part) => part.space === space), live = new Set(shown.map((part) => part.id)), under = new Map<string, Part[]>(), cuts = new Set<string>(), holes = new Map<string, ReturnType<typeof holesOf>["holes"]>();
    for (const part of shown) if (part.on) under.set(part.on, [...(under.get(part.on) ?? []), part]);
    for (const part of shown) { const found = holesOf(part, under.get(part.id) ?? []); if (found.holes.size) holes.set(part.id, found.holes); for (const id of found.cut) cuts.add(id); }
    for (const [id, { group }] of this.built) if (!live.has(id)) { this.drop(group); this.built.delete(id); }
    for (const part of shown) {
      const mine = holes.get(part.id), key = JSON.stringify([part.type, part.size, part.look, part.look2, part.count, part.points, part.image, cuts.has(part.id), mine ? [...mine] : 0]), old = this.built.get(part.id);
      let group = old?.group;
      if (!group || old!.key !== key) {
        if (group) this.drop(group);
        group = new Group();
        for (const { look, geometry } of build(part, mine, cuts.has(part.id))) {
          const picture = look === "image", mesh = new Mesh(picture ? pictured(geometry) : wrapStone(geometry), picture ? this.image(part) : materialOf(look));
          mesh.castShadow = space === "out" && !picture; mesh.receiveShadow = !picture; mesh.userData.part = part.id;
          group.add(mesh);
        }
        this.parts.add(group);
        this.built.set(part.id, { key, group });
      }
      group.position.set(...part.at);
      group.rotation.y = (part.rot * Math.PI) / 180;
    }
    this.scan.sync(project.id, space, project.scans[space], ghost);
    this.parts.visible = mode !== "measure" && mode !== "level"; // սկանը չափելիս մեր մասերը չեն խանգարում
    this.marks.sync(mode === "build" ? store.part() : undefined, line, picks);
    if (mode !== this.seen.mode || space !== this.seen.space || project.id !== this.seen.id) { const before = this.seen; this.seen = { mode, space, id: project.id }; if (mode === "walk") this.enter(); else if (before.mode === "walk" || before.space !== space || before.id !== project.id) this.show("all"); if (mode === "draw") this.show("top"); if (mode === "measure" || mode === "level") this.show("all"); }
    // Նոր մասը կադրից դուրս է (օրինակ՝ գմբեթը)՝ տեսախցիկը հեռանում է
    if (live.size > this.count && mode === "build" && !this.whole()) this.show("all");
    this.count = live.size;
    this.draw();
  }
  private whole() { this.camera.updateMatrixWorld(); const { min, max } = this.bounds(); return [min.x, max.x].every((x) => [min.y, max.y].every((y) => [min.z, max.z].every((z) => { const p = new Vector3(x, y, z).project(this.camera); return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1; }))); }
  private drop(group: Group) { this.parts.remove(group); for (const child of group.children) if (child instanceof Mesh) child.geometry.dispose(); }

  // ---------- տեսախցիկ ----------
  private bounds() { const box = this.parts.visible ? new Box3().setFromObject(this.parts) : new Box3(); return box.isEmpty() ? this.scan.box() ?? new Box3(new Vector3(-7, 0, -7), new Vector3(7, 6, 7)) : box; }
  show(way: "all" | "front" | "side" | "top") {
    if (store.state.mode === "walk") return;
    const box = this.bounds(), mid = box.getCenter(new Vector3()), size = box.getSize(new Vector3()), from = { all: [0.75, 0.62, 1], front: [0, 0.12, 1], side: [1, 0.12, 0], top: [0, 1, 0.001] }[way];
    // Ամբողջ եկեղեցին՝ կադրում, ինչ կողմից էլ նայես
    const tall = Math.tan((this.camera.fov * Math.PI) / 360), flat = Math.hypot(size.x, size.z), up = way === "top" ? size.z : size.y + (way === "all" ? flat * 0.5 : 0), across = { all: flat, front: size.x, side: size.z, top: size.x }[way];
    const far = Math.max(up / 2 / tall, across / 2 / (tall * this.camera.aspect)) * 1.12 + (way === "all" ? flat * 0.08 : { front: size.z, side: size.x, top: size.y }[way] / 2);
    this.controls.target.copy(mid);
    this.camera.position.copy(mid).add(new Vector3(...from).normalize().multiplyScalar(far));
    this.controls.update();
    this.draw();
  }
  /** Քայլել՝ մարդու աչքի բարձրությունից։ */
  private enter() { const box = this.bounds(), mid = box.getCenter(new Vector3()), inside = store.state.space === "in"; this.camera.position.set(mid.x, box.min.y + EYE, inside ? box.max.z - 1.2 : box.max.z + 9); this.look(0, inside ? 4 : 10); }
  look(turn: number, tilt: number) { Object.assign(this.walk, { turn, tilt: Math.max(-80, Math.min(85, tilt)) }); this.camera.rotation.set((this.walk.tilt * Math.PI) / 180, (turn * Math.PI) / 180, 0, "YXZ"); this.draw(); }
  step(point: Vector3) { this.camera.position.set(point.x, point.y + EYE, point.z); this.draw(); }
  /** Փոքր նկար՝ ցանկի քարտի համար։ */
  cover() { return new Promise<Blob | null>((done) => { this.marks.group.visible = false; this.renderer.render(this.scene, this.camera); const small = document.createElement("canvas"), { width: w, height: h } = this.canvas, side = Math.min(w, h * 1.4); small.width = 560; small.height = 400; small.getContext("2d")!.drawImage(this.canvas, (w - side) / 2, (h - side / 1.4) / 2, side, side / 1.4, 0, 0, 560, 400); this.marks.group.visible = true; this.draw(); small.toBlob(done, "image/jpeg", 0.82); }); }
}

/** Նկարի կոորդինատները՝ ամբողջ կտորի վրայով։ */
export function pictured(geometry: Mesh["geometry"]) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!, at = geometry.attributes.position, flat = max.y - min.y < 0.01, uv = at.clone();
  const list = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) list.set([(at.getX(i) - min.x) / (max.x - min.x), flat ? 1 - (at.getZ(i) - min.z) / (max.z - min.z) : (at.getY(i) - min.y) / (max.y - min.y)], i * 2);
  geometry.setAttribute("uv", new (uv.constructor as new (array: Float32Array, size: number) => typeof uv)(list, 2));
  return geometry;
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս եկեղեցին 3D-ով. կանչում է editor.tsx-ը։
