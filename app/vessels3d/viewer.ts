// Եկեղեցական սպասքի 3D դիտիչ։ Մոդելները կառուցվում են իրական լուսանկարից.
// կլոր իրերը՝ պտտման մարմին (պրոֆիլը՝ նկարի եզրագծից, մակերեսը՝ հենց լուսանկարը),
// քշոցը՝ ռելիեֆով սկավառակ (խորության քարտեզից), խաչվառները՝ ծածանվող կտոր (models/)։
import {
  ACESFilmicToneMapping, AmbientLight, Clock, DirectionalLight, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator,
  Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, type Texture,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { VesselId } from "./items";
import type { Bench } from "./models/bench";
import { buildVessel } from "./models/build";
import { HEIGHT } from "./models/types";

export type VesselViewer = { dispose: () => void; setAutoRotate: (on: boolean) => void; reset: () => void; toggleLid?: () => boolean };

/** Փորձարկման համար (դանդաղ բրաուզեր). իրական կայքում՝ 1։ */
const DT_SCALE = (globalThis as { __dtScale?: number }).__dtScale ?? 1;

export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}


export function createVesselViewer(host: HTMLElement, id: VesselId, onReady?: () => void): VesselViewer {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = "vessel-canvas";
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.add(new AmbientLight(0xffffff, 0.35));
  const key = new DirectionalLight(0xfff1dc, 1.6);
  key.position.set(2.5, 4, 3.5);
  scene.add(key);
  const rim = new DirectionalLight(0xc9d8ff, 0.7);
  rim.position.set(-3, 2, -2.5);
  scene.add(rim);

  const camera = new PerspectiveCamera(32, 1, 0.05, 60);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.1;
  controls.rotateSpeed = 0.7; renderer.domElement.style.touchAction = ""; // OrbitControls-ի «none»-ը հանում ենք. էջում ուղղահայաց սահեցնելը ոլորում է էջը (CSS pan-y), լիէկրանում՝ none

  const root = new Group(); root.visible = false; // թաքցված, մինչև մոդելը ամբողջովին կառուցվի ու տեսախցիկը տեղում լինի
  scene.add(root);
  const loader = new TextureLoader();
  const disposables: { dispose: () => void }[] = [pmrem, envTexture];
  const tick: ((t: number, dt: number) => void)[] = [];

  const photoMaterial = (map: Texture, extra: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) => {
    const material = new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, metalness: 0.42, roughness: 0.42, envMapIntensity: 0.75, ...extra });
    disposables.push(material);
    return material;
  };
  const loadTexture = (url: string) => new Promise<Texture>((resolve, reject) => loader.load(url, (texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    disposables.push(texture);
    resolve(texture);
  }, undefined, reject));

  const fit = (height: number, width: number) => {
    const v = Math.tan((camera.fov * Math.PI) / 360);
    return Math.max(height / 2 / v, width / 2 / (v * 0.75)) * 1.18;
  };
  const bench: Bench = { renderer, camera, controls, root, disposables, tick, photoMaterial, loadTexture, fit, target: new Vector3(0, HEIGHT / 2, 0), distance: 6.4 };

  let closed = false;
  async function build() {
    await buildVessel(bench, id);
    // Մինչ կառուցվում էր, մարդն արդեն ուրիշ առարկա է ընտրել. մաքրել, ինչ ստեղծվեց
    if (closed) { clear(); return; }
    const { target, distance } = bench;
    // Բուրվառը՝ մի քիչ վերևից, որ ամանի մեջ ածուխն ու խունկը երևան։
    // Սկիհը՝ թեթև վերևից, որ ոսկեզօծ ներսը երևա։
    // Տափակ մասնատուփերը՝ վերևից, որ կափարիչի Գառը երևա։
    // Մաղզման՝ վերևից, որ ոսկեզօծ ներսը երևա։
    const dir = new Vector3(0, id === "maghzma" ? 0.95 : id === "masnatup2" || id === "masnatup3" ? 0.85 : id === "burvar" || id === "khnkaman" || id === "tapanak" ? 0.45 : id === "skih2" ? 0.3 : id === "sapor" ? 0.28 : 0.12, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, distance);
    controls.target.copy(target);
    controls.minDistance = distance * 0.45;
    controls.maxDistance = distance * 1.5;
    controls.saveState();
    resize();
    root.visible = true; onReady?.();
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
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  // Օգտատերը սեղմեց՝ ինքնապտույտը դադարում է։
  const stopAuto = () => { controls.autoRotate = false; };
  renderer.domElement.addEventListener("pointerdown", stopAuto);

  const clock = new Clock();
  let frame = 0, visible = true;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(host);
  const loop = () => {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05 * DT_SCALE);
    if (!visible) return;
    const t = clock.elapsedTime;
    controls.update(dt);
    for (const fn of tick) fn(t, dt);
    renderer.render(scene, camera);
  };
  loop();
  void build().catch(() => { if (closed) return; root.visible = true; onReady?.(); });

  function clear() {
    for (const d of disposables.splice(0)) d.dispose();
    scene.traverse((o) => { if ((o as Mesh).isMesh) (o as Mesh).geometry?.dispose(); });
  }

  return {
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect(); io.disconnect();
      renderer.domElement.removeEventListener("pointerdown", stopAuto);
      controls.dispose();
      closed = true;
      clear();
      renderer.dispose();
      renderer.domElement.remove();
    },
    setAutoRotate(on) { controls.autoRotate = on; },
    reset() { controls.reset(); },
    get toggleLid() { return bench.lidToggle; },
  };
}

// Ինչ է անում այս ֆայլը. 3D սպասքի դիտիչը (three.js). կառուցում է ամեն առարկան լուսանկարներից, պտույտ, կափարիչ, ծուխ. կանչում է gallery.tsx-ը։
