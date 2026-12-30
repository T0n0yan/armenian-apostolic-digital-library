// Նարեկացու (Արմավիր) դռան փորագրությունը՝ կամար, խաչ, վարդյակ, մագաղաթ և երանիներ։ Տախտակները և շրջանակները՝ GLB-ում (narekatsi_door.py)։
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { carveCross } from "./cross";
import { arc, createRelief, type Relief, type Spot } from "./relief";
import { carveRosette, carveScroll } from "./rosette";
import { COLUMN, CROSS, drawTiles, FOOT, KINDS } from "./tiles";
import { BEATITUDES, drawBeatitude, drawPrayer } from "./words";

/** Չափերը մետրով. նույնն են scripts/church3d/narekatsi_door.py-ում։ Կենտրոնը դռան ներքևի մեջտեղն է։ */
const FACE = 11.572, FLOOR = 0.66;
const PANEL = { x: 0.743, low: 0.387, step: 0.448, wide: 0.23, tall: 0.29, z: 0.0235 };
const TILE = 0.0744, STEP = 0.086, SIDE = 0.3226, FOOT_Y = 0.103, SPRING = FOOT_Y + STEP * 18.5;
const LEAF = { half: 0.47, tall: 2.198 };
const SCROLL = { low: 0.3, high: 0.905, half: 0.2 };

/** Քառակուսիները՝ տեղը, թեքությունը և հյուսվածքը։ */
const SPOTS: [x: number, y: number, turn: number, kind: number][] = [
  ...[-1, 1].flatMap((k) => COLUMN.map((kind, i): [number, number, number, number] => [k * SIDE, SPRING - STEP * (i + 0.5), 0, kind])),
  ...FOOT.map((kind, i): [number, number, number, number] => [(i - 3) * 0.0806, FOOT_Y, 0, kind]),
  ...Array.from({ length: 12 }, (_, i): [number, number, number, number] => { const a = (7.5 + 15 * i) * Math.PI / 180; return [SIDE * Math.cos(a), SPRING + SIDE * Math.sin(a), a - Math.PI / 2, CROSS]; }),
];

function carveFrame(relief: Relief) {
  const square = (x: number, y: number, half: number, tall = half, turn = 0): Spot[] => ([[-half, -tall], [half, -tall], [half, tall], [-half, tall]] as const).map(([u, v]): Spot => [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]);
  for (const [x, y, turn] of SPOTS) relief.slab(square(x, y, TILE / 2, TILE / 2, turn), 0.022);
  for (const k of [-1, 1]) {
    relief.slab(square(k * SIDE, FOOT_Y, TILE / 2), 0.026);
    // Կիսասյունը, խոյակը և խարիսխը
    relief.band([[k * 0.405, 0.075], [k * 0.405, SPRING - 0.02]], { wide: 0.05, high: 0.03 });
    relief.slab(square(k * 0.405, SPRING, 0.041, 0.012), 0.044);
    relief.slab(square(k * 0.405, SPRING - 0.02, 0.033, 0.008), 0.038);
    relief.slab(square(k * 0.405, 0.045, 0.036, 0.03), 0.04);
  }
  relief.slab(square(0, 0.03, 0.44, 0.022), 0.02);
  relief.band(arc(0, SPRING + 0.01, 0.405, 0, 180, 24), { wide: 0.05, high: 0.03, groove: true });
  relief.slab([[-0.17, 0.165], [0.17, 0.165], [0.19, 0.268], [0, 0.29], [-0.19, 0.268]], 0.008); // մագաղաթի տակի տախտակը
}

