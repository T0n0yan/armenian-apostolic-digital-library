// Մագաղաթը որպես three.js խումբ. երկու գլան (Sculta-ով արված GLB) և նրանց միջև փաթաթված թուղթ։
// Թուղթը իրական պարույր է. բացելիս շերտերը բացվում են, գլանները պտտվում են։ Կարելի է օգտագործել ցանկացած էջում.
//   const scroll = await createParchmentScroll(renderer); scene.add(scroll.group); scroll.setOpen(0.7);
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DEFAULT_TEXT, PAPER_HEIGHT, PAPER_LENGTH, paintParchment, type ParchmentText } from "./texture";

export const ROLLER_URL = "/parchment/roller.glb";

const ROD_RADIUS = 0.0102; // փայտե ձողը + մի քիչ (GLB-ում 0.0095)
const LAYER = 0.0011;      // շերտերի հեռավորությունը պարույրում (տեսանելիության համար մի քիչ հաստ)
const MAX_SPAN = 0.64;     // բացված մասը
const MIN_SPAN = 0.074;    // փակ ժամանակ
const SEGMENTS = 640;      // թղթի երկայնքով
const ROWS = 30;           // թղթի բարձրությամբ

export type ParchmentScroll = {
  group: THREE.Group;
  /** 0՝ փակ, 1՝ ամբողջովին բացված */
  setOpen(open: number): void;
  readonly open: number;
  dispose(): void;
};

// Մեղմ, կրկնվող «աղմուկ»՝ թղթի ալիքավորության և եզրերի անհարթության համար
function hash(n: number) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function noise1(x: number) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; }
function noise2(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(i + j * 57), b = hash(i + 1 + j * 57), c = hash(i + (j + 1) * 57), d = hash(i + 1 + (j + 1) * 57);
  return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
}

/** Թղթի ձևը տվյալ բացվածության համար. վերադարձնում է նաև գլանների դիրքն ու պտույտը։ */
function layout(open: number) {
  const span = MIN_SPAN + (MAX_SPAN - MIN_SPAN) * open;
  const rolled = (PAPER_LENGTH - span) / 2;
  const radius = Math.sqrt(ROD_RADIUS * ROD_RADIUS + (rolled * LAYER) / Math.PI);
  const b = LAYER / (2 * Math.PI);
  // պարույրի անկյունը՝ ելքի կետից d հեռավորության վրա (d = Rθ − bθ²/2)
  const theta = (d: number) => (radius - Math.sqrt(Math.max(0, radius * radius - 2 * b * d))) / b;
  return { span, rolled, radius, b, theta, turns: theta(rolled) };
}

function buildPaper(positions: Float32Array, open: number) {
  const { span, rolled, radius, b, theta } = layout(open);
  const half = PAPER_HEIGHT / 2;
  let k = 0;
  for (let i = 0; i <= SEGMENTS; i++) {
    const s = (i / SEGMENTS) * PAPER_LENGTH;
    // եզրերի անհարթություն (deckled edge)՝ ամեն կողմում իրենը
    const top = half - 0.0016 * noise1(s * 90) - 0.0008 * noise1(s * 400 + 3);
    const bottom = -half + 0.0016 * noise1(s * 90 + 50) + 0.0008 * noise1(s * 400 + 9);
    for (let j = 0; j <= ROWS; j++) {
      const v = j / ROWS;
      const y = bottom + (top - bottom) * v;
      let x: number, z: number;
      if (s < rolled) {
        const t = theta(rolled - s), r = radius - b * t;
        x = -span / 2 - r * Math.sin(t); z = r * Math.cos(t);
      } else if (s > rolled + span) {
        const t = theta(s - rolled - span), r = radius - b * t;
        x = span / 2 + r * Math.sin(t); z = r * Math.cos(t);
      } else {
        const u = s - rolled, w = Math.sin((Math.PI * u) / span) ** 2;
        // մեղմ ներս թեքություն + կաշվի ալիքավորություն (cockling), ծայրերում զրո
        const sag = -0.006 * open * w;
        const cockle = 0.0022 * w * (noise2(u * 14, y * 16) - 0.5) + 0.0009 * w * (noise2(u * 40 + 7, y * 45) - 0.5);
        // վերև/ներքև եզրերը մի քիչ առաջ են ծռված (կաշին ձգտում է ոլորվել)
        const curl = 0.004 * w * Math.pow(Math.abs(y) / half, 4);
        x = -span / 2 + u; z = radius + sag + cockle + curl;
      }
      positions[k++] = x; positions[k++] = y; positions[k++] = z;
    }
  }
  return layout(open);
}

function paperIndex(flip: boolean) {
  const index: number[] = [];
  const row = ROWS + 1;
  for (let i = 0; i < SEGMENTS; i++) {
    for (let j = 0; j < ROWS; j++) {
      const a = i * row + j, bq = (i + 1) * row + j, c = i * row + j + 1, d = (i + 1) * row + j + 1;
      if (flip) index.push(a, c, bq, bq, c, d); else index.push(a, bq, c, bq, d, c);
    }
  }
  return index;
}

