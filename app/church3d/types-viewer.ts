// «Տեսակների» իրական եկեղեցիների դիտիչը. պատրաստի GLB-ն (scripts/church3d/churches.py)՝ լույսով, ստվերով և քարաշարով։
import {
  NeutralToneMapping, Box3, CanvasTexture, CircleGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFSoftShadowMap,
  PerspectiveCamera, RepeatWrapping, Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer, type BufferGeometry, type Object3D, type Texture,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { drawStone, wrapStone, type StoneKind } from "./stone";
import type { Spot } from "./types";
import { watchContext } from "./webgl";

export type TypesViewer = { show: (id: string) => Promise<void>; /** Մոտենալ մասին կամ (`null`) ցույց տալ ամբողջը։ */ look: (spot: Spot | null) => void; setAutoRotate: (on: boolean) => void; setFree: (on: boolean) => void; reset: () => void; dispose: () => void };

const url = (id: string) => `/church3d/types/${id}.glb?v=4`;

/** Պտույտի արագությունը (OrbitControls-ի միավորով. մեկ շրջանը մոտ 65 վայրկյան է)։ */
const SPEED = 0.9;
/** Որտեղից ենք նայում ամբողջ եկեղեցուն։ */
const SIDE = new Vector3(0.62, 0.34, 1).normalize();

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

  const texture = (kind: StoneKind): Texture => {
    const map = new CanvasTexture(drawStone(kind));
    map.wrapS = map.wrapT = RepeatWrapping;
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return map;
  };
  const maps = { wall: texture("wall"), roof: texture("roof"), checker: texture("checker") };

  const camera = new PerspectiveCamera(30, 1, 0.5, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.zoomToCursor = true;
  controls.rotateSpeed = 0.7;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  renderer.domElement.style.touchAction = "pan-y";

  const loader = new GLTFLoader();
  const ready = new Map<string, Promise<Group>>();
  let now: Group | null = null, shown = "", closed = false, frame = 0, visible = true, turn = 0;
  /** Պտույտը. մեկ լրիվ շրջան և կանգ, որ հեռախոսի մարտկոցը իզուր չծախսվի։ */
  let spin = false, turned = 0, before = 0;
  let free = false, spot: Spot | null = null;
  let flight: { from: Vector3; eye: Vector3; look: Vector3; at: Vector3; begin: number } | null = null;

  const load = (id: string) => {
    const old = ready.get(id);
    if (old) return old;
    const next = loader.loadAsync(url(id)).then(({ scene: model }) => {
      model.traverse((node: Object3D) => {
        if (!(node instanceof Mesh)) return;
        const name = (node.material as MeshStandardMaterial).name || node.name;
        node.geometry = wrapStone(node.geometry as BufferGeometry);
        const material = node.material as MeshStandardMaterial;
        material.map = /checker/u.test(name) ? maps.checker : /walls|tower|trim|base/u.test(name) ? maps.wall : /roof/u.test(name) ? maps.roof : null;
        material.flatShading = true;
        node.castShadow = true;
        node.receiveShadow = true;
      });
      return model;
    });
    ready.set(id, next);
    next.catch(() => ready.delete(id));
    return next;
  };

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
    const moving = controls.update(passed) || flight !== null;
    renderer.render(scene, camera);
    if (controls.autoRotate || moving) request();
  };
  const request = () => { if (!frame && !closed) frame = requestAnimationFrame(render); };
  controls.addEventListener("change", request);
  const stopAuto = () => { controls.autoRotate = spin = false; flight = null; };
  renderer.domElement.addEventListener("pointerdown", stopAuto);

  const size = new Vector3(20, 20, 20);
  /** Ամբողջ եկեղեցու տեսքը. ամենամոտ տեղը, որտեղից ոչ մի անկյուն չի կտրվում, ինչպես էլ պտտես։ */
  const whole = () => {
    const half = Math.tan((camera.fov * Math.PI) / 360), wide = half * camera.aspect * 0.94;
    // Հեռախոսում վերևում անունն է, ներքևում՝ կոճակները. եկեղեցին դրանց արանքում է
    const narrow = host.clientWidth < 560, tall = Math.max(1, host.clientHeight);
    const above = half * (1 - (narrow ? 100 / tall : 0.06)), below = half * (1 - (narrow ? 120 / tall : 0.06));
    const radius = Math.hypot(size.x, size.z) / 2;
    const across = new Vector3(0, 1, 0).cross(SIDE).normalize(), up = SIDE.clone().cross(across);
    const points = [new Vector3(0, size.y, 0)];
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12, x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      points.push(new Vector3(x, 0, z), new Vector3(x * 0.8, size.y * 0.5, z * 0.8));
    }
    let distance = Infinity, height = 0;
    for (let part = 0.25; part <= 0.55; part += 0.02) {
      const at = new Vector3(0, size.y * part, 0);
      const need = Math.max(...points.map((point) => {
        const p = point.clone().sub(at);
        const y = p.dot(up);
        return p.dot(SIDE) + Math.max(y > 0 ? y / above : -y / below, Math.abs(p.dot(across)) / wide);
      }));
      if (need < distance) { distance = need; height = at.y; }
    }
    controls.minDistance = distance * 0.12;
    controls.maxDistance = distance * 1.6;
    const at = new Vector3(0, height, 0);
    return { at, distance, eye: at.clone().addScaledVector(SIDE, distance) };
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
    async show(id) {
      const mine = ++turn; // նաև երբ հետ ես գալիս բացվածին. մինչ այդ սեղմածը այլևս չի բացվի
      if (id === shown) return;
      const model = await load(id);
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
      sun.position.set(-reach * 0.75, reach * 1.25, reach * 0.9);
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
      for (const item of ready.values()) void item.then((model) => model.traverse((node) => { if (node instanceof Mesh) { node.geometry.dispose(); (node.material as MeshStandardMaterial).dispose(); } })).catch(() => undefined);
      ground.geometry.dispose();
      ground.material.dispose();
      maps.wall.dispose();
      maps.roof.dispose();
      maps.checker.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // հիշողությունը ազատվում է անմիջապես
      renderer.domElement.remove();
    },
  };
}

// Ինչ է անում այս ֆայլը. եկեղեցիների տեսակների 3D դիտիչը (three.js)՝ մոդելի բեռնում, լույս, ստվեր, պտույտ. կանչում է types-stage.tsx-ը։
