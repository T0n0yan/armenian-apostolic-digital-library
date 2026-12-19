// Մագաղաթի դիտիչը. ֆիքսված տեսախցիկ (առանց պտտելու), կնիքի կոտրում, բացում/փակում։
// Հորիզոնական (համակարգիչ)՝ գլանները կանգնած են, բացվում է երկու կողմ. ուղղահայաց (հեռախոս)՝ վերևի գլանը տեղում է, ներքևինը իջնում է։
// Նկարում է միայն անիմացիայի ժամանակ։ Թուղթի վրայի HTML-ը դասավորվում է onFrame-ով։
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MIN_SPAN } from "./paper";
import { createParchmentScroll, type ParchmentScroll } from "./scroll";

export type Orientation = "horizontal" | "vertical";
export type Rect = { x: number; y: number; w: number; h: number };
export type ViewerEvents = {
  /** full՝ ամբողջովին բացված թղթի ուղղանկյունը, shown՝ հիմա երևացող մասը (px, canvas-ի նկատմամբ), height՝ բեմի բարձրությունը */
  onFrame(full: Rect, shown: Rect, height: number): void;
  onReady(): void;
  onFail(reason: "context" | "load"): void;
  /** կադրերի միջին տևողությունը անիմացիայի ժամանակ (մվ) */
  onSlow(ms: number): void;
};
export type ParchmentViewer = { open(animate: boolean): void; close(): void; dispose(): void };

/** maxSpan՝ բացված մասի երկարությունը, height՝ թղթի բարձրությունը (հեռախոսում՝ ավելի լայն թուղթ)։ */
export const SHAPE: Record<Orientation, { maxSpan: number; height: number }> = {
  horizontal: { maxSpan: 0.74, height: 0.29 },
  vertical: { maxSpan: 0.84, height: 0.44 },
};
// գլանի ծայրերը թղթի եզրից. ներքևում՝ 0.107, վերևում՝ խաչով 0.127
const extent = (height: number) => ({ min: -(height / 2 + 0.1065), max: height / 2 + 0.1265 });
const TILT = THREE.MathUtils.degToRad(7);

