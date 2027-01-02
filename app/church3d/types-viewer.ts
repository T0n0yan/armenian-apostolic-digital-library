// «Տեսակների» իրական եկեղեցիների դիտիչը. պատրաստի GLB-ն (scripts/church3d/churches.py)՝ լույսով, ստվերով և քարաշարով։
import { Box3, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Group } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Weather } from "./sky/weather";
import type { PieceEditor, PieceHooks } from "./pieces-edit";
import { createPieces, loadPieces } from "./pieces-scene";
import { watchApproach } from "./types-approach";
import { lowestAngle, wholeView } from "./types-camera";
import { createLight } from "./types-light";
import { createModels } from "./types-models";
import { createMoves } from "./types-moves";
import { CHURCH_TYPES, type Spot } from "./types";
import { watchContext } from "./webgl";

export type TypesViewer = { show: (id: string, onShare?: (share: number) => void) => Promise<void>; /** Մոտենալ մասին կամ (`null`) ցույց տալ ամբողջը։ */ look: (spot: Spot | null) => void; setAutoRotate: (on: boolean) => void; /** Որ պահի լույսն է (Unix ms) և ինչ եղանակ է (`null`՝ պարզ)։ */ setSky: (time: number, weather: Weather | null) => void; setFree: (on: boolean) => void; reset: () => void; /** Խաչքարերը շարժելը (գլխավոր ադմին)։ */ editPieces: (hooks: PieceHooks) => Promise<PieceEditor | null>; dispose: () => void };

