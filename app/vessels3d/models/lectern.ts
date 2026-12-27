import { BoxGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, MirroredRepeatWrapping, PlaneGeometry, Shape, Vector2, Vector3,
  type BufferAttribute, type BufferGeometry, type Material, type Texture } from "three";
import DATA from "../grakal.json";
import type { Bench } from "./bench";
import { contactShadow } from "./pieces";
import { HEIGHT } from "./types";

/** Չափերը՝ ամբողջական նկարի պիքսելներով (հատակը՝ y = 0)։ */
const { post: POST, foot: FOOT, board: BOARD } = DATA;
/** Տախտակի թեքությունը դեպի հետ, հաստությունները, դարակի խորությունը և ճակատի բարձրությունը։ */
const TILT = (32 * Math.PI) / 180, THICK = 24, FOOT_THICK = 44, SHELF_DEPTH = 58, SHELF_W = 806;

/** Տուփ՝ փայտի նույն խոշորությամբ բոլոր կողմերից։ */
function woodBox(w: number, h: number, d: number) {
  const g = new BoxGeometry(w, h, d), uv = g.attributes.uv as BufferAttribute;
  const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [a, b] = sides[Math.floor(i / 4)]; uv.setXY(i, (uv.getY(i) * b) / 110, (uv.getX(i) * a) / 280); }
  return g;
}

