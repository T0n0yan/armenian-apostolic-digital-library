// Եկեղեցական սպասքի 3D դիտիչ։ Մոդելները կառուցվում են իրական լուսանկարից.
// կլոր իրերը՝ պտտման մարմին (պրոֆիլը՝ նկարի եզրագծից, մակերեսը՝ հենց լուսանկարը),
// քշոցը՝ ռելիեֆով սկավառակ (խորության քարտեզից), խաչվառները՝ ծածանվող կտոր (models/)։
import { Box3, Clock, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3, type Texture } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { returnEngine, takeEngine } from "./engine";
import { freeLook } from "./free-look";
import type { VesselId } from "./items";
import type { Bench } from "./models/bench";
import { buildVessel } from "./models/build";
import { HEIGHT } from "./models/types";
import { createPace } from "./pace";
import { photoLoader } from "./photos";
import { createGovernor, PRESETS, startLevel } from "./quality";
import { createStudio } from "./studio";

export { webglAvailable } from "./engine";
export type VesselViewer = { dispose: () => void; setAutoRotate: (on: boolean) => void; reset: () => void; zoom: (by: number) => void; toggleLid?: () => boolean };

/** Փորձարկման համար (դանդաղ բրաուզեր). իրական կայքում՝ 1։ */
const DT_SCALE = (globalThis as { __dtScale?: number }).__dtScale ?? 1;
const TOUCH = ["pointerdown", "pointermove", "wheel", "dblclick", "keydown"] as const;

type Events = {
  /** Առարկան պատրաստ է և երևում է։ */
  onReady: () => void;
  /** Շատ թույլ հեռախոս. ինքնապտույտը կանգնեցվեց։ */
  onStill: () => void;
  /** 3D-ն ընդհատվեց (հեռախոսի հիշողությունը չհերիքեց)։ */
  onLost: () => void;
};

