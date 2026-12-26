// «Տեսակների» իրական եկեղեցիների դիտիչը. պատրաստի GLB-ն (scripts/church3d/churches.py)՝ լույսով, ստվերով և քարաշարով։
import {
  NeutralToneMapping, Box3, CircleGeometry, DirectionalLight, HemisphereLight, Mesh, PCFSoftShadowMap,
  PerspectiveCamera, Scene, ShadowMaterial, Vector3, WebGLRenderer, type Group,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { lowestAngle, wholeView } from "./types-camera";
import { createModels } from "./types-models";
import type { Spot } from "./types";
import { watchContext } from "./webgl";

export type TypesViewer = { show: (id: string, onShare?: (share: number) => void) => Promise<void>; /** Մոտենալ մասին կամ (`null`) ցույց տալ ամբողջը։ */ look: (spot: Spot | null) => void; setAutoRotate: (on: boolean) => void; setFree: (on: boolean) => void; reset: () => void; dispose: () => void };

/** Պտույտի արագությունը (OrbitControls-ի միավորով. մեկ շրջանը մոտ 65 վայրկյան է)։ */
const SPEED = 0.9;
/** `onStuck`՝ հեռախոսը ազատեց 3D-ի հիշողությունը և չվերադարձրեց. պետք է նոր դիտիչ։ */
export function createTypesViewer(host: HTMLElement, onStuck: () => void): TypesViewer {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.5;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // եկեղեցին չի շարժվում. ստվերը հաշվում ենք մեկ անգամ՝ ամեն մոդելի համար
  renderer.domElement.className = "church3d-canvas";
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.add(new HemisphereLight("#eef1f5", "#a58a6c", 2.1));
  const sun = new DirectionalLight("#fff1dc", 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  const ground = new Mesh(new CircleGeometry(1, 48), new ShadowMaterial({ color: "#2a1608", opacity: 0.32 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  // Մուգ թեմայում գետնի ստվերը կեղտոտ բիծ է երևում. այնտեղ այն չկա (տիրոջ խնդրանք, 2026-12-24)
  const byTheme = () => { ground.visible = document.documentElement.dataset.theme !== "dark"; };
  byTheme();

  const camera = new PerspectiveCamera(30, 1, 0.5, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.zoomToCursor = true;
  controls.rotateSpeed = 0.7;
  controls.minPolarAngle = 0.5;
  renderer.domElement.style.touchAction = "pan-y";

  const models = createModels(renderer.capabilities.getMaxAnisotropy());
  let now: Group | null = null, shown = "", closed = false, frame = 0, visible = true, turn = 0;
  /** Պտույտը. մեկ լրիվ շրջան և կանգ, որ հեռախոսի մարտկոցը իզուր չծախսվի։ */
  let spin = false, turned = 0, before = 0;
  let free = false, spot: Spot | null = null;
  let flight: { from: Vector3; eye: Vector3; look: Vector3; at: Vector3; begin: number } | null = null;

  const render = () => {
    frame = 0;
    if (closed || !visible) return;
    if (flight) {
      const t = Math.min(1, Math.max(0, (performance.now() - flight.begin) / 900)), ease = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(flight.from, flight.eye, ease);
      controls.target.lerpVectors(flight.look, flight.at, ease);
      if (t === 1) flight = null;
    }
    const at = performance.now(), passed = Math.min(0.1, (at - before) / 1000);
    before = at;
    if (controls.autoRotate) {
      const left = 2 * Math.PI - turned;
      controls.autoRotateSpeed = SPEED * Math.min(1, left / 0.25 + 0.05); // վերջում մեղմ դանդաղում է
      turned += (2 * Math.PI / 60) * controls.autoRotateSpeed * passed;
      if (left <= 0) controls.autoRotate = spin = false;
    }
    controls.maxPolarAngle = lowestAngle(free, controls.target.y, camera.position.distanceTo(controls.target));
    const moving = controls.update(passed) || flight !== null;
    renderer.render(scene, camera);
    if (controls.autoRotate || moving) request();
  };
  const request = () => { if (!frame && !closed) frame = requestAnimationFrame(render); };
  controls.addEventListener("change", request);
  const stopAuto = () => { controls.autoRotate = spin = false; flight = null; };
  renderer.domElement.addEventListener("pointerdown", stopAuto);

  const size = new Vector3(20, 20, 20);
  const whole = () => {
    const view = wholeView(size, camera, host);
    controls.minDistance = view.distance * 0.12;
    controls.maxDistance = view.distance * 1.6;
    return view;
  };
  /** Տեսախցիկի տեղը ընտրված մասի (`spot`) կամ ամբողջ եկեղեցու համար։ */
  const aim = () => {
    const { eye, at } = whole();
    if (!spot || !now) return { eye, at };
    // Sculta-ի առանցքներից (z՝ վեր) դեպի three.js (y՝ վեր)
    const to = new Vector3(spot[0], spot[2], -spot[1]).add(now.position);
    return { eye: eye.sub(at).multiplyScalar(0.55).add(to), at: to };
  };
  const jump = ({ eye, at }: { eye: Vector3; at: Vector3 }) => {
    flight = null;
    controls.target.copy(at);
    camera.position.copy(eye);
    request();
  };
  const fly = ({ eye, at }: { eye: Vector3; at: Vector3 }) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { jump({ eye, at }); return; }
    flight = { from: camera.position.clone(), eye, look: controls.target.clone(), at, begin: performance.now() };
    request();
  };
  let measured = "";
  const resize = () => {
    const width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return; // պատուհանը թաքնված է («Ներսից»). տեսախցիկը մնում է իր տեղում
    if (`${width}×${height}` === measured) { request(); return; }
    const first = !measured, old = whole().distance;
    measured = `${width}×${height}`;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (first) { jump(aim()); return; }
    // Նույն կողմից նույն տեղին ենք նայում, միայն հեռավորությունն է նոր չափով
    if (flight) jump({ eye: flight.eye, at: flight.at });
    const back = camera.position.clone().sub(controls.target).multiplyScalar(whole().distance / old);
    camera.position.copy(controls.target).add(back);
    request();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const eye = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); });
  eye.observe(host);
  const theme = new MutationObserver(() => { byTheme(); request(); });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const unwatch = watchContext(renderer.domElement, () => { renderer.shadowMap.needsUpdate = true; request(); }, onStuck);
  resize();

  return {
    async show(id, onShare) {
      const mine = ++turn; // նաև երբ հետ ես գալիս բացվածին. մինչ այդ սեղմածը այլևս չի բացվի
      if (id === shown) return;
      const model = await models.load(id, onShare);
      if (closed || mine !== turn) return;
      if (now) scene.remove(now);
      now = model;
      shown = id;
      model.position.set(0, 0, 0);
      const box = new Box3().setFromObject(model);
      box.getSize(size);
      const middle = box.getCenter(new Vector3());
      model.position.set(-middle.x, -box.min.y, -middle.z);
      scene.add(model);
      const reach = Math.max(size.x, size.y, size.z);
      ground.scale.setScalar(reach * 1.6);
      sun.position.set(reach * 0.85, reach * 1.25, reach * 0.8); // հարավ-արևմուտքից. եկեղեցու ճակատն ու հարավային կողմը լույսի մեջ են
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
      spot = null;
      controls.autoRotate = spin;
      turned = 0;
      jump(aim());
    },
    setAutoRotate(on) { spin = controls.autoRotate = on; turned = 0; request(); },
    setFree(on) {
      if (on === free) return;
      free = on;
      controls.enableZoom = controls.enablePan = on; renderer.domElement.style.touchAction = on ? "none" : "pan-y";
      if (!on) fly(aim()); // փոքր պատուհանում մոտեցնել չկա. վերադառնում ենք սովորական տեսքին
    },
    look(next) { spot = next; fly(aim()); },
    reset: () => fly(aim()),
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      eye.disconnect();
      theme.disconnect();
      unwatch();
      controls.dispose();
      models.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // հիշողությունը ազատվում է անմիջապես
      renderer.domElement.remove();
    },
  };
}

// Ինչ է անում այս ֆայլը. եկեղեցիների տեսակների 3D դիտիչը (three.js)՝ մոդելի բեռնում, լույս, ստվեր, պտույտ. կանչում է types-stage.tsx-ը։
