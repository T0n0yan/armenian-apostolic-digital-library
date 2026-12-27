import { BufferAttribute, BufferGeometry, Vector2, DoubleSide, FrontSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3, type Texture } from "three";
import ASSETS from "../assets.json";
import type { Bench } from "./bench";
import { readGray } from "./pieces";
import { type Bread, HEIGHT } from "./types";

/**
 * Հաղորդության հաց (նշխար). խաչովի առջևը և հետևը (անցքերով)՝ իրական լուսանկարից, Խաչելությամբ առջևը՝ լուսանկարից հանված ռելիեֆով (nshkhar2.py),
 * ռելիեֆը՝ գագաթների տեղաշարժով, եզրը՝ նկարի եզրագծից, թեթև կորությամբ (ինչպես կողքի նկարներում)։
 */
export async function buildBread(bench: Bench, id: "nshkhar" | "nshkhar-khachelutyun") {
  const { controls, root, disposables, loadTexture, fit } = bench;
  const data = ASSETS[id] as Bread;
  const [front, back, rf, rb] = await Promise.all([loadTexture(data.tex), loadTexture(data.back), readGray(data.relief), readGray(data.backRelief)]);
  const scale = 1.8 / data.w;
  const width = data.w * scale, height = data.h * scale;
  // Խաչելությամբ նշխարը բարակ է (տիրոջ դիտողություն, 2026-12-23)
  const thin = Boolean(data.lift);
  const thick = width * (thin ? 0.03 : 0.06), relief = width * (data.lift ?? 0.03), holes = width * 0.012;
  const sample = (img: { data: Uint8ClampedArray; w: number; h: number }, u: number, v: number) => {
    const x = Math.min(img.w - 1, Math.max(0, Math.round(u * (img.w - 1))));
    const y = Math.min(img.h - 1, Math.max(0, Math.round((1 - v) * (img.h - 1))));
    return img.data[(y * img.w + x) * 4] / 255;
  };
  // Թեթև կորություն (կողքի նկարներում հացը մի քիչ ծռված է) և գմբեթ մեջտեղում։
  const bend = (x: number) => -0.05 * width * (x / (width / 2)) ** 2;
  const dome = (x: number, y: number) => Math.max(0, 1 - (x / (width / 2)) ** 2 - (y / (height / 2)) ** 2) * width * 0.012;
  const pts = data.outline.map(([x, y]) => new Vector2((x - data.w / 2) * scale, (data.h / 2 - y) * scale));
  // Բարձր ռելիեֆը եզրի մոտ իջնում է մինչև եզրի բարձրությունը, որ առջևը, եզրը և հետևը մեկ ամբողջ լինեն, առանց արանքի
  const rim = new Float32Array(720);
  if (thin) for (let i = 0; i < pts.length; i++) for (let k = 0; k <= 12; k++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], x = a.x + ((b.x - a.x) * k) / 12, y = a.y + ((b.y - a.y) * k) / 12;
    const at = Math.floor(((Math.atan2(y, x) / Math.PI + 1) / 2) * 719.99);
    rim[at] = Math.max(rim[at], Math.hypot(x, y));
  }
  for (let i = 0; thin && i < 1440; i++) if (!rim[i % 720]) rim[i % 720] = rim[(i + 719) % 720];
  const inner = (x: number, y: number) => {
    if (!thin) return 1;
    const t = Math.min(1, Math.max(0, (rim[Math.floor(((Math.atan2(y, x) / Math.PI + 1) / 2) * 719.99)] - Math.hypot(x, y)) / (width * 0.085)));
    return t * t * (3 - 2 * t);
  };
  const seg = bench.segs(data.lift ? 360 : 224), segY = Math.round((seg * data.h) / data.w);
  const surface = (side: 1 | -1) => {
    const g = new PlaneGeometry(width, height, seg, segY);
    const p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = uv.getX(i), v = uv.getY(i);
      const z = side === 1
        ? thick / 2 + (dome(x, y) + (sample(rf, u, v) - (thin ? 0.25 : 0.35)) * relief) * inner(x, y)
        : -(thick / 2 + dome(x, y) * 0.6) + Math.max(0, 0.5 - sample(rb, u, v)) * holes * 2 * inner(x, y); // եզրի մոտ՝ առանց փոսի, որ կողքի շերտը միջով չերևա
      p.setZ(i, z + bend(x));
    }
    if (side === -1) { // հետևի մակերեսը նայում է -z
      const idx = g.index!;
      for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); }
    }
    g.computeVertexNormals();
    disposables.push(g);
    return g;
  };
  // Ալյուրի մակերես. նկարի ստվերները (ռելիեֆը) չլվացվեն լույսից՝ գույնը մի քիչ մուգ, նկարը նաև որպես թույլ «ինքնալույս»։
  const flour = (map: Texture) => {
    const m = new MeshStandardMaterial({ map, alphaTest: 0.5, color: 0xb9b1a5, emissive: 0x4c4741, emissiveMap: map, roughness: 1, metalness: 0, envMapIntensity: 0.05, side: FrontSide });
    disposables.push(m);
    return m;
  };
  const bread = new Group();
  bread.add(new Mesh(surface(1), flour(front)), new Mesh(surface(-1), flour(back)));
  // Եզր՝ կլորավուն (կիսաշրջան պրոֆիլ) հացի իրական եզրագծով. գույնը՝ նույն նկարների եզրից (առջևի կեսը՝ առջևից, հետևինը՝ հետևից)։
  const n = pts.length, K = 10;
  const zTop = thick / 2 + (thin ? 0 : relief * 0.3), zBot = -thick / 2, mid = (zTop + zBot) / 2, half = (zTop - zBot) / 2, bulge = thick * 0.38;
  const edgeHalf = (from: number, to: number, map: Texture) => {
    const rows = K + 1, pos = new Float32Array(rows * (n + 1) * 3), uv = new Float32Array(rows * (n + 1) * 2);
    for (let k = 0; k < rows; k++) {
      const ang = from + ((to - from) * k) / K;
      for (let i = 0; i <= n; i++) {
        const P = pts[i % n], A = pts[(i - 1 + n) % n], B = pts[(i + 1) % n];
        let nx = B.y - A.y, ny = -(B.x - A.x);
        const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
        if (nx * P.x + ny * P.y < 0) { nx = -nx; ny = -ny; }
        // ծայրերում (առջև/հետև) եզրը մի քիչ մտնում է մակերեսի տակ, որ արանքի գիծ չերևա
        const tuck = Math.abs(Math.sin(ang)) > 0.99 ? (data.lift ? 0.96 : 0.985) : 1;
        const out = bulge * Math.cos(ang);
        const q = (k * (n + 1) + i) * 3;
        pos[q] = P.x * tuck + nx * out; pos[q + 1] = P.y * tuck + ny * out; pos[q + 2] = mid + half * Math.sin(ang) * (tuck < 1 ? (thin && ang < 0 ? 0.8 : 0.96) : 1) + bend(P.x);
        // գույնը՝ եզրից մի քիչ ներս (որ ֆոնի պիքսել չվերցնի)
        const ix = P.x * 0.955, iy = P.y * 0.955, r = (k * (n + 1) + i) * 2;
        uv[r] = ix / width + 0.5; uv[r + 1] = iy / height + 0.5;
      }
    }
    const index: number[] = [];
    for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) {
      const a0 = k * (n + 1) + i, b0 = a0 + 1, c0 = a0 + n + 1, d0 = c0 + 1;
      index.push(a0, b0, c0, b0, d0, c0);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("uv", new BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    disposables.push(g);
    const m = new MeshStandardMaterial({ map, color: 0xb9b1a5, emissive: 0x4c4741, emissiveMap: map, roughness: 1, metalness: 0, envMapIntensity: 0.05, side: DoubleSide });
    disposables.push(m);
    return new Mesh(g, m);
  };
  bread.add(edgeHalf(Math.PI / 2, 0, front), edgeHalf(0, -Math.PI / 2, back));
  bread.position.y = HEIGHT / 2;
  bread.rotation.x = -0.12;
  root.add(bread);
  // Ամբողջ պտույտ՝ որ հետևի անցքերը երևան։
  controls.minPolarAngle = 0.4;
  controls.maxPolarAngle = Math.PI - 0.4;
  bench.target = new Vector3(0, HEIGHT / 2, 0);
  bench.distance = fit(height * 1.3, width * 1.15);
}

// Ինչ է անում այս ֆայլը. նշխարը (խաչով և Խաչելությամբ). կանչում է build.ts-ը։