/** Թիթեղ եզրագծից. երեսին՝ լուսանկարը (uvOf), կողերին՝ հարթ փայտ։ */
function carvedPlate(points: Vector2[], depth: number, bevel: number, uvOf: (x: number, y: number) => [number, number]) {
  const g = new ExtrudeGeometry(new Shape(points), { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -depth / 2 + bevel);
  const p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute, face = g.groups[0];
  for (let i = 0; i < p.count; i++) {
    if (i >= face.start && i < face.start + face.count) uv.setXY(i, ...uvOf(p.getX(i), p.getY(i)));
    else uv.setXY(i, p.getZ(i) / 110, (p.getX(i) + p.getY(i)) / 280);
  }
  return g;
}

/**
 * Գրակալ՝ փորագրված փայտ։ Տախտակը (վեցաթև սերովբե), դարակը, սյունն ու ոտքերը՝ տիրոջ նկարներից. տախտակի ռելիեֆը իսկական ծավալ է,
 * մյուսներինը՝ լույսով։ Երեք ոտքը նույնն են՝ 120°-ով շրջված, ինչպես իրականում։
 */
export async function buildLectern(bench: Bench) {
  const { root, disposables, loadTexture, controls, fit } = bench;
  const names = ["board", "board-relief", "foot", "foot-relief", "shelf", "shelf-relief", "post", "post-relief", "wood"];
  const [board, boardRelief, foot, footRelief, shelf, shelfRelief, post, postRelief, wood] = await Promise.all(names.map((n) => loadTexture(`/vessels/grakal-${n}.webp`)));
  for (const t of [boardRelief, footRelief, shelfRelief, postRelief]) t.colorSpace = "";
  for (const t of [post, postRelief, wood]) t.wrapS = t.wrapT = MirroredRepeatWrapping;
  const carved = (map: Texture, bumpMap: Texture | null, bumpScale: number, color = 0xffffff) => {
    const m = new MeshStandardMaterial({ map, bumpMap, bumpScale, color, roughness: 0.6, metalness: 0, envMapIntensity: 0.42 });
    disposables.push(m);
    return m;
  };
  const plain = carved(wood, wood, 0.6);
  const model = new Group();
  const add = (g: BufferGeometry, m: Material | Material[], parent: Group = model) => { disposables.push(g); const mesh = new Mesh(g, m); parent.add(mesh); return mesh; };

  // Սյուն՝ պտտման մարմին. փորագրությունը շուրջը 4 անգամ, հայելային (առանց կարի), մեջտեղը՝ դիմացից։
  const profile = POST.profile.map(([r, y]) => new Vector2(r, y)).reverse();
  const column = new LatheGeometry([new Vector2(0.01, profile[0].y), ...profile, new Vector2(0.01, profile[profile.length - 1].y)], 96);
  const cp = column.attributes.position as BufferAttribute, cuv = column.attributes.uv as BufferAttribute, [y0, y1] = POST.tex;
  for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getX(i) * 4 + 0.5, (cp.getY(i) - y0) / (y1 - y0));
  add(column, carved(post, postRelief, 2.2));

  // Ոտքեր
  const s = FOOT.scale;
  const leg = carvedPlate(FOOT.outline.map(([x, y]) => new Vector2((FOOT.axis - x) * s, (FOOT.floor - y) * s)), FOOT_THICK, 3,
    (x, y) => [(FOOT.axis - x / s) / FOOT.w, 1 - (FOOT.floor - y / s) / FOOT.h]);
  const footMat = carved(foot, footRelief, 3);
  for (const k of [0, 1, 2]) add(leg, [footMat, plain]).rotation.y = -Math.PI / 2 + (k * Math.PI * 2) / 3;

  // Տախտակ և դարակ՝ միասին թեքված
  const top = new Group();
  const { w, h } = BOARD;
  top.position.set(0, profile[profile.length - 1].y - 4, 34);
  top.rotation.x = -TILT;
  model.add(top);
  add(woodBox(w, h, THICK), plain, top).position.set(0, h / 2, -THICK / 2 - 1);
  const face = add(new PlaneGeometry(w, h, bench.segs(344), bench.segs(216)), new MeshStandardMaterial({
    map: board, displacementMap: boardRelief, displacementScale: 18, bumpMap: boardRelief, bumpScale: 3, color: 0xab8a64, roughness: 0.66, envMapIntensity: 0.3,
  }), top);
  disposables.push(face.material as Material);
  face.position.set(0, h / 2, 0);
  // կողերի բարակ շերտերը և վերևի եզրը (նկարում տախտակից մի քիչ դուրս են)
  for (const x of [-1, 1]) add(woodBox(8, h + 10, THICK + 18), plain, top).position.set(x * (w / 2 + 3), h / 2 + 5, -THICK / 2 + 8);
  add(woodBox(w, 6, THICK + 8), plain, top).position.set(0, h + 1, -THICK / 2 + 3);
  // դարակը (գիրքը դրվում է սրա վրա) և փորագրված ճակատը
  add(woodBox(SHELF_W, 16, SHELF_DEPTH + THICK), plain, top).position.set(0, 0, (SHELF_DEPTH - THICK) / 2);
  const [sw, sh] = BOARD.shelf, k = SHELF_W / sw;
  const lip = [...BOARD.lip.map(([x, y]) => [x, y]), [sw, BOARD.lipBottom], [0, BOARD.lipBottom]].map(([x, y]) => new Vector2((x - sw / 2) * k, (BOARD.lipBottom - y) * k));
  add(carvedPlate(lip, 16, 2, (x, y) => [x / SHELF_W + 0.5, 1 - (BOARD.lipBottom - y / k) / sh]), [carved(shelf, shelfRelief, 4, 0xbfa585), plain], top).position.set(0, -9, SHELF_DEPTH + 6);
  // տախտակը սյանը պահող կտորը՝ հետևից
  add(woodBox(120, 190, 40), plain, top).position.set(0, 95, -THICK - 20);

  const total = top.position.y + h * Math.cos(TILT), scale = HEIGHT / total;
  model.scale.setScalar(scale);
  root.add(model, contactShadow(330 * scale));
  plain.side = DoubleSide;
  controls.maxPolarAngle = Math.PI / 2 + 0.05;
  bench.target = new Vector3(0, HEIGHT * 0.5, 0);
  bench.distance = fit(HEIGHT * 1.06, SHELF_W * scale * 1.1);
}

// Ինչ է անում այս ֆայլը. գրակալը (փորագրված տախտակ, դարակ, սյուն, երեք ոտք). կանչում է build.ts-ը, տվյալները՝ scripts/vessels3d/grakal.py-ից։
