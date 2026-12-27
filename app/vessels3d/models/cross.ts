import { BufferAttribute, ExtrudeGeometry, Shape, Vector2, FrontSide, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Vector3 } from "three";
import ASSETS from "../assets.json";
import type { Bench } from "./bench";
import { latheGeometry } from "./lathe-geometry";
import { contactShadow } from "./pieces";
import { type Cross, HEIGHT } from "./types";

/**
 * Օրհնության խաչ. թիթեղը՝ առջևից և հետևից ռելիեֆով (խորության քարտեզից), եզրը՝ նկարի եզրագծից ծավալային կող,
 * բռնակը՝ պտտման մարմին։ Հետևը՝ առջևի նույն պատկերը (⚑ Ճշտել՝ իրական խաչի հետևը կարող է այլ լինել)։
 */
export async function buildCross(bench: Bench) {
  const { root, disposables, photoMaterial, loadTexture, fit } = bench;
  const data = ASSETS.khach as Cross;
  const [texture, relief] = await Promise.all([loadTexture(data.tex), loadTexture(data.relief)]);
  relief.colorSpace = "";
  const rows = data.parts[0];
  const base = rows[rows.length - 1][0];
  const top = Math.min(...data.outline.map((p) => p[1]));
  const scale = HEIGHT / (base - top);
  const thick = data.thick * scale;
  const toX = (x: number) => (x - data.axis) * scale, toY = (y: number) => (base - y) * scale;
  // Կողը (եզրը)՝ եզրագծից ExtrudeGeometry, հարթ արծաթ (նկարի եզրի պիքսելները կողին շերտեր էին տալիս)։ Հարթ երեսները թաքցված են (ռելիեֆով թիթեղն է ծածկում)։
  const shape = new Shape(data.outline.map(([x, y]) => new Vector2(toX(x), toY(y))));
  for (const hole of data.holes) shape.holes.push(new Shape(hole.map(([x, y]) => new Vector2(toX(x), toY(y)))));
  const edgeGeometry = new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  edgeGeometry.translate(0, 0, -thick / 2);
  disposables.push(edgeGeometry);
  const hidden = new MeshStandardMaterial({ visible: false });
  const edgeMaterial = new MeshStandardMaterial({ color: 0xa9a297, metalness: 0.85, roughness: 0.36, envMapIntensity: 0.8 });
  disposables.push(hidden, edgeMaterial);
  root.add(new Mesh(edgeGeometry, [hidden, edgeMaterial]));
  // Ռելիեֆով երեսներ (առջև և հետև)՝ միայն թիթեղի հատվածը (բռնակից վեր)։
  const v0 = 1 - data.plateBottom / data.h;
  const plateH = data.plateBottom * scale, width = data.w * scale;
  const seg = bench.segs(264);
  const geometry = new PlaneGeometry(width, plateH, seg, Math.round((seg * data.plateBottom) / data.w));
  const puv = geometry.attributes.uv as BufferAttribute;
  for (let i = 0; i < puv.count; i++) puv.setY(i, v0 + puv.getY(i) * (1 - v0));
  disposables.push(geometry);
  const material = new MeshPhysicalMaterial({
    map: texture, alphaTest: 0.5, displacementMap: relief, displacementScale: thick * 0.6, bumpMap: texture, bumpScale: 1.4,
    metalness: 0.5, roughness: 0.38, envMapIntensity: 0.9, side: FrontSide,
  });
  disposables.push(material);
  const cx = toX(data.w / 2), cy = toY(data.plateBottom / 2);
  const front = new Mesh(geometry, material);
  front.position.set(cx, cy, thick / 2 - thick * 0.02);
  // Հետևը՝ նույն երեսը z-ով հայելային (ամեն կետ՝ ճիշտ եզրագծի վրա, ռելիեֆը՝ դեպի հետ)։
  const back = new Mesh(geometry, material);
  back.scale.z = -1;
  back.position.set(cx, cy, -(thick / 2 - thick * 0.02));
  root.add(front, back);
  // Բռնակ՝ պտտման մարմին
  const handle = new Mesh(latheGeometry(rows, data.axis, data.w, data.h, scale, base), photoMaterial(texture, { metalness: 0.5, roughness: 0.4 }));
  disposables.push(handle.geometry);
  root.add(handle);
  const maxR = Math.max(...rows.map((r) => r[1])) * scale;
  root.add(contactShadow(maxR * 2.2));
  bench.target = new Vector3(0, HEIGHT / 2, 0);
  bench.distance = fit(HEIGHT, width);
}

// Ինչ է անում այս ֆայլը. օրհնության խաչը. կանչում է build.ts-ը։
