// Մագաղաթի դիտիչը. տեսարան, լույս, մատով պտտել/մեծացնել, բացել/փակել, GLB ներբեռնում։
// Նկարում է միայն երբ ինչ-որ բան փոխվում է (մարտկոցը խնայելու համար հեռախոսներում)։
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createParchmentScroll, type ParchmentScroll } from "./scroll";

export type ParchmentViewer = {
  toggle(): boolean;
  setOpen(open: number): void;
  exportGLB(): Promise<Blob>;
  resetView(): void;
  dispose(): void;
};

export function webglAvailable() {
  try {
    const test = document.createElement("canvas");
    return Boolean(test.getContext("webgl2") ?? test.getContext("webgl"));
  } catch { return false; }
}

/** Ստվերի բիծ ներքևում (առանց իրական ստվերների, որ թույլ հեռախոսներն էլ քաշեն)։ */
function contactShadow() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 32, 4, 128, 32, 120);
  g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.setTransform(1, 0, 0, 0.27, 0, 23); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(c);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.272;
  return plane;
}

export function createParchmentViewer(host: HTMLElement, onReady: (ok: boolean) => void): ParchmentViewer {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.domElement.style.display = "block";
  renderer.domElement.setAttribute("aria-label", "Մագաղաթ՝ 3D. մատով պտտել, երկու մատով մեծացնել");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.add(new THREE.HemisphereLight(0xffeccc, 0x3a2614, 0.55));
  const key = new THREE.DirectionalLight(0xffdcaa, 1.7); key.position.set(0.6, 0.9, 1.2); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9c8ff, 0.5); rim.position.set(-1, 0.4, -0.8); scene.add(rim);
  const shadow = contactShadow(); scene.add(shadow);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 20);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 0.25; controls.maxDistance = 3;
  controls.target.set(0, 0, 0.01);

  let scroll: ParchmentScroll | null = null;
  let disposed = false;
  let frame = 0;
  let anim: { from: number; to: number; start: number } | null = null;
  let target = 1;

  // Տեսախցիկը այնպես, որ բացված մագաղաթն ամբողջովին տեղավորվի (նաև ուղղահայաց հեռախոսում)
  const fit = () => {
    const aspect = camera.aspect, v = THREE.MathUtils.degToRad(camera.fov / 2);
    const h = Math.atan(Math.tan(v) * aspect);
    const distance = Math.max(0.34 / Math.tan(v), 0.42 / Math.tan(h)) * 1.08;
    camera.position.set(0.0, 0.07 * distance, distance);
    controls.target.set(0, -0.005, 0.01);
    controls.update();
  };
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%";
    const first = camera.aspect === 1 && !scroll;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (first) fit();
    request();
  };

  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const tick = (now: number) => {
    frame = 0;
    if (disposed) return;
    let busy = controls.update();
    if (anim && scroll) {
      const t = Math.min(1, (now - anim.start) / 1600);
      scroll.setOpen(anim.from + (anim.to - anim.from) * ease(t));
      if (t >= 1) anim = null; else busy = true;
    }
    renderer.render(scene, camera);
    if (busy) request();
  };
  function request() { if (!frame && !disposed) frame = requestAnimationFrame(tick); }
  controls.addEventListener("change", request);
  controls.addEventListener("start", request);

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize(); fit();

  const lost = (event: Event) => { event.preventDefault(); onReady(false); };
  renderer.domElement.addEventListener("webglcontextlost", lost);

  createParchmentScroll(renderer, { open: 0 }).then((created) => {
    if (disposed) { created.dispose(); return; }
    scroll = created;
    scene.add(created.group);
    onReady(true);
    // Առաջին բացումը՝ անիմացիայով
    anim = { from: 0, to: target, start: performance.now() + 250 };
    request();
  }).catch(() => { if (!disposed) onReady(false); });

  const animateTo = (to: number) => {
    if (!scroll) { target = to; return; }
    target = to;
    anim = { from: scroll.open, to, start: performance.now() };
    request();
  };

  return {
    toggle() { const next = target > 0.5 ? 0 : 1; animateTo(next); return next > 0.5; },
    setOpen: animateTo,
    resetView() { fit(); request(); },
    async exportGLB() {
      if (!scroll) throw new Error("not ready");
      const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
      const result = await new GLTFExporter().parseAsync(scroll.group, { binary: true, maxTextureSize: 4096 });
      return new Blob([result as ArrayBuffer], { type: "model/gltf-binary" });
    },
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      scroll?.dispose();
      environment.dispose(); pmrem.dispose();
      (shadow.material as THREE.MeshBasicMaterial).map?.dispose();
      shadow.geometry.dispose(); (shadow.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