export function createVesselViewer(host: HTMLElement, id: VesselId, { onReady, onStill, onLost }: Events): VesselViewer {
  const engine = takeEngine(), { renderer } = engine;
  const pace = createPace(), wake = () => pace.wake(performance.now());
  const governor = createGovernor(startLevel(renderer), (level) => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PRESETS[level].ratio)); resize();
    if (level < 2) studio.freezeShadow();
    if (level === 0) { controls.autoRotate = false; onStill(); }
  });
  const preset = PRESETS[governor.level];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.ratio));
  renderer.clear();
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.02, 60);
  const studio = createStudio(renderer, scene, camera, engine.room, preset.shadow);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotate = governor.level > 0;
  if (!controls.autoRotate) onStill();
  controls.autoRotateSpeed = 1.1;
  controls.rotateSpeed = 0.7; renderer.domElement.style.touchAction = ""; // OrbitControls-ի «none»-ը հանում ենք. էջում ուղղահայաց սահեցնելը ոլորում է էջը (CSS pan-y), լիէկրանում՝ none

  const root = new Group(); root.visible = false; // թաքցված, մինչև մոդելը ամբողջովին կառուցվի ու տեսախցիկը տեղում լինի
  scene.add(root);
  const look = freeLook(camera, controls, renderer.domElement, root);
  const disposables: { dispose: () => void }[] = [studio, look];
  const tick: ((t: number, dt: number) => void)[] = [];

  const photoMaterial = (map: Texture, extra: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) => {
    const material = new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, metalness: 0.42, roughness: 0.42, envMapIntensity: 0.75, ...extra });
    disposables.push(material);
    return material;
  };
  const loadTexture = photoLoader(renderer, preset, (texture: Texture) => disposables.push(texture));

  const fit = (height: number, width: number) => {
    const v = Math.tan((camera.fov * Math.PI) / 360);
    return Math.max(height / 2 / v, width / 2 / (v * 0.75)) * 1.18;
  };
  const bench: Bench = { renderer, camera, controls, root, disposables, tick, photoMaterial, loadTexture, fit, light: governor.level < 2, pending: [], wake, segs: (n) => Math.max(8, Math.round((n * preset.detail) / 8) * 8), target: new Vector3(0, HEIGHT / 2, 0), distance: 6.4 };

  let closed = false, ready = false;
  const show = () => { root.visible = ready = true; pace.wake(performance.now(), 3500); onReady(); };
  async function build() {
    await buildVessel(bench, id);
    // Մինչ կառուցվում էր, մարդն արդեն ուրիշ առարկա է ընտրել. մաքրել, ինչ ստեղծվեց
    if (closed) { clear(); return; }
    const { target, distance } = bench;
    // Բուրվառը՝ մի քիչ վերևից, որ ամանի մեջ ածուխն ու խունկը երևան։
    // Սկիհը՝ թեթև վերևից, որ ոսկեզօծ ներսը երևա։
    // Տափակ մասնատուփերը՝ վերևից, որ կափարիչի Գառը երևա։
    // Մաղզման՝ վերևից, որ ոսկեզօծ ներսը երևա։
    const dir = new Vector3(0, id === "maghzma" ? 0.95 : id === "masnatup2" || id === "masnatup3" ? 0.85 : id === "burvar" || id === "khnkaman" || id === "tapanak" ? 0.45 : id === "skih2" ? 0.3 : id === "grakal" ? 0.34 : id === "sapor" ? 0.28 : 0.12, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, distance);
    controls.target.copy(target);
    const box = new Box3().setFromObject(root), size = box.getSize(new Vector3());
    look.ready(target, distance, Math.max(size.x, size.z) / 2, box.max.y);
    studio.ready(root, target, Math.max(size.x, size.y, size.z) * 0.62);
    resize();
    // Shader-ները պատրաստվում են գլխավոր հոսքից դուրս, որ էջը այդ ընթացքում ազատ լինի
    root.visible = true;
    const compiled = renderer.compileAsync(scene, camera).catch(() => undefined);
    root.visible = false;
    await Promise.all([compiled, ...bench.pending]);
    if (closed) { clear(); return; }
    show();
  }

  // Վերևից շատ չնայել (ներսը դատարկ է), ներքևից էլ՝ ոչ։
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = Math.PI / 2 + 0.25;

  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Նեղ էկրանին՝ հեռացնել, որ իրը տեղավորվի։
    camera.zoom = Math.min(1, (w / h) * 1.35);
    camera.updateProjectionMatrix();
    look.full(Boolean(host.closest(".church3d-full, :fullscreen")));
    wake(); // չափը փոխելիս canvas-ը դատարկվում է
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  // Օգտատերը սեղմեց՝ ինքնապտույտը դադարում է։
  const stopAuto = () => { controls.autoRotate = false; };
  renderer.domElement.addEventListener("pointerdown", stopAuto);
  renderer.domElement.addEventListener("webglcontextlost", onLost);
  for (const name of TOUCH) renderer.domElement.addEventListener(name, wake, { passive: true });
  const onScroll = () => pace.scrolled(performance.now());
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  // Կարճ հպում (առանց քաշելու)՝ հրել այն, ինչ կախված է (բուրվառը)
  let pressed = { x: 0, y: 0 };
  const press = (event: PointerEvent) => { pressed = { x: event.clientX, y: event.clientY }; };
  const tap = (event: MouseEvent) => {
    if (!bench.push || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 6) return;
    const at = look.touched(event);
    if (at) bench.push(at);
  };
  renderer.domElement.addEventListener("pointerdown", press);
  renderer.domElement.addEventListener("click", tap);

  const clock = new Clock();
  let frame = 0, visible = true, rendered = 0;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(host);
  const loop = (now = performance.now()) => {
    frame = requestAnimationFrame(loop);
    if (!ready || !visible || !pace.due(now, { level: governor.level, spinning: controls.autoRotate, alive: tick.length > 0 })) {
      // Բաց թողնված կադրը (30 կադր) դադար չէ, իսկ երկար կանգառը դանդաղություն չէ
      if (!ready || !visible || now - rendered > 120) { governor.pause(); clock.getDelta(); }
      return;
    }
    rendered = now;
    const dt = Math.min(clock.getDelta(), 0.05 * DT_SCALE);
    const t = clock.elapsedTime;
    controls.update(dt);
    look.step(dt);
    studio.follow(controls.target);
    for (const fn of tick) fn(t, dt);
    renderer.render(scene, camera);
    governor.drawn(now);
  };
  loop();
  void build().catch(() => { if (closed) clear(); else show(); });

  function clear() {
    for (const d of disposables.splice(0)) d.dispose();
    scene.traverse((o) => { if ((o as Mesh).isMesh) (o as Mesh).geometry?.dispose(); });
  }

  return {
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect(); io.disconnect();
      const canvas = renderer.domElement;
      for (const [name, fn] of [["pointerdown", stopAuto], ["pointerdown", press], ["click", tap], ["webglcontextlost", onLost]] as [string, EventListener][]) canvas.removeEventListener(name, fn);
      for (const name of TOUCH) canvas.removeEventListener(name, wake);
      window.removeEventListener("scroll", onScroll, { capture: true });
      controls.dispose();
      closed = true;
      if (ready) clear(); // դեռ կառուցվողը մաքրում է build()-ը
      returnEngine(engine);
    },
    setAutoRotate(on) { controls.autoRotate = on; wake(); },
    reset() { look.home(); wake(); },
    zoom(by) { controls.autoRotate = false; look.zoom(by); wake(); },
    get toggleLid() { const toggle = bench.lidToggle; return toggle && (() => { wake(); return toggle(); }); },
  };
}

// Ինչ է անում այս ֆայլը. 3D սպասքի դիտիչը (three.js). կառուցում է ամեն առարկան լուսանկարներից, պտույտ, կափարիչ, ծուխ. կանչում է gallery.tsx-ը։