/** Ստեղծում է մագաղաթը։ `renderer`-ը պետք է տեքստուրայի առավելագույն չափն իմանալու համար։ */
export async function createParchmentScroll(renderer: THREE.WebGLRenderer, options: { text?: ParchmentText; open?: number; rollerUrl?: string } = {}): Promise<ParchmentScroll> {
  const group = new THREE.Group();
  group.name = "parchment-scroll";
  const maxSize = renderer.capabilities.maxTextureSize;
  const [gltf, canvases] = await Promise.all([
    new GLTFLoader().loadAsync(options.rollerUrl ?? ROLLER_URL),
    paintParchment(options.text ?? DEFAULT_TEXT, MAX_SPAN - 0.03, maxSize),
  ]);

  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texture = (source: HTMLCanvasElement, color: boolean) => {
    const map = new THREE.CanvasTexture(source);
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = anisotropy;
    map.userData.mimeType = "image/jpeg"; // GLB-ն փոքր լինի (PNG-ով ~11 ՄԲ էր)
    return map;
  };
  const frontMap = texture(canvases.front, true), backMap = texture(canvases.back, true), bumpMap = texture(canvases.bump, false);
  const frontMat = new THREE.MeshStandardMaterial({ name: "parchment-front", map: frontMap, bumpMap, bumpScale: 1.2, roughness: 0.82, metalness: 0 });
  const backMat = new THREE.MeshStandardMaterial({ name: "parchment-back", map: backMap, bumpMap, bumpScale: 1.2, roughness: 0.88, metalness: 0, color: 0xe6d2a8 });

  // UV-ները անփոփոխ են (թղթի երկայնքով u, բարձրությամբ v), փոխվում են միայն դիրքերը
  const count = (SEGMENTS + 1) * (ROWS + 1);
  const uv = new Float32Array(count * 2);
  for (let i = 0, k = 0; i <= SEGMENTS; i++) for (let j = 0; j <= ROWS; j++) { uv[k++] = i / SEGMENTS; uv[k++] = j / ROWS; }
  const positions = new Float32Array(count * 3);
  const front = new THREE.BufferGeometry();
  front.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  front.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  front.setIndex(paperIndex(false));
  const back = new THREE.BufferGeometry();
  const backNormals = new Float32Array(count * 3);
  back.setAttribute("position", front.getAttribute("position"));
  back.setAttribute("uv", front.getAttribute("uv"));
  back.setAttribute("normal", new THREE.BufferAttribute(backNormals, 3));
  back.setIndex(paperIndex(true));
  const frontMesh = new THREE.Mesh(front, frontMat); frontMesh.name = "paper-front";
  const backMesh = new THREE.Mesh(back, backMat); backMesh.name = "paper-back";
  frontMesh.frustumCulled = backMesh.frustumCulled = false;
  group.add(frontMesh, backMesh);

  // Գլանները. Sculta-ն արտահանում է Y-վերև, ձողը կանգնած է Y-ի երկայնքով
  const roller = gltf.scene;
  roller.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (mat.name === "gold") { mat.envMapIntensity = 1.3; mat.roughness = 0.26; }
    if (mat.name === "walnut") { mat.envMapIntensity = 0.6; }
  });
  const size = new THREE.Box3().setFromObject(roller).getSize(new THREE.Vector3());
  if (size.z > size.y) roller.rotation.x = -Math.PI / 2; // եթե մոդելը մնացել է Z-վերև
  const left = new THREE.Group(), right = new THREE.Group();
  left.name = "roller-left"; right.name = "roller-right";
  left.add(roller); right.add(roller.clone());
  group.add(left, right);

  let current = -1;
  const scroll: ParchmentScroll = {
    group,
    get open() { return current; },
    setOpen(value: number) {
      const open = Math.min(1, Math.max(0, value));
      if (open === current) return;
      current = open;
      const { span, turns } = buildPaper(positions, open);
      front.getAttribute("position").needsUpdate = true;
      front.computeVertexNormals();
      const normals = front.getAttribute("normal").array as Float32Array;
      for (let i = 0; i < normals.length; i++) backNormals[i] = -normals[i];
      back.getAttribute("normal").needsUpdate = true;
      front.computeBoundingSphere(); back.boundingSphere = front.boundingSphere;
      left.position.set(-span / 2, 0, 0); right.position.set(span / 2, 0, 0);
      left.rotation.y = -turns; right.rotation.y = turns;
    },
    dispose() {
      front.dispose(); back.dispose(); frontMat.dispose(); backMat.dispose();
      frontMap.dispose(); backMap.dispose(); bumpMap.dispose();
      roller.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (mesh.isMesh) { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
      });
    },
  };
  scroll.setOpen(options.open ?? 1);
  return scroll;
}