/** Բեմի չափերը տվյալ լայնության համար (px). ուղղահայացում բարձրությունը փոխվում է բացվելիս։ */
export function stageSize(orientation: Orientation, width: number) {
  const { maxSpan: max, height } = SHAPE[orientation];
  const ends = extent(height);
  if (orientation === "horizontal") { const ppm = width / (max + 0.1); const h = (ends.max - ends.min + 0.04) * ppm; return { ppm, open: h, closed: h }; }
  const ppm = width / (ends.max - ends.min + 0.03);
  return { ppm, open: (max + 0.1) * ppm, closed: (MIN_SPAN + 0.1 + 0.075) * ppm };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createParchmentViewer(host: HTMLElement, orientation: Orientation, lite: boolean, events: ViewerEvents): ParchmentViewer {
  const renderer = new THREE.WebGLRenderer({ antialias: !lite, alpha: true, powerPreference: lite ? "low-power" : "default" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;left:0;top:0;display:block";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.add(new THREE.HemisphereLight(0xffeccc, 0x3a2614, 0.55));
  const key = new THREE.DirectionalLight(0xffdcaa, 1.8); key.position.set(0.5, 0.9, 1.3); scene.add(key);
  const fill = new THREE.DirectionalLight(0xb9c8ff, 0.35); fill.position.set(-1, 0.3, 0.6); scene.add(fill);

  const vertical = orientation === "vertical";
  const { maxSpan: max, height: paperHeight } = SHAPE[orientation];
  const ends = extent(paperHeight);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  // Ուղղահայաց. խումբը պտտված է −90°, ձախ (ֆիքսված) գլանը դառնում է վերևինը
  const holder = new THREE.Group();
  if (vertical) holder.rotation.z = -Math.PI / 2;
  scene.add(holder);

  let width = 1, size = stageSize(orientation, 1);
  let scroll: ParchmentScroll | null = null;
  let disposed = false, frame = 0;
  let open = 0, seal = 0;
  let queue: Array<{ key: "seal" | "open"; to: number; ms: number }> = [];
  let step: { key: "seal" | "open"; from: number; to: number; ms: number; start: number } | null = null;
  let timing = { sum: 0, count: 0, last: 0 };

  const layoutCamera = () => {
    width = host.clientWidth || 1;
    size = stageSize(orientation, width);
    const h = size.open, ppm = size.ppm;
    renderer.setSize(width, h, false);
    canvas.style.width = `${width}px`; canvas.style.height = `${h}px`;
    // կենտրոն՝ գլանի առանցքով (խաչի կողմը մի քիչ երկար է)
    const mid = (ends.max + ends.min) / 2;
    const cx = vertical ? mid : 0;
    const top = vertical ? max / 2 + 0.06 : h / 2 / ppm + mid;
    camera.left = cx - width / 2 / ppm; camera.right = cx + width / 2 / ppm;
    camera.top = top; camera.bottom = top - h / ppm;
    camera.position.set(0, Math.sin(TILT) * 2, Math.cos(TILT) * 2);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };

  // Թղթի բաց մասի ուղղանկյունը էկրանին
  const project = (x0: number, x1: number, z: number): Rect => {
    holder.updateMatrixWorld();
    const points = [[x0, -paperHeight / 2], [x1, paperHeight / 2]].map(([x, y]) => new THREE.Vector3(x, y, z).applyMatrix4(holder.matrixWorld).project(camera));
    const sx = (v: THREE.Vector3) => ((v.x + 1) / 2) * width, sy = (v: THREE.Vector3) => ((1 - v.y) / 2) * size.open;
    const xs = points.map(sx), ys = points.map(sy);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.abs(xs[1] - xs[0]), h: Math.abs(ys[1] - ys[0]) };
  };

  const report = () => {
    if (!scroll) return;
    const layout = scroll.setOpen(open);
    const full = project(-max / 2, max / 2, 0.02);
    const shown = project(layout.xL + 0.004, layout.xR - 0.004, 0.02);
    const height = vertical ? size.closed + (size.open - size.closed) * open : size.open;
    events.onFrame(full, open < 0.02 ? { ...shown, w: 0, h: 0 } : shown, height);
  };

  const tick = (now: number) => {
    frame = 0;
    if (disposed || !scroll) return;
    if (!step && queue.length) { const next = queue.shift()!; step = { ...next, from: next.key === "seal" ? seal : open, start: now }; }
    if (step) {
      const t = Math.min(1, (now - step.start) / step.ms);
      const value = step.from + (step.to - step.from) * (step.key === "seal" ? t : ease(t));
      if (step.key === "seal") { seal = value; scroll.setSeal(seal); } else open = value;
      if (t >= 1) step = null;
      if (timing.last) { timing.sum += now - timing.last; timing.count++; }
      timing.last = now;
    }
    report();
    renderer.render(scene, camera);
    if (step || queue.length) request();
    else if (timing.count > 10) { events.onSlow(timing.sum / timing.count); timing = { sum: 0, count: 0, last: 0 }; }
    else timing.last = 0;
  };
  function request() { if (!frame && !disposed) frame = requestAnimationFrame(tick); }

  const observer = new ResizeObserver(() => { if (Math.abs((host.clientWidth || 1) - width) > 1) { layoutCamera(); request(); } });
  observer.observe(host);
  layoutCamera();

  const lost = (event: Event) => { event.preventDefault(); events.onFail("context"); };
  canvas.addEventListener("webglcontextlost", lost);

  let pending: (() => void) | null = null;
  createParchmentScroll(renderer, { maxSpan: max, height: paperHeight, anchored: vertical, lite, sealTurn: vertical ? Math.PI / 2 : 0 }).then((created) => {
    if (disposed) { created.dispose(); return; }
    scroll = created;
    holder.add(created.group);
    pending?.(); pending = null;
    report();
    renderer.render(scene, camera);
    events.onReady();
  }).catch(() => { if (!disposed) events.onFail("load"); });

  const run = (fn: () => void) => { if (scroll) fn(); else pending = fn; };
  return {
    open(animate: boolean) {
      run(() => {
        if (!animate) { queue = []; step = null; seal = 1; open = 1; scroll!.setSeal(1); report(); renderer.render(scene, camera); return; }
        queue = [{ key: "seal", to: 1, ms: 750 }, { key: "open", to: 1, ms: 1700 }];
        request();
      });
    },
    close() { run(() => { queue = [{ key: "open", to: 0, ms: 1300 }, { key: "seal", to: 0, ms: 650 }]; request(); }); },
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      scroll?.dispose();
      environment.dispose(); pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

// Ինչ է անում այս ֆայլը. ցուցադրում է մագաղաթը (լույս, տեսախցիկ, անիմացիաներ) և հաղորդում թղթի դիրքը HTML-ին։ Կանչում է parchment-situations.tsx-ը։
