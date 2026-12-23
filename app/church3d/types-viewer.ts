// «Տեսակների» իրական եկեղեցիների դիտիչը. պատրաստի GLB-ն (scripts/church3d/churches.py)՝ լույսով, ստվերով և քարաշարով։
import {
  NeutralToneMapping, Box3, CanvasTexture, CircleGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFSoftShadowMap,
  PerspectiveCamera, RepeatWrapping, Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer, type BufferGeometry, type Object3D, type Texture,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { drawStone } from "./stone";

export type TypesViewer = { show: (id: string) => Promise<void>; setAutoRotate: (on: boolean) => void; setFree: (on: boolean) => void; reset: () => void; dispose: () => void };

/** Պատի մեկ կտորը (մետր), որի վրա տեղավորվում է քարաշարի նկարը։ */
const TILE = 4.8;
const url = (id: string) => `/church3d/types/${id}.glb?v=1`;

/** GLB-ում քարաշարի կոորդինատներ չկան. դնում ենք ըստ պատի ուղղության։ */
function wrapStone(geometry: BufferGeometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.computeVertexNormals();
  const at = flat.attributes.position, normal = flat.attributes.normal;
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z, nx, ny, nz] = [at.getX(i), at.getY(i), at.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i)];
    const side = Math.hypot(nx, nz);
    // Պատին՝ հորիզոնական շարքեր իր երկայնքով, հարթ մակերեսին՝ վերևից
    uv[i * 2] = (side > 0.3 ? (x * nz - z * nx) / side : x) / TILE;
    uv[i * 2 + 1] = (Math.abs(ny) < 0.95 ? y / Math.max(0.35, side) : z) / TILE;
  }
  flat.setAttribute("uv", new (at.constructor as new (array: Float32Array, size: number) => typeof at)(uv, 2));
  return flat;
}

export function createTypesViewer(host: HTMLElement): TypesViewer {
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

  const texture = (kind: "wall" | "roof"): Texture => {
    const map = new CanvasTexture(drawStone(kind));
    map.wrapS = map.wrapT = RepeatWrapping;
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return map;
  };
  const maps = { wall: texture("wall"), roof: texture("roof") };

  const camera = new PerspectiveCamera(30, 1, 0.5, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.rotateSpeed = 0.7;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.autoRotateSpeed = 0.9;
  renderer.domElement.style.touchAction = "pan-y";

  const loader = new GLTFLoader();
  const ready = new Map<string, Promise<Group>>();
  let now: Group | null = null, closed = false, frame = 0, visible = true, turn = 0;

  const load = (id: string) => {
    const old = ready.get(id);
    if (old) return old;
    const next = loader.loadAsync(url(id)).then(({ scene: model }) => {
      model.traverse((node: Object3D) => {
        if (!(node instanceof Mesh)) return;
        const name = (node.material as MeshStandardMaterial).name || node.name;
        node.geometry = wrapStone(node.geometry as BufferGeometry);
        const material = node.material as MeshStandardMaterial;
        material.map = /walls|trim|base/u.test(name) ? maps.wall : /roof/u.test(name) ? maps.roof : null;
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
    const moving = controls.update();
    renderer.render(scene, camera);
    if (controls.autoRotate || moving) request();
  };
  const request = () => { if (!frame && !closed) frame = requestAnimationFrame(render); };
  controls.addEventListener("change", request);
  const stopAuto = () => { controls.autoRotate = false; };
  renderer.domElement.addEventListener("pointerdown", stopAuto);

  const size = new Vector3(20, 20, 20);
  const frameModel = () => {
    const v = Math.tan((camera.fov * Math.PI) / 360);
    const across = Math.hypot(size.x, size.z);
    const distance = Math.max((size.y * 1.08 + across * 0.3) / 2 / v, (across * 1.02) / 2 / (v * camera.aspect)) + across * 0.3;
    controls.target.set(0, size.y * 0.41, 0);
    camera.position.copy(controls.target).add(new Vector3(0.62, 0.34, 1).normalize().multiplyScalar(distance));
    controls.minDistance = distance * 0.4;
    controls.maxDistance = distance * 1.6;
    controls.update();
    request();
  };
  const resize = () => {
    renderer.setSize(host.clientWidth || 1, host.clientHeight || 1);
    camera.aspect = (host.clientWidth || 1) / (host.clientHeight || 1);
    camera.updateProjectionMatrix();
    frameModel();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const eye = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); });
  eye.observe(host);
  resize();

  return {
    async show(id) {
      const mine = ++turn;
      const model = await load(id);
      if (closed || mine !== turn) return;
      if (now) scene.remove(now);
      now = model;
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
      frameModel();
    },
    setAutoRotate(on) { controls.autoRotate = on; request(); },
    setFree(on) { controls.enableZoom = on; renderer.domElement.style.touchAction = on ? "none" : "pan-y"; },
    reset: frameModel,
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      eye.disconnect();
      controls.dispose();
      for (const item of ready.values()) void item.then((model) => model.traverse((node) => { if (node instanceof Mesh) { node.geometry.dispose(); (node.material as MeshStandardMaterial).dispose(); } })).catch(() => undefined);
      ground.geometry.dispose();
      ground.material.dispose();
      maps.wall.dispose();
      maps.roof.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

// Ինչ է անում այս ֆայլը. եկեղեցիների տեսակների 3D դիտիչը (three.js)՝ մոդելի բեռնում, լույս, ստվեր, պտույտ. կանչում է types-stage.tsx-ը։
