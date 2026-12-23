import { BufferAttribute, BufferGeometry, Vector3, CatmullRomCurve3 } from "three";
import type { Rows, JugLip } from "./types";

/** Հարթ կտրվածք նկարից (օր.՝ բուրվառի գագաթի խաչը)։ */
// Կլոր խողովակ (փարչի բռնակ). [x, y, r] կետերը նկարից են, խողովակը՝ նկարի հարթությունում (z = 0)։
// Մակերեսը՝ նույն լուսանկարը, առջևից ուղիղ նախագծված (բռնակի լույսն ու ստվերը նկարից են)։
// uvAt՝ [x, y]. կարճ միացումների մակերեսը վերցնել բռնակի այդ կետից (նրանց տեղում նկարում ֆոն է, բաց ու տափակ էր երևում)։
export function tubeGeometry(points: number[][], axis: number, w: number, h: number, scale: number, base: number, radial = 28, skin?: number[][]) {
  const curve = new CatmullRomCurve3(points.map(([x, y]) => new Vector3((x - axis) * scale, (base - y) * scale, 0)));
  // skin՝ նկարի որ տեղից վերցնել մակերեսը (երբ բռնակը նկարի իր տեղից շարժված է). եզրերից մի քիչ ներս, որ եզրագիծը չերևա
  const from = skin && new CatmullRomCurve3(skin.map(([x, y]) => new Vector3(x, y, 0)));
  const n = Math.max(24, points.length * 6), ring = radial + 1;
  const pos = new Float32Array((n + 1) * ring * 3), uv = new Float32Array((n + 1) * ring * 2), index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPoint(t), tan = curve.getTangent(t), at = from?.getPoint(t);
    // շառավիղը՝ հարևան կետերի միջև գծային
    const f = t * (points.length - 1), k = Math.min(points.length - 2, Math.floor(f));
    const r = (points[k][2] + (points[k + 1][2] - points[k][2]) * (f - k)) * scale;
    const nx = -tan.y, ny = tan.x;
    for (let j = 0; j < ring; j++) {
      const a = (j / radial) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const x = p.x + nx * r * c, y = p.y + ny * r * c, z = r * s, q = (i * ring + j) * 3, u = (i * ring + j) * 2;
      pos[q] = x; pos[q + 1] = y; pos[q + 2] = z;
      if (at) { const e = (r / scale) * 0.74 * c; uv[u] = (at.x + nx * e) / w; uv[u + 1] = 1 - (at.y - ny * e) / h; }
      else { uv[u] = (x / scale + axis) / w; uv[u + 1] = 1 - (base - y / scale) / h; }
      if (i < n && j < radial) { const a0 = i * ring + j, b = a0 + ring; index.push(a0, a0 + 1, b, b, a0 + 1, b + 1); }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// Փարչի բերանը. պտտման մարմնի հարթ կտրված վերևը դառնում է «թամբաձև» եզր (բռնակի և ծորակի կողմերում բարձր,
// կողքերում ցածր), ծորակը՝ նեղ, դուրս ձգված, մակերեսը՝ նկարի մաքուր պարանոցից (ոչ թե եզրի գծերից)։
// Վերադարձնում է վերևի օղակի կետերը (գլորված եզրի համար)։
export function shapeJugLip(geometry: BufferGeometry, lip: JugLip, rows: Rows, axis: number, w: number, h: number, scale: number, base: number, segments: number) {
  const p = geometry.attributes.position as BufferAttribute, uv = geometry.attributes.uv as BufferAttribute;
  const ring = segments + 1, span = lip.neck - lip.top;
  const [side, back, front] = lip.rim;
  const rimY = (s: number) => side - (side - back) * Math.pow(Math.max(0, -s), 1.4) - (side - front) * Math.pow(Math.max(0, s), 1.4);
  const rlAt = (y: number) => { let best = rows[0]; for (const r of rows) if (Math.abs(r[0] - y) < Math.abs(best[0] - y)) best = r; return best[1]; };
  const rim: Vector3[] = [];
  for (let i = 0; i < p.count; i++) {
    const y = (1 - uv.getY(i)) * h;
    if (y >= lip.neck) continue;
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), sn = Math.sin(a), cs = Math.cos(a);
    const k = Math.min(1, (lip.neck - y) / span);
    const r = rlAt(y) + lip.spout * Math.pow(k, 1.6) * Math.pow(Math.max(0, sn), 6);
    const yNew = lip.neck - k * (lip.neck - rimY(sn));
    p.setXYZ(i, r * sn * scale, (base - yNew) * scale, r * cs * scale);
    // մակերես՝ պարանոցի մաքուր հատվածից, լայնությունը՝ պարանոցի սահմաններում
    const yTex = lip.neck - k * (lip.neck - lip.plain);
    uv.setXY(i, (axis + lip.neckR * 0.94 * sn) / w, 1 - yTex / h);
    if (y < lip.top + 1 && rim.length < segments) rim.push(new Vector3(r * sn * scale, (base - yNew) * scale, r * cs * scale));
  }
  p.needsUpdate = true; uv.needsUpdate = true;
  geometry.computeVertexNormals();
  // կարի նորմալները (առաջին և վերջին սյունը նույն տեղում են)՝ միջինացված, որ գիծ չերևա
  const n = geometry.attributes.normal as BufferAttribute, rowsN = p.count / ring;
  for (let i = 0; i < rowsN; i++) {
    const a = i * ring, b = a + segments;
    const v = new Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return rim;
}

// Գլորված եզր. փակ խողովակ վերևի օղակի երկայնքով (մի քիչ դուրս և ցած)։
export function rimBead(rim: Vector3[], radius: number, axis: number, w: number, h: number, plainY: number, radial = 16) {
  const n = rim.length, ring = radial + 1;
  const pos = new Float32Array((n + 1) * ring * 3), uv = new Float32Array((n + 1) * ring * 2), index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const c = rim[i % n], out = new Vector3(c.x, 0, c.z).normalize();
    for (let j = 0; j < ring; j++) {
      const a = (j / radial) * Math.PI * 2, q = (i * ring + j) * 3, u = (i * ring + j) * 2;
      pos[q] = c.x + out.x * radius * (0.55 + Math.cos(a)); pos[q + 1] = c.y + radius * (Math.sin(a) - 0.35); pos[q + 2] = c.z + out.z * radius * (0.55 + Math.cos(a));
      uv[u] = (axis + 40 * Math.cos(a)) / w; uv[u + 1] = 1 - plainY / h;
      if (i < n && j < radial) { const a0 = i * ring + j, b = a0 + ring; index.push(a0, b, a0 + 1, a0 + 1, b, b + 1); }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// Ինչ է անում այս ֆայլը. փարչի բռնակը, բերանն ու եզրը. կանչում է lathe.ts-ը։
