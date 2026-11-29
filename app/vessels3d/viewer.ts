// Եկեղեցական սպասքի 3D դիտիչ։ Մոդելները կառուցվում են իրական լուսանկարից.
// կլոր իրերը՝ պտտման մարմին (պրոֆիլը՝ նկարի եզրագծից, մակերեսը՝ հենց լուսանկարը),
// քշոցը՝ ռելիեֆով սկավառակ (խորության քարտեզից), խաչվառները՝ ծածանվող կտոր։
import {
  ACESFilmicToneMapping, AmbientLight, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Clock, Color, CylinderGeometry,
  IcosahedronGeometry, PointLight, Sprite, SpriteMaterial,
  DirectionalLight, DoubleSide, FrontSide, Group, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, SphereGeometry, SRGBColorSpace, TextureLoader,
  TorusGeometry, Vector3, WebGLRenderer, type Material, type Texture,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import ASSETS from "./assets.json";
import type { VesselId } from "./items";

type Rows = number[][];
type Lathe = { tex: string; w: number; h: number; axis: number; parts: Rows[]; flats: number[][] };
type Disk = { tex: string; relief: string; standTex?: string; bellTex?: string; bells?: number[][]; w: number; h: number; axis: number; diskBottom: number; parts: Rows[] };
type Banner = { tex: string; w: number; h: number; rod: number; pole: number };

export type VesselViewer = { dispose: () => void; setAutoRotate: (on: boolean) => void; reset: () => void; toggleLid?: () => boolean; swing?: () => void };

/** Առջևի այն անկյունը, որտեղ նկարը ճշգրիտ է (ռադիան)։ */
const FRONT = (68 * Math.PI) / 180;

/** Խաչվառի փայտը կտորից այսքան ետ է։ */
const POLE_Z = 0.11;

/** Ամբողջ իրի բարձրությունը 3D-ում (միավոր)։ */
const HEIGHT = 2;

export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Պտտման մարմին նկարի պրոֆիլից։ Ամեն կետի գույնը վերցվում է լուսանկարի համապատասխան տեղից, հետևը՝ առջևի հայելին։ */
function latheGeometry(rows: Rows, axis: number, w: number, h: number, scale: number, base: number, segments = 120) {
  // Կափարիչներ՝ վերևում և ներքևում (շառավիղ 0)։
  const first = rows[0], last = rows[rows.length - 1];
  const pts = [[first[0], 0, first[2]], ...rows, [last[0], 0, last[2]]];
  const ring = segments + 1;
  const pos = new Float32Array(pts.length * ring * 3);
  const uv = new Float32Array(pts.length * ring * 2);
  pts.forEach(([y, r, cx = axis], i) => {
    for (let j = 0; j < ring; j++) {
      // Կարը (seam)՝ հետևում, որ առջևում նորմալները հարթ լինեն։
      const t = Math.PI + (j / segments) * Math.PI * 2;
      const s = Math.sin(t);
      // Նկարի կողքերը (եզրի մոտ) ուժեղ ձգվում են. առջևի ±FRONT°-ը՝ ճշգրիտ, մնացածը՝ նույն հատվածի հայելին։
      let a = Math.atan2(s, Math.cos(t));
      const sign = Math.sign(a) || 1; a = Math.abs(a);
      const phi = a <= FRONT ? a : FRONT * (Math.PI - a) / (Math.PI - FRONT);
      const k = (i * ring + j) * 3;
      pos[k] = r * s * scale;
      pos[k + 1] = (base - y) * scale;
      pos[k + 2] = r * Math.cos(t) * scale;
      const q = (i * ring + j) * 2;
      // 0.94՝ եզրի մոտ ֆոնի պիքսելներ չվերցնելու համար։
      uv[q] = (cx + r * 0.96 * Math.sin(phi) * sign) / w;
      uv[q + 1] = 1 - y / h;
    }
  });
  const index: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * ring + j, b = a + 1, c = a + ring, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Հարթ կտրվածք նկարից (օր.՝ բուրվառի գագաթի խաչը)։ */
function flatPiece(texture: Texture, rect: number[], w: number, h: number, scale: number, base: number, axis: number, material: Material) {
  const [x0, y0, x1, y1] = rect;
  const geometry = new PlaneGeometry((x1 - x0) * scale, (y1 - y0) * scale);
  const uv = geometry.attributes.uv as BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / w, 1 - (y1 - uv.getY(i) * (y1 - y0)) / h);
  const mesh = new Mesh(geometry, material);
  mesh.position.set(((x0 + x1) / 2 - axis) * scale, (base - (y0 + y1) / 2) * scale, 0);
  void texture;
  return mesh;
}

/** Շղթա A-ից B՝ օղակներով (InstancedMesh)։ */
function chain(from: Vector3, to: Vector3, link: number, material: Material) {
  const length = from.distanceTo(to);
  const count = Math.max(2, Math.round(length / (link * 0.78)));
  const geometry = new TorusGeometry(link * 0.42, link * 0.1, 6, 12);
  geometry.scale(0.75, 1.25, 1);
  const mesh = new InstancedMesh(geometry, material, count);
  const dir = to.clone().sub(from).normalize();
  const align = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir);
  const twist = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
  const m = new Matrix4();
  for (let i = 0; i < count; i++) {
    const p = from.clone().lerp(to, (i + 0.5) / count);
    const q = align.clone();
    if (i % 2) q.multiply(twist);
    m.compose(p, q, new Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
  }
  return mesh;
}

function metal(tone: "silver" | "gold" | "dark") {
  const color = { silver: 0xd9d6cf, gold: 0xd8b56a, dark: 0x8d877c }[tone];
  return new MeshStandardMaterial({ color, metalness: 1, roughness: tone === "dark" ? 0.45 : 0.28, envMapIntensity: 1.1 });
}

/** Լուսանկարի ալֆան՝ առանձին մոխրագույն տեքստուրա (alphaMap-ը կարդում է կանաչ ալիքը)։ */
function alphaTexture(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < data.data.length; i += 4) { const a = data.data[i + 3]; data.data[i] = a; data.data[i + 1] = a; data.data[i + 2] = a; data.data[i + 3] = 255; }
  ctx.putImageData(data, 0, 0);
  return new CanvasTexture(canvas);
}

