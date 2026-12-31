// Ներսի «աղյուսները»՝ արկղ, պատ բացվածքներով, պտտվող ձև, խողովակ. ամեն ինչ հավաքվում է ըստ նյութի։
import { BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, Path, Shape, ShapeGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3 } from "three";

/** Հյուսվածքի մեկ կտորը մետրով, ըստ նյութի (նկարները՝ app/church3d/room/surfaces.ts)։ */
const TILE = { stone: 4.8, plain: 1.4, floor: 3.6, planks: 1.6, wood: 0.8, cloth: 0.5 };
const AXES = { x: 0, y: 1, z: 2 };

export class Kit {
  parts = new Map();

  /** `keep`՝ պահել ձևի ունեցած UV-ն, `project`՝ կետից UV (նկարների համար), այլապես հաշվում ենք ըստ պատի. `split`՝ ցանցի քայլը, որով կտրատվում է մակերեսը (լույսի նրբության համար)։ */
  add(mat, geometry, { tint = [1, 1, 1], grain = "y", keep = false, split = 0, at, turn = 0, seen = true, toward, project } = {}) {
    let flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (turn || at) flat = flat.clone().applyMatrix4(new Matrix4().makeRotationY(turn).setPosition(...(at ?? [0, 0, 0])));
    const p = flat.attributes.position, old = flat.attributes.uv;
    let list = [];
    for (let i = 0; i < p.count; i += 3) list.push([0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k), keep ? old.getX(i + k) : 0, keep ? old.getY(i + k) : 0]));
    // `toward`՝ ուր պիտի նայի երեսը (ուղղություն կամ կետի ֆունկցիա). հակառակ եռանկյունները շրջում ենք
    if (toward) for (const t of list) { const m = mid(mid(t[0], t[1]), t[2]), d = typeof toward === "function" ? toward(m) : toward; if (normalOf(t).dot(new Vector3(...d)) < 0) [t[1], t[2]] = [t[2], t[1]]; }
    if (split) list = list.flatMap((t) => divide(t, split));
    const size = TILE[mat] ?? 1, g = AXES[grain];
    const out = this.parts.get(mat) ?? fresh();
    this.parts.set(mat, out);
    for (const t of list) {
      const n = normalOf(t);
      if (n.lengthSq() < 1e-14) continue;
      const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], out3 = a.indexOf(Math.max(...a)), plane = [0, 1, 2].filter((k) => k !== out3);
      const v = plane.includes(g) ? g : plane.includes(1) ? 1 : 2, u = plane.find((k) => k !== v);
      for (const c of t) {
        out.pos.push(c[0], c[1], c[2]);
        out.uv.push(...(project ? project(c) : keep ? [c[3], c[4]] : [c[u] / size, c[v] / size]));
        out.tint.push(...tint);
      }
      out.seen.push(seen);
    }
    return this;
  }

  box(mat, x, y, z, options = {}) {
    const [[x0, x1], [y0, y1], [z0, z1]] = [x, y, z].map((s) => [...s].sort((a, b) => a - b));
    return this.add(mat, new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), options);
  }

  /** `y`-ից վերև եղածը տանել `up` հավաքածուի մեջ (եռանկյունները կտրվում են հենց այդ բարձրությամբ)։ */
  lift(y, up) {
    for (const [mat, part] of this.parts) {
      const low = fresh(), high = up.parts.get(mat) ?? fresh();
      part.seen.forEach((seen, i) => {
        const t = [0, 1, 2].map((k) => { const j = i * 3 + k; return [...part.pos.slice(j * 3, j * 3 + 3), ...part.uv.slice(j * 2, j * 2 + 2), ...part.tint.slice(j * 3, j * 3 + 3)]; });
        for (const p of slice(t, 1, y)) for (const n of p.slice(2).keys()) {
          const three = [p[0], p[n + 1], p[n + 2]], out = three.some((c) => c[1] > y + 1e-6) ? high : low;
          if (normalOf(three).lengthSq() < 1e-14) continue;
          for (const c of three) { out.pos.push(...c.slice(0, 3)); out.uv.push(c[3], c[4]); out.tint.push(...c.slice(5)); }
          out.seen.push(seen);
        }
      });
      this.parts.set(mat, low);
      if (high.seen.length) up.parts.set(mat, high);
    }
  }

  /** Ձող երկու կետի միջև՝ `w` լայնքով և `h` բարձրությամբ (գերան, բազրիք)։ */
  beam(mat, a, b, w, h, options = {}) {
    const from = new Vector3(...a), way = new Vector3(...b).sub(from), long = way.length();
    const z = way.normalize(), x = new Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    if (x.lengthSq() < 0.5) { x.set(1, 0, 0); y.copy(z).cross(x); }
    const g = new BoxGeometry(w, h, long).translate(0, 0, long / 2);
    return this.add(mat, g.applyMatrix4(new Matrix4().makeBasis(x, y, z).setPosition(from)), options);
  }

  // Կլոր ձևերը առանձին նյութ են («smooth»)՝ առանց նկարի. այդպես կետերը միանում են, և ֆայլը թեթև է
  /** Պտտված ձև՝ [շառավիղ, բարձրություն] կետերով (ճաղ, մոմակալ, ջահ)։ */
  lathe(mat, points, segs, options) { return this.add(bare(mat), new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), segs), options); }
  rod(mat, r, h, options, segs = 6) { return this.add(bare(mat), new CylinderGeometry(r, r, h, segs).translate(0, h / 2, 0), options); }
  ball(mat, r, options, segs = 8) { return this.add(bare(mat), new SphereGeometry(r, segs, Math.max(4, segs - 2)), options); }
  tube(mat, points, r, options, steps = points.length * 3, sides = 5, closed = false) {
    return this.add(bare(mat), new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed), steps, r, sides, closed), options);
  }

  /** Հարթ պատ. `shape`-ը (u, y)-ով է, `facing`՝ ուր է նայում («x+», «x-», «z+», «z-»), `at`՝ հարթության տեղը։ `deep`՝ հաստությունը (հետևի երեսը չկա, եթե `both` չէ), `reveal`՝ միայն բացվածքների կողերը (դրսի պատերի համար, որ դրսից չերևան)։ */
  wall(mat, shape, facing, at, { deep = 0, both = false, reveal = 0, ...options } = {}) {
    for (const hole of reveal ? shape.holes : []) {
      const edge = hole.getPoints(14), c = edge.reduce((s, p) => [s[0] + p.x / edge.length, s[1] + p.y / edge.length], [0, 0]), sign = facing[1] === "+" ? 1 : -1, x = facing[0] === "x", flip = facing === "x+" || facing === "z-" ? -1 : 1;
      const put = (u, y, d) => (x ? [at - sign * d, y, flip * u] : [flip * u, y, at - sign * d]);
      edge.forEach((p, i) => { const q = edge[(i + 1) % edge.length]; if (p.distanceTo(q) > 1e-6) this.patch(mat, 1, 1, (u, v) => put(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, reveal * v), { ...options, toward: (m) => put(c[0], c[1], 0).map((k, a) => (a === (x ? 0 : 2) ? 0 : k - m[a])) }); });
    }
    let g = deep ? new ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -deep) : new ShapeGeometry(shape, 14);
    if (deep && !both) g = withoutBack(g, -deep);
    const turn = { "z+": 0, "x+": Math.PI / 2, "z-": Math.PI, "x-": -Math.PI / 2 }[facing];
    return this.add(mat, g.applyMatrix4(new Matrix4().makeRotationY(turn)).translate(facing[0] === "x" ? at : 0, 0, facing[0] === "z" ? at : 0), options);
  }

  /** Ծռված մակերես՝ f(u, v) → [x, y, z], u և v՝ 0–1։ Երեսը նայում է du × dv ուղղությամբ։ */
  patch(mat, nu, nv, f, { uv, ...options } = {}) {
    const pos = [], uvs = [];
    const put = (u, v) => { pos.push(...f(u, v)); uvs.push(...(uv ? uv(u, v) : [u, v])); };
    for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
      const [a, b, c, d] = [i / nu, (i + 1) / nu, k / nv, (k + 1) / nv];
      put(a, c); put(b, c); put(b, d); put(a, c); put(b, d); put(a, d);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    return this.add(mat, g, { keep: Boolean(uv), ...options });
  }
}

