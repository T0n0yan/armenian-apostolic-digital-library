// Եկեղեցական սպասքի 3D դիտիչ։ Մոդելները կառուցվում են իրական լուսանկարից.
// կլոր իրերը՝ պտտման մարմին (պրոֆիլը՝ նկարի եզրագծից, մակերեսը՝ հենց լուսանկարը),
// քշոցը՝ ռելիեֆով սկավառակ (խորության քարտեզից), խաչվառները՝ ծածանվող կտոր։
import {
  ACESFilmicToneMapping, AmbientLight, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Clock, Color, CylinderGeometry,
  ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, PointLight, RepeatWrapping, ShaderMaterial, Shape, Vector2, NormalBlending, DynamicDrawUsage,
  DirectionalLight, DoubleSide, FrontSide, Group, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, SphereGeometry, SRGBColorSpace, TextureLoader,
  TorusGeometry, Vector3, CatmullRomCurve3, TubeGeometry, AdditiveBlending, MeshBasicMaterial, Sprite, SpriteMaterial, WebGLRenderer, type Material, type Texture,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import ASSETS from "./assets.json";
import { createFluidSmoke, fluidSupported, type SmokeSource } from "./smoke-fluid";
import type { VesselId } from "./items"; import { silverize } from "./silver";
import { buildChrismDove } from "./aghavni";
import { buildReliquary2 } from "./masnatup2";

type Rows = number[][];
// Փարչի բերան (y-երը՝ նկարի պիքսելներով). top..neck՝ շուրթի գոտի, rim՝ եզրի բարձրությունը [կողքերում, բռնակի կողմում, ծորակում],
// spout՝ ծորակի դուրս գալը եզրին, plain՝ նկարի մաքուր (առանց գծերի) հատվածի վերևը, bead՝ գլորված եզրի շառավիղը։
type JugLip = { top: number; neck: number; neckR: number; rim: number[]; spout: number; plain: number; bead: number };
type Lathe = { tile?: string; tex: string; w: number; h: number; axis: number; parts: Rows[]; flats: number[][]; handle?: number[][]; handleThick?: number; handleTubes?: number[][][]; handleSkin?: number[][]; handleBalls?: number[][]; lip?: JugLip; wrap?: Wrap; open?: boolean; openParts?: number[]; hollowParts?: number[]; cutout?: boolean; mirror?: number[][]; bell?: number[]; inside?: "gold"; bottom?: string; facets?: number[]; candle?: Rows; flame?: number[]; wick?: number[]; socket?: number[]; dish?: Rows };
type Disk = { tex: string; relief: string; standTex?: string; bellTex?: string; bells?: number[][]; w: number; h: number; axis: number; diskBottom: number; parts: Rows[] };
// Խաչվառ (տես buildBanner). box՝ կտորի կտրվածքը նկարում, pole՝ [x, r, վերև], rod՝ [y, r, ծայր0, ծայր1], cap՝ [[y, r]], rope՝ [[գլխիկ], [ձող]]։
type Banner = { tex: string; back: string; box: number[]; pole: number[]; cap: number[][]; rope: number[][]; rod: number[]; knob: "ball" | "cap"; ball: number;
  sleeve: number[]; wood?: boolean; cross?: number[][]; crossTex?: string; crossBox?: number[]; ballTop?: number[]; tassels?: number[][] };
/** Մաղզմա. պրոֆիլը՝ [r, y] (r-ը և y-ը՝ շառավղի մասերով), վերևը՝ կենտրոնից դուրս, տակը՝ եզրից կենտրոն։ */
type Paten = { tex: string; bottom: string; top: number[][]; under: number[][] };
/** Օրհնության խաչ. թիթեղի եզրագիծը (պիքսելներով), բռնակը՝ պտտման մարմին, thick՝ թիթեղի հաստությունը։ */
type Cross = { tex: string; relief: string; w: number; h: number; axis: number; plateBottom: number; outline: number[][]; holes: number[][][]; parts: Rows[]; thick: number };
type Bread = { tex: string; back: string; relief: string; backRelief: string; w: number; h: number; outline: number[][] };

export type VesselViewer = { dispose: () => void; setAutoRotate: (on: boolean) => void; reset: () => void; toggleLid?: () => boolean };

/** Առջևի այն անկյունը, որտեղ նկարը ճշգրիտ է (ռադիան)։ */
const FRONT = (68 * Math.PI) / 180;

/** Խաչվառի փայտը կտորից այսքան ետ է։ */
const POLE_Z = 0.11;

/** Ամբողջ իրի բարձրությունը 3D-ում (միավոր)։ */
const HEIGHT = 2;
/** Փորձարկման համար (դանդաղ բրաուզեր). իրական կայքում՝ 1։ */
const DT_SCALE = (globalThis as { __dtScale?: number }).__dtScale ?? 1;

export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Պտտման մարմին նկարի պրոֆիլից։ Ամեն կետի գույնը վերցվում է լուսանկարի համապատասխան տեղից, հետևը՝ առջևի հայելին։ */
type Wrap = { mirror?: number[][]; front?: [number, number]; strip?: number; reps?: number; period?: number; center?: number; tile?: boolean };
const tri = (x: number) => 1 - Math.abs(1 - 2 * (x - Math.floor(x)));

function latheGeometry(rows: Rows, axis: number, w: number, h: number, scale: number, base: number, segments = 120, wrap?: Wrap, openTop = false, openBottom = false, facets?: number[]) {
  // facets [y0, n]՝ y0-ից ներքև կտրվածքը n-անկյուն է (աշտանակի հիմքը). շառավիղը՝ կողի հեռավորությունը (apothem), առջևում՝ կողը։
  const facet = (y: number, ang: number) => {
    if (!facets || y < facets[0]) return 1;
    const k = (Math.PI * 2) / facets[1];
    const d = ((((ang + k / 2) % k) + k) % k) - k / 2;
    return 1 / Math.cos(d);
  };
  // Կափարիչներ՝ վերևում և ներքևում (շառավիղ 0)։
  // Բաց անոթի վերևի տողերը նկարի բերանի էլիպսից են (փակում են բերանը որպես հարթ տանիք). կտրել։
  if (openTop) { let k = 0; while (k < rows.length - 4 && rows[k][1] < rows[k + 3][1] * 0.95) k++; rows = rows.slice(k); }
  const first = rows[0], last = rows[rows.length - 1];
  // openTop՝ բաց անոթ (խնկաման). վերևի «կափարիչ» չկա, որ ներսը երևա։
  // openBottom՝ դատարկ կափարիչ (ներքևից բաց)։
  const pts = [...(openTop ? [] : [[first[0], 0, first[2], 0]]), ...rows, ...(openBottom ? [] : [[last[0], 0, last[2], 0]])];
  const ring = segments + 1;
  const pos = new Float32Array(pts.length * ring * 3);
  const uv = new Float32Array(pts.length * ring * 2);
  // [y, r, cx] կամ [y, rձախ, cx, rաջ]՝ ասիմետրիկ (սափորի ծորակ)։
  pts.forEach(([y, rl, cx = axis, rr = rl], i) => {
    for (let j = 0; j < ring; j++) {
      // Կարը (seam)՝ հետևում, որ առջևում նորմալները հարթ լինեն։
      const t = Math.PI + (j / segments) * Math.PI * 2;
      const s = Math.sin(t);
      // Նկարի կողքերը (եզրի մոտ) ուժեղ ձգվում են. առջևի ±FRONT°-ը՝ ճշգրիտ, մնացածը՝ նույն հատվածի հայելին։
      let a = Math.atan2(s, Math.cos(t));
      const sign = Math.sign(a) || 1; a = Math.abs(a);
      let phi = a <= FRONT ? a : FRONT * (Math.PI - a) / (Math.PI - FRONT);
      let sgn = sign;
      // Հայելային գոտիներ [y0, y1, P°, cx, kձախ, kաջ]. ամեն գոտում նկարի առջևի [-P/2, P/2]-ը հերթով ուղիղ և հայելային,
      // հայելու գծերը՝ նախշի սիմետրիայի առանցքներում (չափված նկարում), ուստի նախշը շուրջբոլորը առանց կարի է կպնում։
      const band = wrap?.mirror?.find((b) => y >= b[0] && y < b[1]) ?? (wrap?.mirror && (y < wrap.mirror[0][0] ? wrap.mirror[0] : wrap.mirror[wrap.mirror.length - 1]));
      if (band && band.length > 6) {
        // Ուղիղ կրկնություն [start, start+P] պատուհանով (ասիմետրիկ նախշ՝ կողքից նկարված հրեշտակ). նկարի x-ը՝
        // հանգույցներից [անկյուն, մաս·r] (sin-ով միջարկում), կարերը՝ հարթ կողերի վրա։
        const P = band[2], start = band[6], x = (a * sign * 180) / Math.PI;
        const dd = start + ((((x - start) % P) + P) % P);
        const kn = band.slice(7);
        let n = 0;
        while (n < kn.length - 4 && dd > kn[n + 2]) n += 2;
        const s0 = Math.sin((kn[n] * Math.PI) / 180), s1 = Math.sin((kn[n + 2] * Math.PI) / 180);
        const f = (Math.sin((dd * Math.PI) / 180) - s0) / (s1 - s0);
        const ratio = kn[n + 1] + f * (kn[n + 3] - kn[n + 1]);
        const rm = (rl + rr) / 2 + ((rr - rl) / 2) * s;
        const q = (i * ring + j) * 2, k = (i * ring + j) * 3;
        pos[k] = rm * s * scale;
        pos[k + 1] = (base - y) * scale;
        pos[k + 2] = rm * Math.cos(t) * scale;
        uv[q] = (band[3] + ratio * (rl + rr) / 2) / w;
        uv[q + 1] = 1 - y / h;
        continue;
      }
      if (band) {
        const P = band[2], x = (a * sign * 180) / Math.PI;
        const m = (((x + P / 2) % (2 * P)) + 2 * P) % (2 * P);
        const d = P / 2 - Math.abs(m - P);
        const rr0 = (rl + rr) / 2 * (d < 0 ? band[4] : band[5]);
        const q = (i * ring + j) * 2, k = (i * ring + j) * 3;
        pos[k] = ((rl + rr) / 2 + ((rr - rl) / 2) * s) * s * scale;
        pos[k + 1] = (base - y) * scale;
        pos[k + 2] = ((rl + rr) / 2 + ((rr - rl) / 2) * s) * Math.cos(t) * scale;
        uv[q] = (band[3] + rr0 * Math.sin((Math.abs(d) * Math.PI) / 180) * Math.sign(d)) / w;
        uv[q + 1] = 1 - y / h;
        continue;
      }
      if (wrap?.period) {
        // Կրկնվող նախշ (խնկամանի անցքեր). նկարի առջևի մեկ պարբերությունը հավասարաչափ կրկնվում է ամբողջ շրջանով։
        const deg = (a * sign * 180) / Math.PI, P = wrap.period;
        const c0 = wrap.center ?? 0, d = c0 + ((((deg - c0 + P / 2) % P) + P) % P) - P / 2;
        phi = Math.abs((d * Math.PI) / 180); sgn = Math.sign(d) || 1;
      } else if (wrap?.front) {
        // Առջևը՝ [front0, front1] իրական, հետևը՝ մաքուր զարդանախշի շերտ (առանց մեդալիոնի կրկնության)։
        const deg = (a * sign * 180) / Math.PI, [f0, f1] = wrap.front, strip = wrap.strip ?? 12, reps = wrap.reps ?? 3;
        // Կարը (երկու շերտերի հանդիպումը)՝ -90°-ում, բռնակի կողմում, որտեղ քիչ է երևում։
        let d = deg;
        if (deg > f1 || deg < -90) {
          const ang = deg > f1 ? deg - f1 : deg + 360 - f1;
          d = f1 - strip * tri((ang / (270 - f1)) * reps);
        } else if (deg < f0) d = f0 + strip * tri(((f0 - deg) / (f0 + 90)) * 0.5);
        phi = Math.abs((d * Math.PI) / 180); sgn = Math.sign(d) || 1;
      }
      if (facets && y >= facets[0]) {
        // Ութանկյուն հիմք. ամեն կող՝ սիմետրիկ (նկարի առջևի կողի աջ կեսը և նրա հայելին), ուստի նախշը կենտրոնում է,
        // իսկ անկյուններում երկու հարևան կողերը նույն սյունակն են վերցնում՝ առանց կարի։
        const P = 360 / facets[1], deg = (a * sign * 180) / Math.PI, d = ((((deg + P / 2) % P) + P) % P) - P / 2;
        phi = Math.abs((d * Math.PI) / 180); sgn = 1;
      }
      const r = ((rl + rr) / 2 + ((rr - rl) / 2) * s) * facet(y, a * sign);
      const ruv = ((rl + rr) / 2 + ((rr - rl) / 2) * Math.sin(phi) * sgn) * facet(y, phi * sgn);
      const k = (i * ring + j) * 3;
      pos[k] = r * s * scale;
      pos[k + 1] = (base - y) * scale;
      pos[k + 2] = r * Math.cos(t) * scale;
      const q = (i * ring + j) * 2;
      // 0.94՝ եզրի մոտ ֆոնի պիքսելներ չվերցնելու համար։
      // tile՝ «փաթաթված» շերտ (նախշի մեկ պարբերություն, լույսը հավասարեցված). u-ն անընդհատ է, RepeatWrapping։
      uv[q] = wrap?.tile && wrap.period ? ((t * 180) / Math.PI - (wrap.center ?? 0) + wrap.period / 2) / wrap.period : (cx + ruv * 0.96 * Math.sin(phi) * sgn) / w;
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
// Կլոր խողովակ (փարչի բռնակ). [x, y, r] կետերը նկարից են, խողովակը՝ նկարի հարթությունում (z = 0)։
// Մակերեսը՝ նույն լուսանկարը, առջևից ուղիղ նախագծված (բռնակի լույսն ու ստվերը նկարից են)։
// uvAt՝ [x, y]. կարճ միացումների մակերեսը վերցնել բռնակի այդ կետից (նրանց տեղում նկարում ֆոն է, բաց ու տափակ էր երևում)։
function tubeGeometry(points: number[][], axis: number, w: number, h: number, scale: number, base: number, radial = 28, skin?: number[][]) {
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
function shapeJugLip(geometry: BufferGeometry, lip: JugLip, rows: Rows, axis: number, w: number, h: number, scale: number, base: number, segments: number) {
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
function rimBead(rim: Vector3[], radius: number, axis: number, w: number, h: number, plainY: number, radial = 16) {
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
  controls.rotateSpeed = 0.7; renderer.domElement.style.touchAction = ""; // OrbitControls-ի «none»-ը հանում ենք. էջում ուղղահայաց սահեցնելը ոլորում է էջը (CSS pan-y), լիէկրանում՝ none

  const root = new Group(); root.visible = false; // թաքցված, մինչև մոդելը ամբողջովին կառուցվի ու տեսախցիկը տեղում լինի
  scene.add(root);
  const loader = new TextureLoader();
  const disposables: { dispose: () => void }[] = [pmrem, envTexture];
  const tick: ((t: number, dt: number) => void)[] = [];
  let lidToggle: (() => boolean) | undefined;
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
    const texture = await loadTexture(data.tile ?? data.tex);
    if (data.tile) texture.wrapS = RepeatWrapping;
    const allRows = data.parts.flat();
    const bottom = Math.max(...allRows.map((row) => row[0]));
    const top = Math.min(...allRows.map((row) => row[0]), ...data.flats.map((f) => f[1]));
    const scale = HEIGHT / (bottom - top);
    // Սափորը շատ փայլուն էր (սպիտակ). ավելի զուսպ արտացոլում։
    // cutout՝ ծակոտկեն պատեր (նկարի alpha-ի անցքերը իսկապես բաց են)։
    const cut = data.cutout ? { alphaTest: 0.5 } : {};
    const material = photoMaterial(texture, data.handle || data.handleTubes ? { side: FrontSide, envMapIntensity: 0.45, metalness: 0.3, roughness: 0.5, bumpScale: 2 } : { side: FrontSide, ...cut });
    // Ներսը (բաց ամանի, խնկամանի ներսը)՝ մաքուր մուգ մետաղ, ոչ թե լուսանկարի ձգված հայելին։
    // Սկիհի ներսը ոսկեզօծ է (ինչպես վերևի տեսքի լուսանկարում)։
    const inner = data.inside === "gold"
      ? new MeshStandardMaterial({ color: 0xd9b45c, metalness: 1, roughness: 0.3, envMapIntensity: 1.15, side: BackSide })
      : new MeshStandardMaterial({ color: tone === "gold" ? 0x6e5a36 : 0x77736d, metalness: 0.85, roughness: 0.5, envMapIntensity: 0.6, side: BackSide, ...(data.cutout ? { map: texture, ...cut } : {}) });
    disposables.push(inner);
    // openParts՝ միայն այդ մասերի վերևն է բաց (բուրվառի ամանը, որ կափարիչը բացելիս ածուխը երևա)։
    const meshes = data.parts.map((rows, i) => {
      const wrap = data.tile ? { ...data.wrap, tile: true } : data.mirror ? { ...data.wrap, mirror: data.mirror } : data.wrap;
      const geometry = latheGeometry(rows, data.axis, data.w, data.h, scale, bottom, 160, wrap, data.open || data.openParts?.includes(i), data.hollowParts?.includes(i), data.facets);
      if (data.lip && i === 0) {
        const rim = shapeJugLip(geometry, data.lip, rows, data.axis, data.w, data.h, scale, bottom, 160);
        const bead = rimBead(rim, data.lip.bead * scale, data.axis, data.w, data.h, data.lip.plain + 20);
        disposables.push(bead);
        root.add(new Mesh(bead, material));
      }
      const mesh = new Mesh(geometry, material);
      mesh.add(new Mesh(geometry, inner));
      disposables.push(geometry);
      root.add(mesh);
      return mesh;
    });
    // Սափորի բռնակը՝ նկարի եզրագծից ծավալային (extrude) կտոր, մակերեսը՝ նույն լուսանկարը։
    if (data.handle?.length) {
      const shape = new Shape(data.handle.map(([x, y]) => new Vector2((x - data.axis) * scale, (bottom - y) * scale)));
      const depth = (data.handleThick ?? 40) * scale * 0.55;
      const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: depth * 0.2, bevelSegments: 4, curveSegments: 1 });
      geometry.translate(0, 0, -depth / 2);
      const p = geometry.attributes.position as BufferAttribute, uv = geometry.attributes.uv as BufferAttribute;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / scale + data.axis) / data.w, 1 - (bottom - p.getY(i) / scale) / data.h);
      geometry.computeVertexNormals();
      disposables.push(geometry);
      root.add(new Mesh(geometry, photoMaterial(texture, { bumpScale: 0.8, envMapIntensity: 0.5 })));
    }
    if (data.handleTubes?.length) {
      const handleMaterial = photoMaterial(texture, { bumpScale: 0.6, envMapIntensity: 0.55 });
      const pieces = [
        ...data.handleTubes.map((points) => tubeGeometry(points, data.axis, data.w, data.h, scale, bottom, 28, data.handleSkin)),
        ...(data.handleBalls ?? []).map(([x, y, r, from = x]) => {
          const ball = new SphereGeometry(r * scale, 32, 20);
          ball.translate((x - data.axis) * scale, (bottom - y) * scale, 0);
          const p = ball.attributes.position as BufferAttribute, uv = ball.attributes.uv as BufferAttribute;
          for (let i = 0; i < p.count; i++) uv.setXY(i, (from + (p.getX(i) / scale + data.axis - x) * 0.78) / data.w, 1 - (y + (bottom - p.getY(i) / scale - y) * 0.78) / data.h);
          return ball;
        }),
      ];
      for (const geometry of pieces) { disposables.push(geometry); root.add(new Mesh(geometry, handleMaterial)); }
    }
    const flatMaterial = photoMaterial(texture, { side: DoubleSide, alphaTest: 0.5, bumpScale: 0.6 });
    const flats = data.flats.map((rect) => {
      const mesh = flatPiece(texture, rect, data.w, data.h, scale, bottom, data.axis, flatMaterial);
      disposables.push(mesh.geometry);
      root.add(mesh);
      return mesh;
    });
    // Տակը՝ ներքևի տեսքի լուսանկարից (երևում է, երբ իրը շրջում են)։
    if (data.bottom) {
      const last = data.parts[data.parts.length - 1].at(-1)!;
      const under = new Mesh(new CircleGeometry(last[1] * scale * 1.01, 96), photoMaterial(await loadTexture(data.bottom), { bumpScale: 0.6, side: FrontSide }));
      under.rotation.x = Math.PI / 2;
      under.position.y = (bottom - last[0]) * scale - 0.002;
      disposables.push(under.geometry);
      root.add(under);
    }
    const maxR = Math.max(...allRows.map((row) => row[1])) * scale;
    root.add(contactShadow(maxR * 1.5));
    void tone;
    return { scale, bottom, top, meshes, flats, maxR, inner, texture };
  }

  /**
   * Աշտանակի մոմը (նույն լուսանկարից, պտտման մարմին) և վառվող բոցը. բոցը՝ նկարված տեքստուրա (միշտ դեմքով դեպի տեսախցիկ,
   * միայն ուղղահայաց առանցքով), թրթռում է, շուրջը՝ փափուկ լուսապսակ, տաք լույսը (PointLight) արտացոլվում է արույրի վրա։
   */
  function addCandle(data: Lathe, texture: Texture, scale: number, bottom: number, maxR: number) {
    if (!data.candle || !data.flame || !data.wick) return;
    const waxMaterial = photoMaterial(texture, { metalness: 0, roughness: 0.55, envMapIntensity: 0.35, bumpScale: 0.6, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.05, color: 0xe8d2a8 });
    const wax = new Mesh(latheGeometry(data.candle, data.axis, data.w, data.h, scale, bottom, 96, undefined, false, true), waxMaterial);
    disposables.push(wax.geometry);
    root.add(wax);
    const yOf = (y: number) => (bottom - y) * scale;
    const waxTop = yOf(data.candle[0][0]);
    const brass = (extra: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) => {
      const m = new MeshStandardMaterial({ color: 0xc8c5be, metalness: 1, roughness: 0.38, envMapIntensity: 0.8, ...extra });
      disposables.push(m);
      return m;
    };
    // Բնի հատակը (բաժակի ներսում)՝ մոմը նստում է դրա վրա, ներսը դատարկ չի երևում
    if (data.socket) {
      const floor = new Mesh(new CircleGeometry(data.socket[1] * scale, 64), brass({ color: 0x6c6963, roughness: 0.55, envMapIntensity: 0.5 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = yOf(data.socket[0]);
      disposables.push(floor.geometry);
      root.add(floor);
      // Մոմի ներքևի մասը՝ եզրից մինչև հատակ (նույն մոմի գույնը, առանց բաժակի ուլունքների)
      const last = data.candle[data.candle.length - 1];
      const lower = latheGeometry([[last[0] - 2, last[1]], [last[0] - 1.9, last[1]], [data.socket[0] - 0.1, last[1]], [data.socket[0], last[1]]], data.axis, data.w, data.h, scale, bottom, 96);
      const luv = lower.attributes.uv as BufferAttribute;
      const vRow = last[0] - 4; // մոմի ամենաներքևի (ուլունքներից վեր) տողի գույնը
      for (let i = 0; i < luv.count; i++) luv.setY(i, 1 - vRow / data.h);
      const stub = new Mesh(lower, waxMaterial);
      disposables.push(lower);
      root.add(stub);
    }
    // Ափսեի ներսը՝ գոգավոր, հարթ արույր՝ շրջանաձև «խոզանակված» նախշով (լուսանկարի ձգված էլիպսի փոխարեն)
    if (data.dish) {
      const lift = 2.5; // մի քիչ վեր/ներս, որ լուսանկարի մակերեսի հետ չխառնվի
      const pts = data.dish.map(([y, r]) => new Vector2(Math.max(0.0001, (r - lift)) * scale, yOf(y - lift)));
      const geometry = new LatheGeometry(pts, 160);
      // վերևից հարթ uv (շրջանաձև նախշը՝ կենտրոնի շուրջ)
      const p = geometry.attributes.position as BufferAttribute, uv = geometry.attributes.uv as BufferAttribute;
      const R = Math.max(...data.dish.map((d) => d[1])) * scale;
      for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * R), 0.5 + p.getZ(i) / (2 * R));
      geometry.computeVertexNormals();
      const brush = brushedTexture();
      const dish = new Mesh(geometry, brass({ roughnessMap: brush, bumpMap: brush, bumpScale: 0.35, side: DoubleSide }));
      disposables.push(geometry, brush);
      root.add(dish);
    }
    // Պատրույգ՝ բարակ, մուգ, ծայրը՝ շիկացած
    const wickLen = (data.wick[1] - data.wick[0]) * scale * 1.6;
    const wickGeometry = new CylinderGeometry(wickLen * 0.09, wickLen * 0.12, wickLen, 8);
    const wickMaterial = new MeshStandardMaterial({ color: 0x1b130d, roughness: 0.9, emissive: 0xff5a14, emissiveIntensity: 0.0 });
    const wick = new Mesh(wickGeometry, wickMaterial);
    wick.position.y = waxTop + wickLen / 2 - wickLen * 0.15;
    wick.rotation.z = 0.08;
    const ember = new Mesh(new SphereGeometry(wickLen * 0.13, 10, 8), new MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false }));
    ember.position.y = waxTop + wickLen * 0.82;
    ember.position.x = -wickLen * 0.05;
    disposables.push(wickGeometry, wickMaterial, ember.geometry, ember.material as Material);
    root.add(wick, ember);
    // Բոց՝ ձևը նկարում (կաթիլ. լայն, կլոր հիմք, սուր ծայր), միջուկը՝ գրեթե սպիտակ, եզրը՝ նարնջագույն, հիմքում՝ թույլ կապույտ
    const fh = (data.flame[1] - data.flame[0]) * scale * 1.4, fw = fh * 0.42;
    const flameTexture = flameCanvas();
    const flameMaterial = new MeshBasicMaterial({ map: flameTexture, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide });
    const flameGeometry = new PlaneGeometry(fw, fh);
    flameGeometry.translate(0, fh / 2, 0); // պտույտը և ձգումը՝ հիմքից
    const flame = new Mesh(flameGeometry, flameMaterial);
    const flameBase = waxTop + wickLen * 0.25;
    flame.position.y = flameBase;
    flame.renderOrder = 2;
    // Լուսապսակ
    const halo = new Sprite(new SpriteMaterial({ map: haloCanvas(), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, toneMapped: false }));
    halo.scale.setScalar(fh * 3.2);
    halo.position.y = flameBase + fh * 0.42;
    halo.renderOrder = 3;
    disposables.push(flameTexture, flameMaterial, flameGeometry, halo.material.map!, halo.material);
    root.add(flame, halo);
    const light = new PointLight(0xffa04a, 0.9, 0, 2);
    light.position.set(0, flameBase + fh * 0.4, 0);
    root.add(light);
    // Թրթռոց՝ մի քանի անկանոն սինուսների գումար (կրկնվող ռիթմ չի զգացվում)
    const noise = (t: number, k: number) => Math.sin(t * 7.3 + k) * 0.5 + Math.sin(t * 13.1 + k * 2.1) * 0.3 + Math.sin(t * 23.7 + k * 0.7) * 0.2;
    const world = new Vector3();
    tick.push((t) => {
      const n1 = noise(t, 0), n2 = noise(t * 0.8, 3), gust = Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 2.3 + 1)) ** 3;
      flame.scale.set(1 - 0.05 * n1, 1 + 0.08 * n1 + 0.1 * gust, 1);
      flame.rotation.z = 0.05 * n2 + 0.08 * gust * Math.sin(t * 17);
      // միայն ուղղահայաց առանցքով դեպի տեսախցիկ
      flame.getWorldPosition(world);
      flame.rotation.y = Math.atan2(camera.position.x - world.x, camera.position.z - world.z);
      halo.material.opacity = 0.5 + 0.08 * n1;
      light.intensity = 0.9 * (1 + 0.12 * n1 + 0.08 * n2);
    });
    // Կադր՝ ամբողջը, բոցի ծայրը նույնպես
    const topY = flameBase + fh;
    target = new Vector3(0, topY / 2, 0);
    distance = fit(topY, maxR * 2);
  }

  /** Բոցի նկարը (կաթիլաձև). ալֆան և գույնը՝ ամեն պիքսելի համար։ */
  function flameCanvas() {
    const W = 64, H = 160;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(W, H);
    for (let py = 0; py < H; py++) {
      const v = 1 - py / (H - 1); // 0՝ հիմք, 1՝ ծայր
      // կես լայնքը. կլոր հիմք, ամենալայնը ~25%-ում, սուր ծայր
      const hw = 0.92 * Math.sqrt(Math.max(0, Math.min(1, v / 0.25))) * Math.pow(Math.max(0, 1 - v), 1.15) / Math.pow(0.75, 1.15) * 0.62;
      for (let px = 0; px < W; px++) {
        const u = (px / (W - 1)) * 2 - 1;
        const d = hw > 0 ? Math.abs(u) / hw : 2;
        const edge = Math.max(0, Math.min(1, (1.08 - d) / 0.35));
        const core = Math.max(0, 1 - d * 1.3) * Math.max(0, 1 - Math.abs(v - 0.3) / 0.45);
        const blue = Math.max(0, 1 - v / 0.14) * edge * 0.55;
        const k = (py * W + px) * 4;
        img.data[k] = Math.min(255, 255 * (0.95 * edge + 0.05) - blue * 120);
        img.data[k + 1] = Math.min(255, 255 * (0.48 * edge + 0.5 * core) - blue * 40);
        img.data[k + 2] = Math.min(255, 255 * (0.12 * edge + 0.75 * core) + blue * 200);
        img.data[k + 3] = Math.min(255, 255 * edge * (0.75 + 0.25 * core) * Math.min(1, (1 - v) * 4));
      }
    }
    ctx.putImageData(img, 0, 0);
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  /** Խոզանակված արույր՝ բարակ համակենտրոն շրջաններ (կոպտությունը և ռելիեֆը)։ */
  function brushedTexture() {
    const N = 512, c = document.createElement("canvas");
    c.width = c.height = N;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(N, N);
    const rings = new Float32Array(N);
    for (let i = 0; i < N; i++) rings[i] = Math.random();
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const r = Math.hypot(x - N / 2, y - N / 2);
        const i0 = Math.min(N - 1, Math.floor(r)), f = r - Math.floor(r);
        const v = 150 + 50 * (rings[i0] * (1 - f) + rings[Math.min(N - 1, i0 + 1)] * f) + (Math.random() - 0.5) * 12;
        const k = (y * N + x) * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return new CanvasTexture(c);
  }

  /** Լուսապսակ՝ կլոր, տաք, խիստ մեղմ։ */
  function haloCanvas() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,200,120,0.55)"); g.addColorStop(0.25, "rgba(255,160,70,0.2)"); g.addColorStop(1, "rgba(255,140,50,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  /** Ճոճանակ (երկու առանցքով). վերադարձնում է անկյուններն ու հարվածի ֆունկցիան։ */
  function pendulum(omega: number, damping: number, limit = 0.5) {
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
          // Առավելագույն ճոճում. սահմանին հասնելիս կանգնում և հետ է գնում (չի պտտվում շուրջը)։
          if (Math.abs(st.x) > limit) { st.x = Math.sign(st.x) * limit; if (st.vx * st.x > 0) st.vx *= -0.25; }
          if (Math.abs(st.z) > limit) { st.z = Math.sign(st.z) * limit; if (st.vz * st.z > 0) st.vz *= -0.25; }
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
  function censerChains(group: Group, scale: number, bottom: number, attachY: number, attachR: number, lidY: number, lidR: number, topY: number, centerY = lidY) {
    // Շղթաները՝ հնացած արծաթ, զանգուլակները՝ արույր (ինչպես նոր բուրվառի նկարում)։
    const chainMaterial = metal("dark");
    const bellMaterial = metal("gold");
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
    // Սկսվում է խաչի գագաթից (ոչ թե կափարիչի ներսից, որ դատարկ կափարիչի բացվածքներից չերևա)։
    const center = chain(new Vector3(0, (bottom - centerY) * scale, 0), top, link, chainMaterial);
    center.userData.lid = true;
    group.add(center);
    disposables.push(center.geometry);
    // Զանգուլակներ՝ շղթաներից կախված փոքր կեռիկներով։
    const sphere = new SphereGeometry(1, 28, 18);
    disposables.push(sphere);
    // 6 զանգուլակ՝ ամեն շղթայի վրա երկուսը (7-րդը՝ գմբեթիկի ներսում, buildCenser)։
    const bells = [0.44, 0.5, 0.47, 0.58, 0.64, 0.61].map((t, i) => {
      const a = angles[i % 3];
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

  /**
   * Խնկի ծուխ՝ բարակ «թելեր» (ինչպես տեսանյութում). աղբյուրից ամեն 1/50 վրկ նոր կետ է ծնվում, կետերը բարձրանում են,
   * օդի պտտահողմային հոսքը և պատահական հրումները ոլորում են թելը (որքան բարձր, այնքան ուժեղ), թելը լայնանում ու մարում է։
   * Կետերն աշխարհի կոորդինատներում են. ճոճելիս թելը հետք է թողնում, իսկ մոդելը պտտելիս (տեսախցիկի պտույտ) «քամին» թեքում է ծուխը։
   */
  function smoke(source: () => { at: Vector3; strength: number }) {
    const STRANDS = 3, M = 340, EMIT = 1 / 50;
    const total = STRANDS * M;
    const P = new Float32Array(total * 3), V = new Float32Array(total * 3), age = new Float32Array(total).fill(1e9), life = new Float32Array(total).fill(1);
    const born = new Float32Array(total), str = new Float32Array(total);
    const heads = new Int32Array(STRANDS);
    const seeds = Array.from({ length: STRANDS }, () => Math.random() * 100);
    const pos = new Float32Array(total * 2 * 3), u = new Float32Array(total * 2), al = new Float32Array(total * 2);
    const index: number[] = [];
    for (let sI = 0; sI < STRANDS; sI++) for (let i = 0; i < M - 1; i++) {
      const a0 = (sI * M + i) * 2, b0 = (sI * M + i + 1) * 2;
      index.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
    }
    for (let i = 0; i < total; i++) { u[i * 2] = 0; u[i * 2 + 1] = 1; }
    const geometry = new BufferGeometry();
    const posA = new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage), alA = new BufferAttribute(al, 1).setUsage(DynamicDrawUsage);
    geometry.setAttribute("position", posA);
    geometry.setAttribute("aU", new BufferAttribute(u, 1));
    geometry.setAttribute("aA", alA);
    geometry.setIndex(index);
    const material = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: NormalBlending,
      vertexShader: `attribute float aU; attribute float aA; varying float vU; varying float vA;
        void main() { vU = aU; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying float vU; varying float vA;
        void main() { float e = 1.0 - pow(abs(vU * 2.0 - 1.0), 1.6); float a = vA * e * e; if (a < 0.003) discard; gl_FragColor = vec4(0.86, 0.86, 0.89, a); }`,
    });
    disposables.push(geometry, material);
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    root.add(mesh);
    let clockT = 0, carry = 0, lastAz = controls.getAzimuthalAngle(), wind = 0;
    const tmp = new Vector3(), view = new Vector3(), tan = new Vector3(), side = new Vector3();
    tick.push((t, dt) => {
      clockT = t;
      const { at, strength } = source();
      // Պտույտ → քամի (տեսախցիկի պտույտի արագությանը հակառակ, մեղմ մարում)։
      const az = controls.getAzimuthalAngle();
      let dAz = az - lastAz; if (dAz > Math.PI) dAz -= 2 * Math.PI; if (dAz < -Math.PI) dAz += 2 * Math.PI;
      lastAz = az;
      wind += (dAz / Math.max(dt, 1e-3)) * 0.06 - wind * Math.min(1, dt * 1.5);
      const wx = Math.cos(az) * wind, wz = -Math.sin(az) * wind;
      carry += dt;
      while (carry >= EMIT) {
        carry -= EMIT;
        for (let sI = 0; sI < STRANDS; sI++) {
          const h = (heads[sI] = (heads[sI] + 1) % M), i = sI * M + h;
          P[i * 3] = at.x + (Math.random() - 0.5) * 0.004; P[i * 3 + 1] = at.y; P[i * 3 + 2] = at.z + (Math.random() - 0.5) * 0.004;
          V[i * 3] = (Math.random() - 0.5) * 0.01; V[i * 3 + 1] = 0.16 * strength; V[i * 3 + 2] = (Math.random() - 0.5) * 0.01;
          age[i] = 0; life[i] = (5 + Math.random() * 2) * (sI === 0 ? 1.2 : 1); born[i] = at.y; str[i] = strength * (sI === 0 ? 1 : 0.55);
        }
      }
      for (let i = 0; i < total; i++) {
        if (age[i] >= life[i]) continue;
        age[i] += dt;
        const sI = Math.floor(i / M), sd = seeds[sI];
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        const hgt = Math.max(0, y - born[i]);
        const turb = 0.02 + 0.7 * Math.min(1, hgt / 1.3) ** 2;
        const fx = Math.sin(y * 3.4 - clockT * 1.1 + sd) + 0.55 * Math.sin(y * 7.3 + clockT * 1.6 + z * 5 + sd * 2) + 0.5 * Math.sin(clockT * 0.31 + sd * 3);
        const fz = Math.cos(y * 3.1 + clockT * 0.9 + sd * 1.7) + 0.55 * Math.cos(y * 6.9 - clockT * 1.4 + x * 5 + sd) + 0.5 * Math.cos(clockT * 0.23 + sd * 5);
        // պատահական փոքր հրումներ՝ որ ձևը չկրկնվի
        const kick = (Math.random() - 0.5) * turb * 0.25;
        V[i * 3] += (fx * turb * 0.35 + kick + wx * (0.4 + hgt)) * dt - V[i * 3] * 1.1 * dt;
        V[i * 3 + 2] += (fz * turb * 0.35 - kick + wz * (0.4 + hgt)) * dt - V[i * 3 + 2] * 1.1 * dt;
        V[i * 3 + 1] += ((0.2 - hgt * 0.05) * str[i] / Math.max(str[i], 0.3) - V[i * 3 + 1]) * 0.8 * dt;
        P[i * 3] = x + V[i * 3] * dt; P[i * 3 + 1] = y + V[i * 3 + 1] * dt; P[i * 3 + 2] = z + V[i * 3 + 2] * dt;
      }
      // Ժապավեն՝ միշտ դեպի տեսախցիկ։
      for (let sI = 0; sI < STRANDS; sI++) for (let k = 0; k < M; k++) {
        const i = sI * M + ((heads[sI] - k + M) % M), slot = sI * M + k;
        const alive = age[i] < life[i];
        const j = sI * M + ((heads[sI] - k - 1 + M) % M);
        tmp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
        if (alive && age[j] < life[j]) tan.set(P[j * 3] - tmp.x, P[j * 3 + 1] - tmp.y, P[j * 3 + 2] - tmp.z); else tan.set(0, 1, 0);
        view.copy(camera.position).sub(tmp);
        side.crossVectors(tan, view).normalize();
        const kk = Math.min(1, age[i] / life[i]);
        const w = (0.004 + 0.06 * kk ** 1.3) * (sI === 0 ? 1 : 0.8);
        const breakup = 0.8 + 0.2 * Math.sin(k * 0.35 + seeds[sI]) * Math.sin(k * 0.13 + clockT * 0.5);
        const alpha = alive ? Math.min(1, age[i] / 0.15) * (1 - kk) ** 1.4 * 0.62 * str[i] * (kk > 0.25 ? breakup : 1) : 0;
        const q = slot * 6;
        pos[q] = tmp.x - side.x * w; pos[q + 1] = tmp.y - side.y * w; pos[q + 2] = tmp.z - side.z * w;
        pos[q + 3] = tmp.x + side.x * w; pos[q + 4] = tmp.y + side.y * w; pos[q + 5] = tmp.z + side.z * w;
        al[slot * 2] = al[slot * 2 + 1] = alpha;
      }
      posA.needsUpdate = true; alA.needsUpdate = true;
    });
  }

  /**
   * Խնկի ծուխ՝ հեղուկի սիմուլյացիա (`smoke-fluid.ts`), եթե սարքը թույլ է տալիս, այլապես՝ հին ժապավենային ծուխը։
   * Ձեռքով պտտելիս՝ քամի. օդը «մնում է» տեղում, ծուխը թեքվում է պտույտին հակառակ։
   * Հանգիստ ինքնապտույտը քամի չի տալիս (այլապես ծուխը միշտ մի կողմ կթեքվեր)։
   */
  function incenseSmoke(bottom: Vector3, width: number, height: number, list: () => SmokeSource[], calm = 1) {
    if (!fluidSupported(renderer)) { smoke(() => list()[0]); return; }
    const fluid = createFluidSmoke(renderer, camera, bottom, width, height, list, calm);
    root.add(fluid.group);
    disposables.push(fluid);
    const speed = azimuthSpeed();
    let wind = 0;
    tick.push((t, dt) => {
      const w = speed(dt);
      const goal = controls.autoRotate ? 0 : Math.max(-0.5, Math.min(0.5, -w * 0.35));
      wind += (goal - wind) * Math.min(1, dt * 2.5);
      fluid.update(t, dt, wind);
    });
    // Ծուխը հարթության վրա է. վերևից առավելագույնը ~35°, որ հարթությունը չերևա։
    controls.minPolarAngle = Math.PI / 2 - (35 * Math.PI) / 180;
  }

  /** Բուրվառի ամանում՝ մոխիր և նույն կոկիկ կլոր սև ածուխը խնկով, ինչ խնկամանում։ Վերադարձնում է ծխի կետերը։ */
  function censerCoal(group: Group, y: number, radius: number) {
    const ashG = new CircleGeometry(radius, 48);
    const ashM = new MeshStandardMaterial({ map: speckTexture("#45413d", "#6e6a64", "#262422"), roughness: 1, metalness: 0 });
    disposables.push(ashG, ashM);
    const ash = new Mesh(ashG, ashM);
    ash.rotation.x = -Math.PI / 2; ash.position.y = y;
    group.add(ash);
    // Կոկիկ, տափակ կլոր հաբ (իրական ածուխի համամասնությամբ)՝ մի քիչ նստած մոխրի մեջ։
    const rT = radius * 0.34, hT = radius * 0.13;
    const { tablet, vents } = charcoal(rT, hT);
    tablet.position.set(0, y - hT * 0.12, 0);
    tablet.rotation.y = 0.4;
    group.add(tablet);
    return vents;
  }

  /** Մոխրագույն փոշոտ տեքստուրա (մոխիր, ածուխի մակերես)։ */
  function speckTexture(base: string, light: string, dark: string, n = 2600) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? light : dark;
      ctx.globalAlpha = 0.15 + Math.random() * 0.4;
      const r = Math.random() * 2.4 + 0.4;
      ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    disposables.push(t);
    return t;
  }

  /**
   * Կլոր սև ածուխ (անթափանց), վերևում թեթև փոսիկով, վրան խունկ՝ սև հալված խեժ և բաց դեղնավուն կնդրուկ։
   * Վերադարձնում է ածուխը (դիրքը դնում է կանչողը), խնկի խումբը և ծխի կետերը (ամեն կտորից՝ իր ծուխը)։
   */
  function charcoal(rT: number, hT: number) {
    // Կետերը՝ ներքևից վերև, որ մակերեսը դուրս նայի (հակառակ դեպքում ածուխը ներսից էր երևում՝ «թափանցիկ»)։
    const profile = [[0.001, 0], [rT * 0.9, 0], [rT * 1.0, hT * 0.08], [rT * 1.03, hT * 0.5], [rT * 1.0, hT * 0.9], [rT * 0.93, hT], [rT * 0.75, hT * 0.93], [rT * 0.4, hT * 0.82], [0.001, hT * 0.8]].map(([x, y]) => new Vector2(x, y));
    const tabletG = new LatheGeometry(profile, 72);
    // Մակերեսի աննշան անհարթություն, որ չնմանվի հարթ գլանի։
    {
      const p = tabletG.attributes.position as BufferAttribute;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
        const f = 1 + 0.025 * Math.sin(x * 61 + z * 37) * Math.cos(z * 53 - y * 29) + 0.012 * Math.sin(x * 140 + z * 120);
        p.setXYZ(j, x * f, y * (1 + 0.04 * Math.sin(x * 47 - z * 31)), z * f);
      }
      tabletG.computeVertexNormals();
    }
    const tabletM = new MeshStandardMaterial({ map: speckTexture("#0b0a09", "#3b3835", "#020202", 900), roughness: 0.96, metalness: 0, transparent: false, opacity: 1 });
    disposables.push(tabletG, tabletM);
    const tablet = new Mesh(tabletG, tabletM);
    // Խունկ ածուխի վրա՝ սև հալված խեժ և սաթագույն հատիկներ. ամեն հատիկից իր ծուխն է բարձրանում։
    const dish = new Group();
    dish.position.set(0, hT * 0.8, 0);
    tablet.add(dish);
    // Հալված խեժ՝ սև, թեթև փայլով. կնդրուկի (ладан) հատիկներ՝ բաց դեղնավուն, անկանոն ձևի, կիսաթափանցիկ տեսքով։
    const tarM = new MeshPhysicalMaterial({ color: 0x1e140c, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 });
    const amberM = new MeshPhysicalMaterial({ color: 0xe2bb62, roughness: 0.55, metalness: 0, sheen: 0.4, sheenColor: 0xfff0c0, emissive: 0x4a3008, emissiveIntensity: 0.35 });
    disposables.push(tarM, amberM);
    /** Անկանոն կտոր (քար/խեժ)՝ գունդ, որի մակերեսը ձևափոխված է ալիքներով։ */
    const chunk = (k: number, rough: number) => {
      const g = new IcosahedronGeometry(1, 3);
      const p = g.attributes.position as BufferAttribute;
      const a = k * 1.7, b = k * 2.9, c = k * 0.7;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
        const f = 1 + rough * (0.5 * Math.sin(x * 2.1 + a) * Math.cos(y * 1.7 + b) + 0.3 * Math.sin(z * 3.3 + c + x) + 0.2 * Math.sin((x + y + z) * 5 + a));
        p.setXYZ(j, x * f, y * f, z * f);
      }
      g.computeVertexNormals();
      disposables.push(g);
      return g;
    };
    // [անկյուն, հեռավորություն (rT-ի մասով), չափ, կնդրուկ է?]. կույտ՝ ածուխի մեջտեղում։
    const pieces: [number, number, number, boolean][] = [
      [0.2, 0.05, 0.27, false], [2.3, 0.3, 0.22, false], [4.2, 0.28, 0.2, false],
      [1.2, 0.42, 0.13, true], [3.3, 0.45, 0.12, true], [5.4, 0.4, 0.11, true], [0.6, 0.22, 0.1, true],
    ];
    const vents: { obj: Object3D; strength: number }[] = [];
    pieces.forEach(([a, d, s, amber], k) => {
      const m = new Mesh(chunk(k + 1, amber ? 0.35 : 0.22), amber ? amberM : tarM);
      m.rotation.set(k * 1.7, k * 2.3, k * 0.9);
      // Հալված խեժը տափակ է (ածուխի վրա հալվել է), կնդրուկը՝ կլորավուն։
      m.scale.set(rT * s * 1.9, rT * s * (amber ? 1.3 : 0.8), rT * s * 1.7);
      m.position.set(Math.cos(a) * d * rT, rT * s * (amber ? 0.75 : 0.35), Math.sin(a) * d * rT);
      dish.add(m);
      // Ծխի կետը՝ հատիկի գագաթին։ Մեծ հատիկը՝ ավելի շատ ծուխ։
      const vent = new Object3D();
      vent.position.set(m.position.x, m.position.y + rT * s * 0.7, m.position.z);
      dish.add(vent);
      vents.push({ obj: vent, strength: (amber ? 0.4 : 0.55) + s * 1.6 });
    });
    // Աղոտ շիկացում ածուխի տակից (կարմիր լույս մոխրի վրա)։
    const glow = new PointLight(0xff6a2a, 0.1, rT * 5.5, 2);
    glow.position.set(0, -hT * 0.2, 0);
    tablet.add(glow);
    tick.push((t) => { glow.intensity = 0.08 + 0.04 * Math.sin(t * 2.3) * Math.sin(t * 3.7 + 1); });
    return { tablet, dish, vents };
  }

  /**
   * Խնկաման՝ ինչպես իրականում. եզրից մի քիչ ներքև մոխիր, վրան կլոր ածուխ (վերևում փոսիկով),
   * փոսիկում խունկ (սաթագույն հատիկներ և սև հալված խեժ), աղոտ շիկացում և մեկ բարակ ծխի սյուն։
   */
  function fillIncenseCup(data: Lathe, scale: number, bottom: number) {
    const rows = data.parts[0];
    const rimY = (rows.find((r, k) => k + 3 < rows.length && r[1] >= rows[k + 3][1] * 0.95) ?? rows[0])[0];
    const depth = rows[rows.length - 1][0] - rimY;
    const level = rimY + depth * 0.07;
    const at = (y: number) => rows.reduce((b, r) => (Math.abs(r[0] - y) < Math.abs(b[0] - y) ? r : b), rows[0]);
    const R = at(level)[1] * scale * 0.97;
    const y0 = (bottom - level) * scale;
    const cup = new Group();
    // Մոխիր՝ անհարթ, մեջտեղում մի քիչ բարձր։
    const rings = 22, segs = 72, pos: number[] = [], uv: number[] = [], index: number[] = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
      const r = (i / rings) * R, a = (j / segs) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const lump = 0.012 * Math.sin(x * 41 + z * 23) * Math.cos(z * 37 - x * 11) + 0.008 * Math.sin(x * 97 + z * 71);
      pos.push(x, y0 + (1 - (r / R) ** 2) * R * 0.08 + lump * R * 3, z);
      uv.push(x / (2 * R) + 0.5, z / (2 * R) + 0.5);
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
      const a0 = i * (segs + 1) + j, b0 = a0 + 1, c0 = a0 + segs + 1, d0 = c0 + 1;
      index.push(a0, c0, b0, b0, c0, d0);
    }
    const ashG = new BufferGeometry();
    ashG.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    ashG.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    ashG.setIndex(index); ashG.computeVertexNormals();
    const ashM = new MeshStandardMaterial({ map: speckTexture("#45413d", "#6e6a64", "#262422"), roughness: 1, metalness: 0, side: DoubleSide });
    disposables.push(ashG, ashM);
    cup.add(new Mesh(ashG, ashM));
    // Մոխրի փշրված կտորներ։
    const chunkM = new MeshStandardMaterial({ map: speckTexture("#5e5a55", "#86817a", "#3c3935"), roughness: 1, metalness: 0, flatShading: true });
    disposables.push(chunkM);
    for (let i = 0; i < 5; i++) {
      const g = new IcosahedronGeometry(1, 1);
      disposables.push(g);
      const m = new Mesh(g, chunkM);
      const a = Math.random() * Math.PI * 2, d = R * (0.45 + Math.random() * 0.35);
      m.scale.set(R * (0.12 + Math.random() * 0.1), R * 0.05, R * (0.1 + Math.random() * 0.08));
      m.position.set(Math.cos(a) * d, y0 + R * 0.04, Math.sin(a) * d);
      m.rotation.set(Math.random() * 0.5, Math.random() * 6, Math.random() * 0.5);
      cup.add(m);
    }
    // Կլոր սև ածուխ, մի քիչ բարձր՝ մոխրի կույտի վրա, գագաթը եզրից վեր (ինչպես լուսանկարում)։
    const rT = R * 0.44, hT = R * 0.26;
    const { tablet, dish, vents } = charcoal(rT, hT);
    tablet.position.set(-R * 0.06, y0 + R * 0.15, R * 0.03);
    tablet.rotation.set(0.06, 0.4, -0.05);
    cup.add(tablet);
    // Մոխրի կույտ ածուխի տակ։
    const moundG = new SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const mound = new Mesh(moundG, ashM);
    disposables.push(moundG);
    mound.scale.set(rT * 1.25, R * 0.13, rT * 1.25);
    mound.position.set(tablet.position.x, y0, tablet.position.z);
    cup.add(mound);
    root.add(cup);
    // Ծուխը՝ հեղուկի սիմուլյացիա (եթե սարքը թույլ չի տալիս՝ հին ժապավենային ծուխը)։
    const wpos = vents.map(() => new Vector3());
    const cupWidth = 2 * Math.max(...rows.map((r) => r[1])) * scale;
    // Սյան հաստությունը ներքևում՝ բաժակի լայնության ~6%-ը (ինչպես տեսանյութում)։
    const list = () => vents.map((v, i) => ({ at: v.obj.getWorldPosition(wpos[i]), strength: v.strength, radius: cupWidth * (0.022 + 0.012 * v.strength) }));
    root.updateMatrixWorld(true);
    const top = new Vector3(); dish.getWorldPosition(top);
    incenseSmoke(new Vector3(top.x, top.y - rT * 0.05, top.z), cupWidth * 3, HEIGHT * 1.5, list);
  }

  async function buildCenser() {
    const data = ASSETS.burvar as Lathe;
    const { scale, bottom, meshes, flats, inner } = await buildLathe(data, "silver");
    // Ներսը՝ մրոտ, մուգ (ոչ թե փայլուն մետաղ), ինչպես խնկամանում։
    inner.color.set(0x2c2722); inner.roughness = 0.8; inner.envMapIntensity = 0.25;
    const [lidRows, bowlRows] = data.parts;
    const lidBottom = Math.max(...lidRows.map((r) => r[0]));
    const lidTop = Math.min(...lidRows.map((r) => r[0]));
    const lidR = Math.max(...lidRows.map((r) => r[1])) * scale;
    const bowlTop = Math.min(...bowlRows.map((r) => r[0]));
    const rimR = bowlRows.slice(0, 12).reduce((m, r) => Math.max(m, r[1]), 0);
    const floor = bowlRows.find((r) => r[0] > bowlTop + 20 && r[1] < rimR * 0.62)?.[0] ?? bowlTop + 200;
    const coalY = bowlTop + (floor - bowlTop) * 0.12;
    const coalR = (bowlRows.reduce((best, r) => (Math.abs(r[0] - coalY) < Math.abs(best[0] - coalY) ? r : best), bowlRows[0])[1]) * scale * 0.94;
    // Շղթաները՝ ավելի երկար (տիրոջ խնդրանքով)։
    const topY = HEIGHT * 1.85;

    // Ամբողջ բուրվառը՝ ճոճանակ վերևի օղակից։
    const swing = new Group();
    swing.position.y = topY;
    const body = new Group();
    body.position.y = -topY;
    swing.add(body);
    // Կախված է. գետնի ստվերը պետք չէ։
    for (const child of [...root.children]) { root.remove(child); if (!child.userData.shadow) body.add(child); }
    root.add(swing);
    const bells = censerChains(body, scale, bottom, bowlTop + 20, rimR * scale * 0.98, lidBottom - 30, lidR * 0.92, topY, Math.min(...data.flats.map((f) => f[1])));
    const coalVents = censerCoal(body, (bottom - coalY) * scale, coalR);

    // Կափարիչ՝ բարձրանում/իջնում է կենտրոնական շղթայով։
    // 7-րդ զանգուլակը՝ գմբեթիկի ներսում, կամարների տակ կախված (երևում է բացվածքներից), շարժվում է կափարիչի հետ։
    const [hookTop, hookEnd, bellR] = data.bell ?? [0, 0, 0];
    const bellGeometry = new SphereGeometry(1, 24, 16), bellMaterial = metal("gold");
    disposables.push(bellGeometry, bellMaterial);
    const cupBell = hangingBell(bellR * scale, (hookEnd - hookTop) * scale, bellMaterial, bellGeometry);
    cupBell.position.y = (bottom - hookTop) * scale;
    cupBell.visible = !!data.bell;
    body.add(cupBell);
    bells.push(cupBell);
    const lid = [meshes[0], ...flats, cupBell];
    for (const mesh of lid) mesh.userData.baseY = mesh.position.y;
    const closedDrop = (bowlTop - lidBottom + 6) * scale;
    // Նկարում կափարիչը նստած է ամանին (փակ). բացելիս բարձրանում է շղթայով։
    const openLift = bowlTop - lidBottom < 20 ? (lidBottom - lidTop) * scale * 0.95 : 0;
    let open = true, progress = 1;
    lidToggle = () => { open = !open; return open; };

    // Բուրվառ՝ մինչև ~20° ճոճում, զանգուլակները՝ քշոցի պես (թեթև, մինչև ~25°)։
    const sway = pendulum(2.9, 0.55, 0.35);
    const bellSwing = bells.map(() => pendulum(7 + Math.random() * 1.5, 1.6, 0.45));
    const speed = azimuthSpeed();
    let lastW = 0, lastVx = 0, lastVz = 0;
    tick.push((t, dt) => {
      const goal = open ? 1 : 0;
      progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 1.2);
      const ease = progress * progress * (3 - 2 * progress);
      for (const mesh of lid) mesh.position.y = mesh.userData.baseY - (1 - ease) * closedDrop + ease * openLift;
      // Խաչը հարթ է (մեկ լուսանկարից). կողքից նայելիս կանհետանար, ուստի միշտ դեմքով դեպի դիտողն է։
      for (const f of flats) f.rotation.y = Math.atan2(camera.position.x, camera.position.z);
      // Պտտելիս՝ թեթև ճոճում, հանգստի ժամանակ՝ հազիվ նկատելի։
      // Պտտելիս բուրվառը ճոճվում է միայն պտույտի արագության փոփոխությունից (սկսելիս/կանգնելիս),
      // ոչ թե ամեն կադրում, այլապես հարվածները կուտակվում են։
      const w = speed(dt);
      const dw = Math.max(-3, Math.min(3, w - lastW));
      lastW = w;
      sway.kick(-dw * 0.05, -dw * 0.16);
      sway.step(dt, Math.sin(t * 0.6) * 0.02, Math.cos(t * 0.45) * 0.015);
      swing.rotation.x = sway.st.x; swing.rotation.z = sway.st.z;
      // Զանգուլակներ՝ հերթական փոքր ճոճանակներ, որոնց հրում է բուրվառի արագացումը։
      const ax = sway.st.vx - lastVx, az = sway.st.vz - lastVz;
      lastVx = sway.st.vx; lastVz = sway.st.vz;
      bellSwing.forEach((b, i) => {
        b.kick(-ax * 0.9, -az * 0.9);
        b.step(dt, Math.sin(t * 1.3 + i) * 0.15, Math.cos(t * 1.1 + i * 2) * 0.12);
        bells[i].rotation.x = b.st.x; bells[i].rotation.z = b.st.z;
      });
    });
    const lidLocal = new Vector3(0, (bottom - lidTop) * scale, 0);
    // Ծխի մեկ աղբյուր. բաց՝ ածուխից (կափարիչի տակ տարածվում և եզրից դուրս է գալիս), փակ՝ կափարիչի գագաթից։
    const coalTop = new Vector3(0, (bottom - coalY) * scale + coalR * 0.3, 0);
    // Մեկ աղբյուր՝ ածուխը. ծուխը բարձրանում է ամանից, անցնում կափարիչի ներսով և դուրս գալիս գագաթից, ինչպես իրականում։
    // Փակ կափարիչով՝ շատ կամաց. քիչ ծուխ, դանդաղ բարձրանում է։
    // Խնկամանի նույն ծուխը (հեղուկի սիմուլյացիա)՝ մի քանի խնկահատիկից։ Աղբյուրները շարժվում են բուրվառի հետ (ճոճվելիս
    // ծուխը հետ է մնում, ինչպես իրականում)։ Փակ կափարիչով ծուխը խիստ թուլանում է (դուրս է գալիս միայն անցքերից)։
    const wv = coalVents.map(() => new Vector3());
    const cupW = rimR * scale * 2;
    root.updateMatrixWorld(true);
    const coalW = body.localToWorld(coalTop.clone());
    // Կափարիչը ծակոտկեն է. ծուխը (թույլ) դուրս է գալիս բացվածքներից։ Ծխի հարթությունը միշտ դեմքով է դեպի
    // դիտողը, ուստի աղբյուրները դրվում են կափարիչի եզրերին՝ դիտողի տեսանկյունից աջ ու ձախ (գմբեթ և գմբեթիկ)։
    const rowR = (y: number) => lidRows.reduce((b, r) => (Math.abs(r[0] - y) < Math.abs(b[0] - y) ? r : b), lidRows[0])[1] * scale;
    const domeY = lidTop + (lidBottom - lidTop) * 0.7, cupY = lidTop + (lidBottom - lidTop) * 0.4;
    const holes = [[domeY, rowR(domeY) * 0.95, 1], [cupY, rowR(cupY) * 0.95, 0.7]];
    const lidAt = new Vector3(), side = new Vector3();
    incenseSmoke(new Vector3(0, coalW.y - coalR * 0.15, 0), cupW * 3, HEIGHT * 1.5,
      () => {
        // ածուխից մինչև կափարիչ սյունը երկար է. ավելի մեղմ ու լայն աղբյուր, որ «ապակե ձող» չթվա
        const k = progress * progress; // 1՝ բաց, 0՝ փակ
        const list: SmokeSource[] = coalVents.map((v, i) => ({ at: v.obj.getWorldPosition(wv[i]), strength: v.strength * 0.55 * (0.2 + 0.8 * k), radius: cupW * (0.03 + 0.016 * v.strength) * (0.6 + 0.4 * k) }));
        // աջ ուղղությունը դիտողի համար (հորիզոնական)
        side.set(camera.position.z, 0, -camera.position.x).normalize();
        const lift = meshes[0].position.y - meshes[0].userData.baseY;
        for (const [y, r, w] of holes) for (const dir of [-1, 1]) {
          lidAt.set(0, (bottom - y) * scale + lift, 0);
          body.localToWorld(lidAt).addScaledVector(side, dir * r);
          list.push({ at: lidAt.clone(), strength: 0.65 * w * (1 - 0.4 * k), radius: cupW * 0.035 });
        }
        return list;
      }, 0.35);
    target = new Vector3(0, HEIGHT * 0.82, 0);
    distance = fit(HEIGHT * 1.75, 1.3);
  }

  async function build() {
    if (id === "ashtanak" || id === "khnkaman" || id === "sapor" || id === "skih2") {
      const built = await buildLathe(ASSETS[id] as Lathe, "silver");
      const { maxR } = built;
      if (id === "khnkaman") {
        // Ներսի պատը՝ մրոտ, մուգ (ոչ թե փայլուն), ինչպես իրական, ծխից սևացած խնկամանում։
        built.inner.color.set(0x2c2722); built.inner.roughness = 0.8; built.inner.envMapIntensity = 0.25;
        fillIncenseCup(ASSETS.khnkaman as Lathe, built.scale, built.bottom);
      }
      // Խնկաման՝ կադրի ներքևում, վերևը՝ ծխին (ինչպես տեսանյութում)։
      target = new Vector3(0, id === "khnkaman" ? HEIGHT * 0.95 : HEIGHT / 2, 0);
      distance = id === "sapor" ? fit(HEIGHT * 1.15, maxR * 3.2) : id === "khnkaman" ? fit(HEIGHT * 1.75, maxR * 2.4) : fit(HEIGHT, maxR * 2);
      if (id === "sapor") {
        // Փարչի բերանը բաց է (ինչպես սկիհը). ներսը՝ արծաթագույն, խորքում՝ մթնող։
        built.inner.color.set(0x9a968f); built.inner.metalness = 1; built.inner.roughness = 0.35; built.inner.envMapIntensity = 0.8;
        // Խորություն. ներսի պատը շուրթից դեպի հատակը աստիճանաբար մթնում է (գույնը՝ ըստ բարձրության, միայն ներսի նյութում)։
        const g = built.meshes[0].geometry, p = g.attributes.position as BufferAttribute, col = new Float32Array(p.count * 3);
        let y0 = Infinity, y1 = -Infinity;
        for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
        for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y0) / (y1 - y0), c = 0.12 + 0.88 * Math.pow(Math.max(0, (k - 0.55) / 0.45), 1.6); col.set([c, c, c], i * 3); }
        g.setAttribute("color", new BufferAttribute(col, 3)); built.inner.vertexColors = true;
      }
      if (id === "ashtanak") {
        // Արծաթ (տիրոջ սպասքը արծաթից է). լուսանկարը՝ մոխրագույն, բաժակի ներսը՝ արծաթագույն
        built.inner.color.set(0x8d8a84); built.inner.metalness = 1; built.inner.roughness = 0.4; built.inner.envMapIntensity = 0.9; const silver = silverize(built.meshes[0].material as MeshStandardMaterial); if (silver) disposables.push(silver);
        addCandle(ASSETS.ashtanak as Lathe, built.texture, built.scale, built.bottom, maxR);
      }
    } else if (id === "aghavni") {
      const built = await buildChrismDove({ root, height: HEIGHT, tick, track: (item) => disposables.push(item), shadow: contactShadow });
      lidToggle = built.toggle;
      target = new Vector3(0, built.topY * 0.5, 0);
      distance = fit(built.topY * 1.15, built.maxR * 2.2);
    } else if (id === "masnatup2") {
      const built = await buildReliquary2({
        root, height: HEIGHT, loadTexture, photoMaterial, tick,
        track: (item) => disposables.push(item),
        goldMetal: () => { const m = metal("gold"); disposables.push(m); return m; },
        shadow: contactShadow,
      });
      lidToggle = built.toggle;
      // Մասնատուփի տակն էլ զարդարված է (խաչ). թույլ տալ նայել ներքևից։
      controls.maxPolarAngle = Math.PI - 0.35;
      target = new Vector3(0, built.topY * 0.42, 0);
      distance = fit(built.topY * 1.3, built.maxR * 2.4);
    } else if (id === "burvar") {
      await buildCenser();
    } else if (id === "kshots" || id === "chachanch") {
      await buildDisk(id);
    } else if (id === "nshkhar") {
      await buildBread();
    } else if (id === "maghzma") {
      await buildPaten();
    } else if (id === "khach") {
      await buildCross();
    } else {
      await buildBanner(ASSETS[id] as Banner);
    }
    // Բուրվառը՝ մի քիչ վերևից, որ ամանի մեջ ածուխն ու խունկը երևան։
    // Սկիհը՝ թեթև վերևից, որ ոսկեզօծ ներսը երևա։
    // Տափակ մասնատուփը (masnatup2)՝ վերևից, որ կափարիչի Գառը երևա։
    // Մաղզման՝ վերևից, որ ոսկեզօծ ներսը երևա։
    const dir = new Vector3(0, id === "maghzma" ? 0.95 : id === "masnatup2" ? 0.85 : id === "burvar" || id === "khnkaman" ? 0.45 : id === "skih2" ? 0.3 : id === "sapor" ? 0.28 : 0.12, 1).normalize();
    camera.position.copy(target).addScaledVector(dir, distance);
    controls.target.copy(target);
    controls.minDistance = distance * 0.45;
    controls.maxDistance = distance * 1.5;
    controls.saveState();
    resize();
    root.visible = true; onReady?.();
  }

  /**
   * Մաղզմա. վերևը՝ ուղիղ վերևից արված լուսանկարը բևեռային պրոյեկցիայով (ամեն կետ՝ իր տեղում, առանց ձգման),
   * տակը՝ ներքևի տեսքի լուսանկարը, եզրի բարակ կողը՝ վերևի նկարի ամենադրսի գիծը։
   */
  async function buildPaten() {
    const data = ASSETS.maghzma as Paten;
    const [topTexture, bottomTexture] = await Promise.all([loadTexture(data.tex), loadTexture(data.bottom)]);
    const RADIUS = 1.35, SEG = 200;
    // rows՝ [r, y], uvR՝ նկարի որ շառավղից վերցնել, mirror՝ տակը (ներքևից նայելիս աջ ու ձախը շրջված են)
    const surface = (rows: number[][], uvR: (r: number) => number, mirror = false) => {
      const ring = SEG + 1;
      const pos = new Float32Array(rows.length * ring * 3), uv = new Float32Array(rows.length * ring * 2);
      rows.forEach(([r, y], i) => {
        for (let j = 0; j < ring; j++) {
          const t = (j / SEG) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
          const k = (i * ring + j) * 3;
          pos[k] = r * s * RADIUS; pos[k + 1] = y * RADIUS; pos[k + 2] = r * c * RADIUS;
          const q = (i * ring + j) * 2, ru = uvR(r) * 0.5;
          uv[q] = 0.5 + ru * s; uv[q + 1] = 0.5 + (mirror ? ru : -ru) * c;
        }
      });
      const index: number[] = [];
      for (let i = 0; i < rows.length - 1; i++) {
        for (let j = 0; j < SEG; j++) { const a = i * ring + j, b = a + 1, c = a + ring, d = c + 1; index.push(a, c, b, b, c, d); }
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(pos, 3));
      geometry.setAttribute("uv", new BufferAttribute(uv, 2));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      disposables.push(geometry);
      return geometry;
    };
    // Լուսանկարի լույսն արդեն նկարված է. արտացոլումը զուսպ, որ ոսկին և արծաթը չսպիտակեն։
    const topMaterial = photoMaterial(topTexture, { side: FrontSide, metalness: 0.22, roughness: 0.5, envMapIntensity: 0.32, bumpScale: 1.2 });
    const underMaterial = photoMaterial(bottomTexture, { side: FrontSide, metalness: 0.4, roughness: 0.45, envMapIntensity: 0.6, bumpScale: 0.5 });
    const edge = data.top.at(-1)!, under0 = data.under[0];
    root.add(new Mesh(surface(data.top, (r) => r * 0.998), topMaterial));
    root.add(new Mesh(surface([[1, edge[1]], [1, (edge[1] + under0[1]) / 2], under0], () => 0.993), topMaterial));
    root.add(new Mesh(surface(data.under, (r) => r * 0.995, true), underMaterial));
    root.add(contactShadow(RADIUS * 1.3));
    const height = Math.max(...data.top.map((row) => row[1])) * RADIUS;
    target = new Vector3(0, height * 0.3, 0);
    distance = fit(RADIUS * 1.2, RADIUS * 2) * 0.8;
    // Ուղիղ վերևից նայել (նախշը՝ մեկին մեկ) և ներքևից՝ տակը տեսնելու համար։
    controls.minPolarAngle = 0.02;
    controls.maxPolarAngle = Math.PI / 2 + 0.75;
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
      map: texture, alphaTest: 0.45, displacementMap: relief, displacementScale: kind === "kshots" ? 0.05 : 0.012, bumpMap: texture, bumpScale: 1.6,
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
      const swings = bells.map(() => pendulum(7 + Math.random() * 1.5, 1.6, 0.5));
      const speed = azimuthSpeed();
      let lastW = 0;
      tick.push((t, dt) => {
        const w = speed(dt);
        const dw = Math.max(-3, Math.min(3, w - lastW));
        lastW = w;
        swings.forEach((p, i) => {
          p.kick(dw * 0.25 * (bells[i].position.x > 0 ? 1 : -1), dw * 0.15);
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

  /**
   * Օրհնության խաչ. թիթեղը՝ առջևից և հետևից ռելիեֆով (խորության քարտեզից), եզրը՝ նկարի եզրագծից ծավալային կող,
   * բռնակը՝ պտտման մարմին։ Հետևը՝ առջևի նույն պատկերը (⚑ Ճշտել՝ իրական խաչի հետևը կարող է այլ լինել)։
   */
  async function buildCross() {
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
    const geometry = new PlaneGeometry(width, plateH, 260, Math.round((260 * data.plateBottom) / data.w));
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
    target = new Vector3(0, HEIGHT / 2, 0);
    distance = fit(HEIGHT, width);
  }

  /** Մոխրագույն նկարի պիքսելները (ռելիեֆի համար)։ */
  function readGray(url: string) {
    return new Promise<{ data: Uint8ClampedArray; w: number; h: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        resolve({ data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  /**
   * Հաղորդության հաց (նշխար). առջևը (խաչով) և հետևը (անցքերով)՝ երկուսն էլ իրական լուսանկարից,
   * ռելիեֆը՝ գագաթների տեղաշարժով, եզրը՝ նկարի եզրագծից, թեթև կորությամբ (ինչպես կողքի նկարներում)։
   */
  async function buildBread() {
    const data = ASSETS.nshkhar as Bread;
    const [front, back, rf, rb] = await Promise.all([loadTexture(data.tex), loadTexture(data.back), readGray(data.relief), readGray(data.backRelief)]);
    const scale = 1.8 / data.w;
    const width = data.w * scale, height = data.h * scale;
    const thick = width * 0.06, relief = width * 0.03, holes = width * 0.012;
    const sample = (img: { data: Uint8ClampedArray; w: number; h: number }, u: number, v: number) => {
      const x = Math.min(img.w - 1, Math.max(0, Math.round(u * (img.w - 1))));
      const y = Math.min(img.h - 1, Math.max(0, Math.round((1 - v) * (img.h - 1))));
      return img.data[(y * img.w + x) * 4] / 255;
    };
    // Թեթև կորություն (կողքի նկարներում հացը մի քիչ ծռված է) և գմբեթ մեջտեղում։
    const bend = (x: number) => -0.05 * width * (x / (width / 2)) ** 2;
    const dome = (x: number, y: number) => Math.max(0, 1 - (x / (width / 2)) ** 2 - (y / (height / 2)) ** 2) * width * 0.012;
    const seg = 220, segY = Math.round((seg * data.h) / data.w);
    const surface = (side: 1 | -1) => {
      const g = new PlaneGeometry(width, height, seg, segY);
      const p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), u = uv.getX(i), v = uv.getY(i);
        const z = side === 1
          ? thick / 2 + dome(x, y) + (sample(rf, u, v) - 0.35) * relief
          : -(thick / 2 + dome(x, y) * 0.6) + Math.max(0, 0.5 - sample(rb, u, v)) * holes * 2;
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
    const pts = data.outline.map(([x, y]) => new Vector2((x - data.w / 2) * scale, (data.h / 2 - y) * scale));
    const n = pts.length, K = 10;
    const zTop = thick / 2 + relief * 0.3, zBot = -thick / 2, mid = (zTop + zBot) / 2, half = (zTop - zBot) / 2, bulge = thick * 0.38;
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
          const tuck = Math.abs(Math.sin(ang)) > 0.99 ? 0.985 : 1;
          const out = bulge * Math.cos(ang);
          const q = (k * (n + 1) + i) * 3;
          pos[q] = P.x * tuck + nx * out; pos[q + 1] = P.y * tuck + ny * out; pos[q + 2] = mid + half * Math.sin(ang) * (tuck < 1 ? 0.96 : 1) + bend(P.x);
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
    target = new Vector3(0, HEIGHT / 2, 0);
    distance = fit(height * 1.3, width * 1.15);
  }

  async function buildBanner(data: Banner) {
    // Խաչվառ. կտորը՝ նկարից (առջևը՝ պատկերով, հետևը՝ մաքուր թավիշ եզրաթելով), մնացածը՝ իսկական 3D
    // (փայտե ձող, պղնձե գլխիկ և խաչ կամ փայտե գնդիկ, պարաններ, հորիզոնական ձող՝ ծայրերի գնդիկներով, թավշյա փաթույթ, ծոպեր)։
    // Չափերը՝ առջևի նկարի պիքսելներով. x՝ ձողի առանցքից, y՝ կտորի ներքևից։
    const [bx0, by0, bx1, by1] = data.box, [px, pr, ptop] = data.pole;
    const top = data.cross ? Math.min(...data.cross.map((p) => p[1])) : data.ballTop![1] - data.ballTop![2];
    const s = (HEIGHT * 1.2) / (by1 - top);
    const X = (x: number) => (x - px) * s, Y = (y: number) => (by1 - y) * s;
    const [texture, backTexture] = await Promise.all([loadTexture(data.tex), loadTexture(data.back)]);
    const brass = new MeshStandardMaterial({ color: 0xb8924f, metalness: 1, roughness: 0.34, envMapIntensity: 1.05 });
    // փայտ՝ նուրբ երկայնական շերտերով (կանվասից)
    const grain = document.createElement("canvas"); grain.width = 128; grain.height = 8;
    const gctx = grain.getContext("2d")!;
    for (let i = 0; i < 128; i++) { const l = 30 + Math.sin(i * 0.7) * 4 + Math.sin(i * 2.3) * 3 + (i % 9 === 0 ? -5 : 0); gctx.fillStyle = `hsl(22, 48%, ${l}%)`; gctx.fillRect(i, 0, 1, 8); }
    const grainTex = new CanvasTexture(grain); grainTex.colorSpace = SRGBColorSpace;
    const wood = new MeshStandardMaterial({ map: grainTex, roughness: 0.45, metalness: 0.05, envMapIntensity: 0.5 });
    // պարան՝ ոլորված (շեղ շերտեր)
    const twist = document.createElement("canvas"); twist.width = twist.height = 32;
    const tctx = twist.getContext("2d")!; tctx.fillStyle = "#c9ab6c"; tctx.fillRect(0, 0, 32, 32);
    tctx.strokeStyle = "#8a6d38"; tctx.lineWidth = 3; for (let k = -32; k < 64; k += 11) { tctx.beginPath(); tctx.moveTo(k, 0); tctx.lineTo(k + 32, 32); tctx.stroke(); }
    const twistTex = new CanvasTexture(twist); twistTex.colorSpace = SRGBColorSpace; twistTex.wrapS = twistTex.wrapT = RepeatWrapping;
    const rope = new MeshStandardMaterial({ map: twistTex, roughness: 0.75, metalness: 0.15 });
    // ծոպի թելեր (ուղղահայաց գծեր)
    const yarnC = document.createElement("canvas"); yarnC.width = 64; yarnC.height = 4;
    const yctx = yarnC.getContext("2d")!; for (let i = 0; i < 64; i++) { yctx.fillStyle = `hsl(41, 60%, ${44 + ((i * 37) % 11) - 6}%)`; yctx.fillRect(i, 0, 1, 4); }
    const yarnTex = new CanvasTexture(yarnC); yarnTex.colorSpace = SRGBColorSpace; yarnTex.wrapS = RepeatWrapping; yarnTex.repeat.set(6, 1);
    const yarn = new MeshStandardMaterial({ map: yarnTex, roughness: 0.8, metalness: 0.1, side: DoubleSide });
    disposables.push(brass, wood, grainTex, rope, twistTex, yarn, yarnTex);
    const rodMat = data.wood ? wood : brass;
    const add = (g: BufferGeometry, m: Material) => { disposables.push(g); const mesh = new Mesh(g, m); root.add(mesh); return mesh; };

    // Կտոր՝ ծածանվող։
    const width = (bx1 - bx0) * s, clothH = (by1 - by0) * s;
    const cols = 48, rowsN = 72;
    const geometry = new PlaneGeometry(width, clothH, cols, rowsN);
    const base = (geometry.attributes.position as BufferAttribute).array.slice() as Float32Array;
    disposables.push(geometry);
    const velvet = new MeshPhysicalMaterial({ map: texture, alphaTest: 0.5, roughness: 0.95, metalness: 0, sheen: 0.12, sheenRoughness: 0.7, sheenColor: new Color(0x5a0e18), specularIntensity: 0.25, side: FrontSide, envMapIntensity: 0.12, toneMapped: false });
    const backside = new MeshPhysicalMaterial({ map: backTexture, alphaTest: 0.5, roughness: 0.95, sheen: 0.12, sheenRoughness: 0.7, sheenColor: new Color(0x5a0e18), specularIntensity: 0.25, side: BackSide, envMapIntensity: 0.12, toneMapped: false });
    disposables.push(velvet, backside);
    const cloth = new Group();
    cloth.add(new Mesh(geometry, velvet), new Mesh(geometry, backside));
    cloth.position.set(X((bx0 + bx1) / 2), clothH / 2, 0);
    root.add(cloth);

    // Հորիզոնական ձող (կտորի առջևում, փայտե ձողից առաջ) և թավշյա փաթույթը նրա շուրջ։
    const [ry, rr, tip0, tip1] = data.rod, [s0, s1] = data.sleeve;
    const sx0 = bx0 + 22, sx1 = bx1 - 22, sr = ((s1 - s0) / 2) * s, sy = (s0 + s1) / 2;
    const sleeve = new CylinderGeometry(sr, sr, (sx1 - sx0) * s, 40, 1);
    sleeve.rotateZ(Math.PI / 2); sleeve.translate(X((sx0 + sx1) / 2), Y(sy), 0);
    { // մակերեսը՝ առջևի նկարից (առջևից ուղիղ նախագծված)
      const p = sleeve.attributes.position as BufferAttribute, uv = sleeve.attributes.uv as BufferAttribute;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / s + px - bx0) / (bx1 - bx0), 1 - (by1 - p.getY(i) / s - by0) / (by1 - by0));
    }
    add(sleeve, new MeshPhysicalMaterial({ map: texture, roughness: 0.95, sheen: 0.12, sheenRoughness: 0.7, sheenColor: new Color(0x5a0e18), specularIntensity: 0.25, envMapIntensity: 0.12, toneMapped: false }));
    disposables.push((root.children.at(-1) as Mesh).material as Material);
    const rodG = new CylinderGeometry(rr * s, rr * s, (tip1 - tip0 - data.ball * 3) * s, 20);
    rodG.rotateZ(Math.PI / 2); rodG.translate(X((tip0 + tip1) / 2), Y(ry), 0);
    add(rodG, rodMat);
    // ծայրերի գնդիկներ՝ պտտման մարմին ձողի առանցքով (պրոֆիլը՝ նկարի պես)
    const b = data.ball, R = rr;
    const prof = data.knob === "ball"
      ? [[0, 0], [R * 1.45, 0], [R * 1.45, R * 1.3], [R * 1.05, R * 1.5], [R, R * 2.2], [b * 0.55, R * 2.2 + b * 0.25], [b, R * 2.2 + b], [b * 0.55, R * 2.2 + b * 1.75], [b * 0.38, R * 2.2 + b * 2], [b * 0.42, R * 2.2 + b * 2.25], [0, R * 2.2 + b * 2.35]]
      : [[0, 0], [R * 1.4, 0], [R * 1.4, R * 1.2], [R * 1.15, R * 1.4], [R * 1.15, R * 4.2], [R * 1.6, R * 4.6], [R * 1.6, R * 5.4], [R * 1.1, R * 5.8], [R * 0.9, R * 6.6], [R * 0.4, R * 7], [0, R * 7.05]];
    const knobLen = prof[prof.length - 1][1];
    for (const dir of [-1, 1]) {
      const g = new LatheGeometry(prof.map(([r, a]) => new Vector2(r * s, a * s)), 32);
      g.rotateZ(dir < 0 ? Math.PI / 2 : -Math.PI / 2);
      g.translate(X(dir < 0 ? tip0 + knobLen : tip1 - knobLen), Y(ry), 0);
      add(g, rodMat);
    }

    // Փայտե ձողը (կտորի ետևում)։
    const poleBottom = -0.55, poleTop = Y(ptop);
    const poleG = new CylinderGeometry(pr * s, pr * s * 1.06, poleTop - poleBottom, 24);
    poleG.translate(0, (poleTop + poleBottom) / 2, -POLE_Z);
    add(poleG, wood);
    // Գլխիկ (պղինձ կամ փայտ)՝ պտտման մարմին ձողի վրա։
    const capPts = [...data.cap].reverse().map(([y, r]) => new Vector2(r * s, Y(y)));
    capPts.unshift(new Vector2(0, capPts[0].y)); capPts.push(new Vector2(0, capPts[capPts.length - 1].y));
    const capG = new LatheGeometry(capPts, 32); capG.translate(0, 0, -POLE_Z);
    add(capG, data.wood ? wood : brass);
    if (data.cross) {
      // Խաչը՝ նկարի եզրագծից ծավալային (երկու կողմից նույնը)։
      const shape = new Shape(data.cross.map(([x, y]) => new Vector2(X(x), Y(y))));
      const depth = 9 * s;
      const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: 1.6 * s, bevelSegments: 3, curveSegments: 2 });
      g.translate(0, 0, -POLE_Z - depth / 2);
      // առջևն ու հետևը՝ նկարի խաչը (նախշերով), կողերը՝ պղինձ
      const [cx0, cy0, cx1, cy1] = data.crossBox!, p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / s + px - cx0) / (cx1 - cx0), 1 - (by1 - p.getY(i) / s - cy0) / (cy1 - cy0));
      const crossTex = await loadTexture(data.crossTex!);
      const crossMat = new MeshStandardMaterial({ map: crossTex, color: 0xfff0d0, metalness: 0.6, roughness: 0.4, envMapIntensity: 1 });
      disposables.push(crossMat);
      add(g, crossMat);
    }
    if (data.ballTop) {
      const [, by, br] = data.ballTop;
      const g = new SphereGeometry(br * s, 32, 20); g.translate(0, Y(by), -POLE_Z);
      add(g, wood);
    }

    // Պարաններ՝ գլխիկից դեպի ձողի ծայրերը (թեթև կախվածքով)։
    const [[ax, ay], [rx, rry]] = data.rope;
    for (const dir of [-1, 1]) {
      const a = new Vector3(dir * Math.abs(X(ax)) || 0, Y(ay), -POLE_Z + pr * s * 0.6);
      const e = new Vector3(dir * Math.abs(X(rx)), Y(rry), 0);
      const mid = a.clone().lerp(e, 0.5); mid.y -= 0.012;
      const curve = new CatmullRomCurve3([a, mid, e]);
      const g = new TubeGeometry(curve, 48, Math.max(2.2 * s, 0.0035), 8, false);
      const uv = g.attributes.uv as BufferAttribute;
      const len = curve.getLength() / (6 * s);
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len);
      add(g, rope);
    }
    // Ծոպեր (Նարեկացի)՝ լարով կախված ձողի ծայրերից։
    for (const [tx, t0, th, t1] of data.tassels ?? []) {
      const cord = new CylinderGeometry(2 * s, 2 * s, (th - t0) * s, 8); cord.translate(X(tx), Y((t0 + th) / 2), 0);
      add(cord, rope);
      const L = t1 - th;
      const pts = [[0, 0], [9, 2], [13, 9], [12, 16], [8, 20], [9, 24], [13, 30], [22, L * 0.6], [30, L - 4], [26, L], [0, L]].map(([r, d]) => new Vector2(r * s, Y(th) - d * s + 12 * s));
      const g = new LatheGeometry(pts.reverse(), 28); g.translate(X(tx), 0, 0);
      add(g, yarn);
    }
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
        // փաթույթի տակից է սկսում շարժվել
        const k = Math.pow(Math.max(0, (depth * clothH - sr * 1.2) / (clothH - sr * 1.2)), 1.25);
        const wave = Math.sin(x * 5.5 + t * 1.6 + y * 1.3) * 0.02 + Math.sin(y * 4.2 - t * 1.1) * 0.014 + Math.sin(x * 11 - t * 2.3) * 0.005;
        // Կտորը երբեք չպետք է անցնի փայտի ետևը (փայտը՝ -POLE_Z-ում)։
        const z = k * (wave + swing * 0.5 * (0.7 + 0.3 * Math.sin(x * 3 + y * 2)));
        pos.setZ(i, Math.max(z, -POLE_Z + pr * s + 0.02));
        pos.setX(i, x + k * swing * 0.06);
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
    });
    // Միայն կողքով պտտել (հետևը տեսնելու համար), վեր-վար՝ գրեթե ոչ։
    controls.minPolarAngle = Math.PI / 2 - 0.12;
    controls.maxPolarAngle = Math.PI / 2 + 0.08;
    controls.autoRotateSpeed = 0.7;
    const total = (by1 - top) * s;
    target = new Vector3(0, 0.5 + total / 2 - 0.05, 0);
    distance = fit(total * 1.05, (tip1 - tip0) * s);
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
    const dt = Math.min(clock.getDelta(), 0.05 * DT_SCALE);
    if (!visible) return;
    const t = clock.elapsedTime;
    controls.update(dt);
    for (const fn of tick) fn(t, dt);
    renderer.render(scene, camera);
  };
  loop();
  void build().catch(() => { root.visible = true; onReady?.(); });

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
  };
}

// Ինչ է անում այս ֆայլը. 3D սպասքի դիտիչը (three.js). կառուցում է ամեն առարկան լուսանկարներից, պտույտ, կափարիչ, ծուխ. կանչում է gallery.tsx-ը։