/** Պտույտի արագությունը (OrbitControls-ի միավորով. մեկ շրջանը մոտ 65 վայրկյան է)։ */
const SPEED = 0.9;
/** `onStuck`՝ հեռախոսը ազատեց 3D-ի հիշողությունը և չվերադարձրեց. պետք է նոր դիտիչ։ `backdrop`՝ նկարե՞լ երկինքը։ */
export function createTypesViewer(host: HTMLElement, onStuck: () => void, backdrop = true): TypesViewer {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.5;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap; // եզրի մեղմությունը՝ types-light.ts-ում (shadow.radius)
  renderer.shadowMap.autoUpdate = false; // ստվերը հաշվում ենք միայն նոր եկեղեցու կամ արևի շարժվելու դեպքում
  renderer.domElement.className = "church3d-canvas";
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const light = createLight(scene, backdrop);
  let time = Date.now();

  const camera = new PerspectiveCamera(30, 1, 0.15, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.zoomToCursor = true;
  controls.rotateSpeed = 0.7;
  controls.minPolarAngle = 0.5;
  renderer.domElement.style.touchAction = "pan-y";

  const models = createModels(renderer.capabilities.getMaxAnisotropy(), light.dress);
  const pieces = createPieces(models.stone);
  let now: Group | null = null, shown = "", closed = false, frame = 0, visible = true, turn = 0;
  /** Պտույտը. մեկ լրիվ շրջան և կանգ, որ հեռախոսի մարտկոցը իզուր չծախսվի։ */
  let spin = false, turned = 0, before = 0;
  let free = false, spot: Spot | null = null;
  const moves = createMoves(camera, controls);
  /** Տեսախցիկը շարժվում է. ամեն կադրը պետք է։ */
  let busy = false, weather: Weather | null = null;

  const render = () => {
    frame = 0;
    if (closed || !visible) return;
    // Միայն անձրև կամ ձյուն է շարժվում. վայրկյանում 30 կադրը բավական է, մարտկոցը քիչ է ծախսվում
    if (!busy && light.falling() && performance.now() - before < 30) { request(); return; }
    moves.step();
    const at = performance.now(), passed = Math.min(0.1, (at - before) / 1000);
    before = at;
    if (controls.autoRotate) {
      const left = 2 * Math.PI - turned;
      controls.autoRotateSpeed = SPEED * Math.min(1, left / 0.25 + 0.05); // վերջում մեղմ դանդաղում է
      turned += (2 * Math.PI / 60) * controls.autoRotateSpeed * passed;
      if (left <= 0) controls.autoRotate = spin = false;
    }
    controls.maxPolarAngle = lowestAngle(free, controls.target.y, camera.position.distanceTo(controls.target));
    const moving = controls.update(passed) || moves.on();
    light.before(renderer, camera);
    renderer.render(scene, camera);
    busy = controls.autoRotate || moving;
    if (busy || light.falling()) request();
  };
  const request = () => { if (!frame && !closed) frame = requestAnimationFrame(render); };
  controls.addEventListener("change", () => { busy = true; request(); });
  const stopAuto = () => { controls.autoRotate = spin = false; moves.stop(); };
  renderer.domElement.addEventListener("pointerdown", stopAuto);

  const relight = () => { if (light.set(shown, time, weather)) renderer.shadowMap.needsUpdate = true; request(); };

  const size = new Vector3(20, 20, 20);
  const whole = () => {
    const view = wholeView(size, camera, host);
    controls.maxDistance = view.distance * 1.6;
    return view;
  };
  /** Տեսախցիկի տեղը ընտրված մասի (`spot`) կամ ամբողջ եկեղեցու համար։ */
  const aim = () => {
    const { eye, at } = whole();
    eye.sub(at).applyAxisAngle(new Vector3(0, 1, 0), (CHURCH_TYPES.find(({ id }) => id === shown)?.turn ?? 0) * Math.PI / 180).add(at);
    if (!spot || !now) return { eye, at };
    // Sculta-ի առանցքներից (z՝ վեր) դեպի three.js (y՝ վեր)
    const to = new Vector3(spot[0], spot[2], -spot[1]).add(now.position);
    return { eye: eye.sub(at).multiplyScalar(0.55).add(to), at: to };
  };
  const jump = ({ eye, at }: { eye: Vector3; at: Vector3 }) => {
    moves.stop();
    controls.target.copy(at);
    camera.position.copy(eye);
    request();
  };
  const fly = ({ eye, at }: { eye: Vector3; at: Vector3 }) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { jump({ eye, at }); return; }
    moves.fly({ eye, at });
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
    const goal = moves.goal();
    if (goal) jump(goal);
    const back = camera.position.clone().sub(controls.target).multiplyScalar(whole().distance / old);
    camera.position.copy(controls.target).add(back);
    request();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const eye = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); });
  eye.observe(host);
  const unwatch = watchContext(renderer.domElement, () => { renderer.shadowMap.needsUpdate = true; request(); }, onStuck);
  const leave = watchApproach(host, camera, controls, () => now);
  resize();

  return {
    async show(id, onShare) {
      const mine = ++turn; // նաև երբ հետ ես գալիս բացվածին. մինչ այդ սեղմածը այլևս չի բացվի
      if (id === shown) return;
      const [model, list] = await Promise.all([models.load(id, onShare), loadPieces(id)]);
      if (closed || mine !== turn) return;
      if (now) scene.remove(now);
      now = model;
      shown = id;
      pieces.group.removeFromParent(); // չափն ու լամպերը հաշվում ենք առանց խաչքարերի
      model.position.set(0, 0, 0);
      const box = new Box3().setFromObject(model);
      box.getSize(size);
      const middle = box.getCenter(new Vector3());
      model.position.set(-middle.x, -box.min.y, -middle.z);
      scene.add(model);
      light.fit(id, model, Math.max(size.x, size.y, size.z));
      pieces.draw(id, list);
      model.add(pieces.group);
      relight();
      spot = null;
      controls.autoRotate = spin;
      turned = 0;
      jump(aim());
    },
    setAutoRotate(on) { spin = controls.autoRotate = on; turned = 0; request(); },
    setSky(next, air) { time = next; weather = air; relight(); },
    setFree(on) {
      if (on === free) return;
      free = on;
      controls.enableZoom = controls.enablePan = on; renderer.domElement.style.touchAction = on ? "none" : "pan-y";
      if (!on) fly(aim()); // փոքր պատուհանում մոտեցնել չկա. վերադառնում ենք սովորական տեսքին
    },
    look(next) { spot = next; fly(aim()); },
    reset: () => fly(aim()),
    async editPieces(hooks) {
      const { createPieceEditor } = await import("./pieces-edit");
      if (closed || !now) return null;
      stopAuto();
      return createPieceEditor({ host, camera, controls, church: shown, model: now, pieces, redraw: () => { renderer.shadowMap.needsUpdate = true; request(); } }, hooks);
    },
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      eye.disconnect();
      unwatch();
      leave();
      controls.dispose();
      pieces.dispose();
      models.dispose();
      light.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // հիշողությունը ազատվում է անմիջապես
      renderer.domElement.remove();
    },
  };
}

// Ինչ է անում այս ֆայլը. եկեղեցիների տեսակների 3D դիտիչը (three.js)՝ մոդելի բեռնում, լույս, ստվեր, պտույտ. կանչում է types-stage.tsx-ը։