/** Փափուկ ստվեր իրի տակ։ */
function contactShadow(radius: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(0.55, "rgba(0,0,0,0.18)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const mesh = new Mesh(new PlaneGeometry(radius * 2, radius * 2), new MeshStandardMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, roughness: 1 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002;
  mesh.userData.shadow = true;
  return mesh;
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
  controls.rotateSpeed = 0.7;

  const root = new Group();
  scene.add(root);
  const loader = new TextureLoader();
  const disposables: { dispose: () => void }[] = [pmrem, envTexture];
  const tick: ((t: number, dt: number) => void)[] = [];
  let lidToggle: (() => boolean) | undefined;
  let swingAction: (() => void) | undefined;
  let target = new Vector3(0, HEIGHT / 2, 0);
  let distance = 6.4;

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

  async function buildLathe(data: Lathe, tone: "silver" | "gold") {
    const texture = await loadTexture(data.tex);
    const allRows = data.parts.flat();
    const bottom = Math.max(...allRows.map((row) => row[0]));
    const top = Math.min(...allRows.map((row) => row[0]), ...data.flats.map((f) => f[1]));
    const scale = HEIGHT / (bottom - top);
    const material = photoMaterial(texture, { side: DoubleSide });
    const meshes = data.parts.map((rows) => {
      const mesh = new Mesh(latheGeometry(rows, data.axis, data.w, data.h, scale, bottom), material);
      disposables.push(mesh.geometry);
      root.add(mesh);
      return mesh;
    });
    const flatMaterial = photoMaterial(texture, { side: DoubleSide, alphaTest: 0.5, bumpScale: 0.6 });
    const flats = data.flats.map((rect) => {
      const mesh = flatPiece(texture, rect, data.w, data.h, scale, bottom, data.axis, flatMaterial);
      disposables.push(mesh.geometry);
      root.add(mesh);
      return mesh;
    });
    const maxR = Math.max(...allRows.map((row) => row[1])) * scale;
    root.add(contactShadow(maxR * 1.5));
    void tone;
    return { scale, bottom, top, meshes, flats, maxR };
  }

  /** Ճոճանակ (երկու առանցքով). վերադարձնում է անկյուններն ու հարվածի ֆունկցիան։ */
  function pendulum(omega: number, damping: number) {
    const st = { x: 0, z: 0, vx: 0, vz: 0 };
    return {
      st,
      kick(vx: number, vz: number) { st.vx += vx; st.vz += vz; },
      step(dt: number, fx = 0, fz = 0) {
        const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
        for (let i = 0; i < n; i++) {
          st.vx += (-omega * omega * Math.sin(st.x) - damping * st.vx + fx) * h;
          st.vz += (-omega * omega * Math.sin(st.z) - damping * st.vz + fz) * h;
          st.x += st.vx * h; st.z += st.vz * h;
        }
      },
    };
  }

  /** Տեսախցիկի պտույտի արագությունը (ռադ/վրկ)՝ կախված մասերին «քամի» տալու համար։ */
  function azimuthSpeed() {
    let last = controls.getAzimuthalAngle();
    return (dt: number) => {
      const az = controls.getAzimuthalAngle();
      let d = az - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      last = az;
      return dt > 0 ? d / dt : 0;
    };
  }

  /** Կախված զանգուլակ՝ գնդակ + կեռիկ, ճոճվում է իր կախման կետի շուրջը։ */
  function hangingBell(radius: number, hook: number, material: Material, sphere: BufferGeometry) {
    const pivot = new Group();
    const hookGeometry = new CylinderGeometry(radius * 0.09, radius * 0.09, hook, 8);
    hookGeometry.translate(0, -hook / 2, 0);
    disposables.push(hookGeometry);
    const hookMaterial = metal("dark");
    disposables.push(hookMaterial);
    const bell = new Mesh(sphere, material);
    bell.scale.setScalar(radius);
    bell.position.y = -hook - radius * 0.95;
    pivot.add(new Mesh(hookGeometry, hookMaterial), bell);
    return pivot;
  }

  /** Գնդի UV՝ առջևից նկարի վրա պրոյեկցիա (զանգուլակի իրական լուսանկարը)։ */
  function projectedSphere(cx: number, cy: number, r: number, w: number, h: number) {
    const g = new SphereGeometry(1, 32, 20);
    const p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (cx + p.getX(i) * r * 0.92) / w, 1 - (cy - p.getY(i) * r * 0.92) / h);
    disposables.push(g);
    return g;
  }

  /** Բուրվառի շղթաներ, վերևի օղակ և կախված զանգուլակներ (բոլորը՝ ճոճվող խմբի ներսում)։ */
  function censerChains(group: Group, scale: number, bottom: number, attachY: number, attachR: number, lidY: number, lidR: number, topY: number) {
    const chainMaterial = metal("silver");
    const bellMaterial = metal("silver");
    disposables.push(chainMaterial, bellMaterial);
    const top = new Vector3(0, topY, 0);
    const link = 0.07;
    const angles = [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3];
    for (const a of angles) {
      const low = new Vector3(Math.sin(a) * attachR, (bottom - attachY) * scale, Math.cos(a) * attachR);
      const through = new Vector3(Math.sin(a) * (lidR + 0.02), (bottom - lidY) * scale, Math.cos(a) * (lidR + 0.02));
      const lower = chain(low, through, link, chainMaterial);
      const upper = chain(through, top.clone().add(new Vector3(Math.sin(a) * 0.04, 0, Math.cos(a) * 0.04)), link, chainMaterial);
      group.add(lower, upper);
      disposables.push(lower.geometry, upper.geometry);
    }
    // Կենտրոնական շղթա՝ կափարիչը բարձրացնելու համար։
    const center = chain(new Vector3(0, (bottom - lidY) * scale + 0.05, 0), top, link, chainMaterial);
    center.userData.lid = true;
    group.add(center);
    disposables.push(center.geometry);
    // Զանգուլակներ՝ շղթաներից կախված փոքր կեռիկներով։
    const sphere = new SphereGeometry(1, 28, 18);
    disposables.push(sphere);
    const bells = [0.58, 0.66, 0.62, 0.72].map((t, i) => {
      const a = angles[i % 3] + (i === 3 ? 0.4 : 0);
      const from = new Vector3(Math.sin(a) * (lidR + 0.02), (bottom - lidY) * scale, Math.cos(a) * (lidR + 0.02));
      const bell = hangingBell(0.062, 0.05, bellMaterial, sphere);
      bell.position.copy(from.lerp(top, t)).add(new Vector3(Math.sin(a) * 0.03, 0, Math.cos(a) * 0.03));
      group.add(bell);
      return bell;
    });
    const ringGeometry = new TorusGeometry(0.1, 0.018, 10, 32);
    disposables.push(ringGeometry);
    const ring = new Mesh(ringGeometry, chainMaterial);
    ring.position.set(0, topY + 0.09, 0);
    group.add(ring);
    return bells;
  }

  /** Փափուկ ծխի կտոր (canvas)։ */
  function puffTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    for (let i = 0; i < 14; i++) {
      const x = 64 + (Math.random() - 0.5) * 46, y = 64 + (Math.random() - 0.5) * 46, r = 16 + Math.random() * 30;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.22)"); g.addColorStop(0.6, "rgba(255,255,255,0.08)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    }
    const t = new CanvasTexture(c);
    disposables.push(t);
    return t;
  }

  /** Խնկի ծուխ. կտորները ծնվում են աղբյուրից, բարձրանում, լայնանում և մարում (աշխարհի կոորդինատներում)։ */
  function smoke(source: () => { at: Vector3; rate: number; size: number; ring?: number; out?: number }) {
    const texture = puffTexture();
    const pool: { sprite: Sprite; age: number; life: number; vel: Vector3; s0: number; s1: number; spin: number; on: boolean }[] = [];
    for (let i = 0; i < 110; i++) {
      const material = new SpriteMaterial({ map: texture, color: 0xd6d6dc, transparent: true, depthWrite: false, opacity: 0 });
      disposables.push(material);
      const sprite = new Sprite(material);
      sprite.visible = false;
      root.add(sprite);
      pool.push({ sprite, age: 0, life: 1, vel: new Vector3(), s0: 0.1, s1: 0.6, spin: 0, on: false });
    }
    let carry = 0, last = new Vector3(), first = true;
    tick.push((t, dt) => {
      const { at, rate, size, ring = 0, out = 0 } = source();
      const emitterVel = first ? new Vector3() : at.clone().sub(last).divideScalar(Math.max(dt, 1e-3));
      last.copy(at); first = false;
      carry += rate * dt;
      while (carry >= 1) {
        carry -= 1;
        const p = pool.find((x) => !x.on);
        if (!p) break;
        p.on = true; p.age = 0; p.life = 5 + Math.random() * 2.5;
        // ring > 0՝ ծուխը դուրս է գալիս շրջանաձև արանքից (ամանի և կափարիչի միջև)՝ դեպի դուրս։
        const a = Math.random() * Math.PI * 2, dir = new Vector3(Math.sin(a), 0, Math.cos(a));
        p.sprite.position.copy(at).addScaledVector(dir, ring * (0.75 + Math.random() * 0.25)).add(new Vector3(0, (Math.random() - 0.5) * 0.03, 0));
        p.vel.set((Math.random() - 0.5) * 0.05, 0.22 + Math.random() * 0.1, (Math.random() - 0.5) * 0.05).addScaledVector(dir, out * (0.7 + Math.random() * 0.6)).addScaledVector(emitterVel, 0.25);
        p.s0 = size * (0.8 + Math.random() * 0.5); p.s1 = size * (7 + Math.random() * 4);
        p.spin = (Math.random() - 0.5) * 0.6;
        (p.sprite.material as SpriteMaterial).rotation = Math.random() * Math.PI * 2;
        p.sprite.visible = true;
      }
      for (const p of pool) {
        if (!p.on) continue;
        p.age += dt;
        const k = p.age / p.life;
        if (k >= 1) { p.on = false; p.sprite.visible = false; continue; }
        // Թեթև պտտվող հոսանք՝ ծուխը չբարձրանա ուղիղ գծով։
        p.vel.x += Math.sin(t * 0.9 + p.sprite.position.y * 3.1) * 0.03 * dt;
        p.vel.z += Math.cos(t * 0.7 + p.sprite.position.y * 2.3) * 0.03 * dt;
        p.vel.multiplyScalar(Math.exp(-0.35 * dt)); p.vel.y += 0.05 * dt;
        p.sprite.position.addScaledVector(p.vel, dt);
        const grow = 1 - Math.pow(1 - k, 2.2);
        p.sprite.scale.setScalar(p.s0 + (p.s1 - p.s0) * grow);
        const m = p.sprite.material as SpriteMaterial;
        m.opacity = Math.min(1, k / 0.1) * Math.pow(1 - k, 1.4) * 0.8;
        m.rotation += p.spin * dt;
      }
    });
  }

  /** Ածուխ և խունկ բուրվառի ամանի մեջ + շիկացման լույս։ */
  function coals(group: Group, y: number, radius: number) {
    const ash = new Mesh(new CircleGeometry(radius, 40), new MeshStandardMaterial({ color: 0x24201d, roughness: 1 }));
    ash.rotation.x = -Math.PI / 2; ash.position.y = y;
    disposables.push(ash.geometry, ash.material as Material);
    group.add(ash);
    const embers: MeshStandardMaterial[] = [];
    for (let i = 0; i < 7; i++) {
      const g = new IcosahedronGeometry(1, 1);
      const p = g.attributes.position as BufferAttribute;
      for (let j = 0; j < p.count; j++) { const f = 0.75 + Math.random() * 0.4; p.setXYZ(j, p.getX(j) * f, p.getY(j) * f * 0.7, p.getZ(j) * f); }
      g.computeVertexNormals();
      const m = new MeshStandardMaterial({ color: 0x161312, roughness: 0.95, emissive: 0xc2300a, emissiveIntensity: 0.1, flatShading: true });
      embers.push(m);
      disposables.push(g, m);
      const lump = new Mesh(g, m);
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.5, d = i === 0 ? 0 : radius * (0.35 + Math.random() * 0.3);
      lump.scale.setScalar(radius * (0.2 + Math.random() * 0.1));
      lump.position.set(Math.sin(a) * d, y + radius * 0.08, Math.cos(a) * d);
      lump.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      group.add(lump);
    }
    const resin = new MeshStandardMaterial({ color: 0xb8924a, roughness: 0.45, metalness: 0 });
    const grain = new IcosahedronGeometry(1, 0);
    disposables.push(resin, grain);
    for (let i = 0; i < 14; i++) {
      const g = new Mesh(grain, resin);
      const a = Math.random() * Math.PI * 2, d = Math.random() * radius * 0.45;
      g.scale.setScalar(radius * (0.05 + Math.random() * 0.04));
      g.position.set(Math.sin(a) * d, y + radius * 0.22 + Math.random() * radius * 0.06, Math.cos(a) * d);
      g.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      group.add(g);
    }
    const glow = new PointLight(0xff6a2a, 0.2, radius * 4, 2);
    glow.position.set(0, y + radius * 0.3, 0);
    group.add(glow);
    tick.push((t) => {
      embers.forEach((m, i) => { m.emissiveIntensity = 0.04 + 0.16 * (0.5 + 0.5 * Math.sin(t * (2.1 + i * 0.37) + i * 1.7)) * (0.7 + 0.3 * Math.sin(t * 7.3 + i)); });
      glow.intensity = 0.18 + 0.08 * Math.sin(t * 5.3) * Math.sin(t * 2.2 + 1);
    });
  }

  async function buildCenser() {
    const data = ASSETS.burvar as Lathe;
    const { scale, bottom, meshes, flats } = await buildLathe(data, "silver");
    const [lidRows, bowlRows] = data.parts;
    const lidBottom = Math.max(...lidRows.map((r) => r[0]));
    const lidTop = Math.min(...lidRows.map((r) => r[0]));
    const lidR = Math.max(...lidRows.map((r) => r[1])) * scale;
    const bowlTop = Math.min(...bowlRows.map((r) => r[0]));
    const rimR = bowlRows.slice(0, 12).reduce((m, r) => Math.max(m, r[1]), 0);
    const floor = bowlRows.find((r) => r[0] > bowlTop + 20 && r[1] < rimR * 0.62)?.[0] ?? bowlTop + 200;
    const coalY = bowlTop + (floor - bowlTop) * 0.2;
    const coalR = (bowlRows.reduce((best, r) => (Math.abs(r[0] - coalY) < Math.abs(best[0] - coalY) ? r : best), bowlRows[0])[1]) * scale * 0.94;
    const topY = HEIGHT * 1.55;

    // Ամբողջ բուրվառը՝ ճոճանակ վերևի օղակից։
    const swing = new Group();
    swing.position.y = topY;
    const body = new Group();
    body.position.y = -topY;
    swing.add(body);
    // Կախված է. գետնի ստվերը պետք չէ։
    for (const child of [...root.children]) { root.remove(child); if (!child.userData.shadow) body.add(child); }
    root.add(swing);
    const bells = censerChains(body, scale, bottom, bowlTop + 20, rimR * scale * 0.98, lidBottom - 30, lidR * 0.92, topY);
    coals(body, (bottom - coalY) * scale, coalR);

    // Կափարիչ՝ բարձրանում/իջնում է կենտրոնական շղթայով։
    const lid = [meshes[0], ...flats];
    for (const mesh of lid) mesh.userData.baseY = mesh.position.y;
    const closedDrop = (bowlTop - lidBottom + 6) * scale;
    let open = true, progress = 1;
    lidToggle = () => { open = !open; return open; };

    const sway = pendulum(2.9, 0.32);
    const bellSwing = bells.map(() => pendulum(9, 2.2));
    const speed = azimuthSpeed();
    swingAction = () => sway.kick(2.6, 0.5);
    tick.push((t, dt) => {
      const goal = open ? 1 : 0;
      progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 1.2);
      const ease = progress * progress * (3 - 2 * progress);
      for (const mesh of lid) mesh.position.y = mesh.userData.baseY - (1 - ease) * closedDrop;
      // Պտտելիս՝ թեթև ճոճում, հանգստի ժամանակ՝ հազիվ նկատելի։
      const w = speed(dt);
      sway.kick(0, -w * 0.02);
      sway.step(dt, Math.sin(t * 0.6) * 0.03, Math.cos(t * 0.45) * 0.02);
      swing.rotation.x = sway.st.x; swing.rotation.z = sway.st.z;
      // Զանգուլակները ձգտում են ուղղահայաց մնալ (ուշացումով)՝ ճոճվում են բուրվառի հակառակ։
      bellSwing.forEach((b, i) => {
        b.step(dt, -sway.st.vx * 6 - sway.st.x * 81, -sway.st.vz * 6 - sway.st.z * 81);
        bells[i].rotation.x = b.st.x; bells[i].rotation.z = b.st.z;
      });
    });
    const lidLocal = new Vector3(0, (bottom - lidTop) * scale, 0);
    const gapLocal = new Vector3(0, ((bottom - bowlTop) + (bottom - lidBottom)) / 2 * scale, 0);
    // Բաց՝ ծուխը դուրս է գալիս արանքից, փակ՝ կափարիչի գագաթի անցքերից։
    smoke(() => open && progress > 0.6
      ? { at: body.localToWorld(gapLocal.clone()), rate: 18, size: 0.07, ring: rimR * scale * 0.85, out: 0.22 }
      : { at: body.localToWorld(lidLocal.clone().setY(lidLocal.y - (1 - progress) * closedDrop)), rate: 9, size: 0.06 });
    smoke(() => ({ at: body.localToWorld(lidLocal.clone().setY(lidLocal.y - (1 - progress) * closedDrop)), rate: 4, size: 0.045 }));
    target = new Vector3(0, HEIGHT * 0.82, 0);
    distance = fit(HEIGHT * 1.75, 1.3);
  }

  async function build() {
    if (id === "ashtanak" || id === "khnkaman") {
      const { maxR } = await buildLathe(ASSETS[id] as Lathe, "silver");
      target = new Vector3(0, HEIGHT / 2, 0);
      distance = fit(HEIGHT, maxR * 2);
    } else if (id === "burvar") {
      await buildCenser();
    } else if (id === "kshots" || id === "chachanch") {
      await buildDisk(id);
    } else {
      await buildBanner(ASSETS[id] as Banner);
    }
    // Բուրվառը՝ մի քիչ վերևից, որ ամանի մեջ ածուխն ու խունկը երևան։
    const dir = new Vector3(0, id === "burvar" ? 0.42 : 0.12, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, distance);
    controls.target.copy(target);
    controls.minDistance = distance * 0.45;
    controls.maxDistance = distance * 1.5;
    controls.saveState();
    resize();
    onReady?.();
  }

  /** Քշոց և ճաճանչ. ռելիեֆով սկավառակ (առջև + շրջված հետև), ոտքը՝ պտտման մարմին, քշոցի զանգուլակները՝ կախված։ */
  async function buildDisk(kind: "kshots" | "chachanch") {
    const data = ASSETS[kind] as Disk;
    const standUrl = data.standTex ?? data.bellTex ?? data.tex;
    const [texture, relief, standTexture] = await Promise.all([loadTexture(data.tex), loadTexture(data.relief), loadTexture(standUrl)]);
    relief.colorSpace = "";
    const scale = HEIGHT / data.h;
    const width = data.w * scale, height = data.h * scale;
    const material = new MeshPhysicalMaterial({
      map: texture, alphaTest: 0.45, displacementMap: relief, displacementScale: kind === "kshots" ? 0.09 : 0.06, bumpMap: texture, bumpScale: 1.6,
      metalness: 0.5, roughness: 0.38, envMapIntensity: 0.9, side: FrontSide,
    });
    disposables.push(material);
    const geometry = new PlaneGeometry(width, height, 240, Math.round((240 * data.h) / data.w));
    disposables.push(geometry);
    const front = new Mesh(geometry, material);
    // Հետևի կողմը՝ նույն սկավառակը շրջված (հետևից նույնն է երևում, ինչ առջևից)։
    const back = new Mesh(geometry, material);
    back.rotation.y = Math.PI;
    front.position.set((data.w / 2 - data.axis) * scale, height / 2, 0);
    back.position.set(-front.position.x, height / 2, 0);
    root.add(front, back);
    const stem = new Mesh(latheGeometry(data.parts[0], data.axis, data.w, data.h, scale, data.h), photoMaterial(standTexture));
    disposables.push(stem.geometry);
    root.add(stem);
    if (kind === "kshots") {
      const last = data.parts[0][data.parts[0].length - 1];
      const poleMaterial = metal("dark");
      const poleGeometry = new CylinderGeometry(last[1] * scale, last[1] * scale * 1.08, 1.2, 40);
      disposables.push(poleMaterial, poleGeometry);
      const pole = new Mesh(poleGeometry, poleMaterial);
      pole.position.y = -0.6;
      root.add(pole);
      // Զանգուլակներ՝ միայն դրանք են շարժվում, սկավառակը՝ ոչ։
      const bellMaterial = photoMaterial(standTexture, { bumpScale: 0.8, metalness: 0.55, roughness: 0.32 });
      const bells = (data.bells ?? []).map(([cx, cy, r, hook]) => {
        const bell = hangingBell(r * scale, hook * scale, bellMaterial, projectedSphere(cx, cy, r, data.w, data.h));
        bell.position.set((cx - data.axis) * scale, (data.h - (cy - r - hook)) * scale, 0);
        root.add(bell);
        return bell;
      });
      const swings = bells.map(() => pendulum(7 + Math.random() * 1.5, 1.6));
      const speed = azimuthSpeed();
      swingAction = () => swings.forEach((p, i) => p.kick((Math.random() - 0.5) * 5, (i % 2 ? 1 : -1) * (2.5 + Math.random() * 2)));
      tick.push((t, dt) => {
        const w = speed(dt);
        swings.forEach((p, i) => {
          p.kick(w * 0.02 * (bells[i].position.x > 0 ? 1 : -1), 0);
          p.step(dt, Math.sin(t * 1.3 + i) * 0.4, Math.cos(t * 1.1 + i * 2) * 0.3);
          bells[i].rotation.x = p.st.x; bells[i].rotation.z = p.st.z;
        });
      });
      target = new Vector3(0, HEIGHT * 0.55, 0);
      distance = fit(HEIGHT * 1.15, width);
    } else {
      const maxR = Math.max(...data.parts[0].map((r) => r[1])) * scale;
      root.add(contactShadow(maxR * 1.6));
      target = new Vector3(0, HEIGHT / 2, 0);
      distance = fit(HEIGHT, width);
    }
  }

  async function buildBanner(data: Banner) {
    const texture = await loadTexture(data.tex);
    const image = texture.image as HTMLImageElement;
    const alpha = alphaTexture(image);
    alpha.minFilter = LinearFilter;
    disposables.push(alpha);
    const scale = (HEIGHT * 1.2) / data.h;
    const clothH = (data.h - data.rod) * scale, width = data.w * scale;
    const offsetX = (data.w / 2 - data.pole) * scale;
    const topY = (data.h - data.rod) * scale; // կտորի վերին եզրը
    // Կտոր՝ ծածանվող (ամեն կադրում վերահաշվարկվող գագաթներ)։
    const cols = 40, rowsN = 64;
    const geometry = new PlaneGeometry(width, clothH, cols, rowsN);
    const uv = geometry.attributes.uv as BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * ((data.h - data.rod) / data.h));
    const base = (geometry.attributes.position as BufferAttribute).array.slice() as Float32Array;
    disposables.push(geometry);
    const velvet = new MeshPhysicalMaterial({ map: texture, alphaTest: 0.5, roughness: 0.95, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new Color(0x5a1a28), side: FrontSide, envMapIntensity: 0.12, toneMapped: false });
    const backside = new MeshPhysicalMaterial({ color: 0x3a0f18, alphaMap: alpha, alphaTest: 0.5, roughness: 0.95, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new Color(0x6a2232), side: BackSide, envMapIntensity: 0.12, toneMapped: false });
    disposables.push(velvet, backside);
    const cloth = new Group();
    cloth.add(new Mesh(geometry, velvet), new Mesh(geometry, backside));
    cloth.position.set(offsetX, clothH / 2, 0);
    root.add(cloth);
    // Վերևի մասը (խաչ, պարաններ, ձող)՝ հարթ կտրվածք։
    const topMaterial = new MeshStandardMaterial({ map: texture, alphaTest: 0.5, side: DoubleSide, roughness: 0.8, metalness: 0, envMapIntensity: 0.15, toneMapped: false });
    disposables.push(topMaterial);
    const topPiece = flatPiece(texture, [0, 0, data.w, data.rod + 4], data.w, data.h, scale, data.h, data.w / 2, topMaterial);
    topPiece.position.x += offsetX;
    root.add(topPiece);
    // Փայտե ձողը՝ իրական գլան, կտորի ետևից իջնում է ներքև։
    const wood = new MeshStandardMaterial({ color: 0x6b4428, roughness: 0.55, metalness: 0.05 });
    disposables.push(wood);
    const poleLen = topY + 0.55;
    const poleGeometry = new CylinderGeometry(0.022, 0.026, poleLen, 20);
    disposables.push(poleGeometry);
    const pole = new Mesh(poleGeometry, wood);
    pole.position.set(0, topY - poleLen / 2 + 0.02, -POLE_Z);
    root.add(pole);
    const rodGeometry = new CylinderGeometry(0.014, 0.014, width * 1.02, 16);
    disposables.push(rodGeometry);
    const rod = new Mesh(rodGeometry, metal("gold"));
    rod.rotation.z = Math.PI / 2;
    rod.position.set(offsetX, topY + 0.004, -0.008);
    root.add(rod);
    root.position.y = 0.5;

    // Ծածանում. մշտական թեթև քամի + պտտելիս ճոճում (զսպանակ)։
    const pos = geometry.attributes.position as BufferAttribute;
    let lastAz = controls.getAzimuthalAngle(), swing = 0, vel = 0;
    tick.push((t, dt) => {
      const az = controls.getAzimuthalAngle();
      let d = az - lastAz; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      lastAz = az;
      vel += d * 6;
      vel += -swing * 26 * dt; vel *= Math.exp(-2.2 * dt); swing += vel * dt * 3;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const depth = Math.min(1, Math.max(0, (clothH / 2 - y) / clothH)); // 0 վերևում, 1 ներքևում
        const k = Math.pow(depth, 1.25);
        const wave = Math.sin(x * 5.5 + t * 1.6 + y * 1.3) * 0.022 + Math.sin(y * 4.2 - t * 1.1) * 0.016 + Math.sin(x * 11 - t * 2.3) * 0.006;
        // Կտորը երբեք չպետք է անցնի փայտի ետևը (փայտը՝ -POLE_Z-ում)։
        const z = k * (wave + swing * 0.5 * (0.7 + 0.3 * Math.sin(x * 3 + y * 2)));
        pos.setZ(i, Math.max(z, -POLE_Z + 0.045));
        pos.setX(i, x + k * swing * 0.06);
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
    });
    // Միայն կողքով պտտել (հետևը տեսնելու համար), վեր-վար՝ գրեթե ոչ։
    controls.minPolarAngle = Math.PI / 2 - 0.12;
    controls.maxPolarAngle = Math.PI / 2 + 0.08;
    controls.autoRotateSpeed = 0.7;
    target = new Vector3(0, 0.5 + (data.h * scale) / 2 - 0.05, 0);
    distance = fit(data.h * scale * 1.05, width);
  }

  // Վերևից շատ չնայել (ներսը դատարկ է), ներքևից էլ՝ ոչ։
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = Math.PI / 2 + 0.25;

  /** Հեռավորություն, որ իրը (բարձրություն × լայնություն) տեղավորվի կադրում։ */
  function fit(height: number, width: number) {
    const v = Math.tan((camera.fov * Math.PI) / 360);
    return Math.max(height / 2 / v, width / 2 / (v * 0.75)) * 1.18;
  }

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
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    const t = clock.elapsedTime;
    controls.update(dt);
    for (const fn of tick) fn(t, dt);
    renderer.render(scene, camera);
  };
  loop();
  void build().catch(() => onReady?.());

  return {
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect(); io.disconnect();
      renderer.domElement.removeEventListener("pointerdown", stopAuto);
      controls.dispose();
      for (const d of disposables) d.dispose();
      scene.traverse((o) => { if ((o as Mesh).isMesh) (o as Mesh).geometry?.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
    },
    setAutoRotate(on) { controls.autoRotate = on; },
    reset() { controls.reset(); },
    get toggleLid() { return lidToggle; },
    get swing() { return swingAction; },
  };
}