/** Քանդակի տակի մեղմ ստվերը՝ որ խորությունը հեռվից էլ երևա։ */
function shade(paths: Relief["paths"], rosette: readonly [y: number, r: number]) {
  const dense = 620, canvas = document.createElement("canvas"), ctx = canvas.getContext("2d")!;
  const wide = canvas.width = Math.round(LEAF.half * 2 * dense), tall = canvas.height = Math.round(LEAF.tall * dense);
  const at = ([x, y]: Spot): Spot => [wide / 2 + x * dense, tall - y * dense];
  ctx.beginPath();
  ctx.arc(...at([0, rosette[0]]), rosette[1] * dense, 0, Math.PI * 2);
  ctx.fillStyle = "rgb(40 20 8 / 72%)";
  ctx.fill();
  // Գիծը նկարից դուրս է, ներսում միայն նրա ստվերն է
  ctx.shadowColor = "rgb(34 16 6 / 55%)";
  ctx.shadowOffsetX = wide * 2;
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [blur, grow] of [[5, 0.004], [16, 0.012]]) for (const path of paths) {
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = blur * 0.4;
    ctx.lineWidth = (path.wide + grow) * dense;
    ctx.beginPath();
    for (const spot of path.spots) { const [x, y] = at(spot); ctx.lineTo(x - wide * 2, y); }
    ctx.stroke();
    if (path.solid) ctx.fill();
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** Քառակուսիների երեսները մեկ մարմնով. ամեն մեկը վերցնում է իր հյուսվածքը ընդհանուր նկարից։ */
function tileFaces() {
  const at: number[] = [], uv: number[] = [];
  for (const [x, y, turn, kind] of SPOTS) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const [a, b] = [(u - 0.5) * (TILE - 0.004), (v - 0.5) * (TILE - 0.004)];
    at.push(x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn), 0.0225);
    uv.push((kind + u) / KINDS, v);
  }
  const faces = new BufferGeometry();
  faces.setAttribute("position", new Float32BufferAttribute(at, 3));
  faces.setAttribute("normal", new Float32BufferAttribute(at.map((_, i) => i % 3 === 2 ? 1 : 0), 3));
  faces.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return faces;
}

/** `oak`՝ մոդելի կաղնու նյութը, `sharp`՝ հյուսվածքի սրությունը, `dress`՝ գիշերային լույսը։ */
export function dressDoor(oak: MeshStandardMaterial, sharp: number, dress: (material: MeshStandardMaterial) => void) {
  const door = new Group(), rosette = [1.115, 0.172] as const, relief = createRelief();
  door.position.set(0, FLOOR, FACE);
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x = 0, y = 0, z = 0) => {
    dress(material);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    door.add(mesh);
  };
  const paint = (map: CanvasTexture) => new MeshStandardMaterial({ map, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetUnits: -1 });
  carveCross(relief, 1.685);
  carveRosette(relief, ...rosette);
  carveScroll(relief, SCROLL.low, SCROLL.high, SCROLL.half);
  carveFrame(relief);
  const shadow = shade(relief.paths, rosette);
  const wood = new MeshStandardMaterial({ map: oak.map, color: oak.color, roughness: 0.8 });
  add(relief.build(), wood);
  add(tileFaces(), new MeshStandardMaterial({ map: drawTiles(sharp), color: oak.color, roughness: 0.85 }));
  add(new PlaneGeometry(LEAF.half * 2, LEAF.tall), paint(shadow), 0, LEAF.tall / 2, 0.0015);
  const wide = SCROLL.half * 2 - 0.092, tall = SCROLL.high - SCROLL.low - 0.09;
  add(new PlaneGeometry(wide, tall), paint(drawPrayer(wide, tall, sharp)), 0, SCROLL.low + 0.06 + tall / 2, 0.0105);
  BEATITUDES.forEach((rows, i) => add(new PlaneGeometry(PANEL.wide, PANEL.tall), paint(drawBeatitude(rows, PANEL.wide, PANEL.tall, sharp)), i < 5 ? -PANEL.x : PANEL.x, PANEL.low + PANEL.step * (4 - (i % 5)), PANEL.z));
  return door;
}

// Ինչ է անում այս ֆայլը. հավաքում է դռան փորագրությունը մոդելի համար. կանչում է types-models.ts-ը։