const fresh = () => ({ pos: [], uv: [], tint: [], seen: [] });
const bare = (mat) => (mat === "plain" ? "smooth" : mat);
const v3 = (c) => new Vector3(c[0], c[1], c[2]);
const normalOf = (t) => v3(t[1]).sub(v3(t[0])).cross(v3(t[2]).sub(v3(t[0])));
const mid = (a, b) => a.map((x, i) => (x + b[i]) / 2);
/** Հանել այն եռանկյունները, որ ամբողջովին հետևի հարթության վրա են։ */
function withoutBack(g, z) {
  const p = g.attributes.position, keep = [];
  for (let i = 0; i < p.count; i += 3) if ([0, 1, 2].some((k) => Math.abs(p.getZ(i + k) - z) > 1e-6)) for (const k of [0, 1, 2]) keep.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(keep, 3));
}
/** Եռանկյունին կտրատել հավասար ցանցով (երեք առանցքով). հարևան եռանկյունները կտրվում են նույն կետերում, ճեղք չի մնում։ */
function divide(t, size) {
  let list = [t];
  for (const axis of [0, 1, 2]) {
    const all = t.map((c) => c[axis]), lo = Math.min(...all), hi = Math.max(...all);
    for (let k = Math.ceil(lo / size + 0.02); k * size < hi - 0.02 * size; k++) list = list.flatMap((p) => slice(p, axis, k * size));
  }
  return list.flatMap((p) => p.slice(2).map((c, i) => [p[0], p[i + 1], c]));
}
/** Ուռուցիկ բազմանկյունը հարթությամբ երկու մասի։ */
function slice(poly, axis, at) {
  const low = [], high = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], da = a[axis] - at, db = b[axis] - at;
    if (da <= 1e-7) low.push(a);
    if (da >= -1e-7) high.push(a);
    if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) { const c = a.map((x, k) => x + ((b[k] - x) * da) / (da - db)); low.push(c); high.push(c); }
  });
  return [low, high].filter((p) => p.length > 2);
}

export const rect = (x0, x1, y0, y1) => new Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => new Vector2(...p)));
export const poly = (...points) => new Shape(points.map((p) => new Vector2(...p)));
/** Կամարաձև բացվածք՝ կենտրոնը, ներքևը, լայնքը և մինչև կատարը բարձրությունը։ */
export function arch(cx, y0, w, h, Kind = Path) {
  const r = w / 2, p = new Kind();
  p.moveTo(cx - r, y0); p.lineTo(cx + r, y0); p.lineTo(cx + r, y0 + h - r); p.absarc(cx, y0 + h - r, r, 0, Math.PI, false); p.lineTo(cx - r, y0);
  return p;
}
/** Հավասար հեռու կետեր։ */
export const steps = (n, a, b) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));

// Ինչ է անում այս ֆայլը. ներսի մոդելի պարզ ձևերը. օգտագործում են shell.mjs-ը, roof.mjs-ը, altar.mjs-ը, chancel.mjs-ը, furniture.mjs-ը և stairs.mjs-ը։
