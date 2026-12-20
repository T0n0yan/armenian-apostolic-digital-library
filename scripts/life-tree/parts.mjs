// Կենաց ծառի մասերը SVG-ով. տերև, ծաղիկ, ոլորք, ճյուղ, հյուսված բուն։ Ամեն մաս հավաքում է իր կետերը, որ նկարը կտրվի ըստ չափի։
import { bez, braid, grain, offsets, sample, smoothPath, taper } from "./geometry.mjs";

export const C = {
  bark: "#9a6a3e", barkLight: "#c9995f", barkDark: "#5e3b1d", line: "#4a2c14", core: "#3f2612",
  leaf: "#7d9a55", leafLight: "#b2c784", leafDark: "#4f6a33", vein: "#e9efcf",
  petal: "#f7e6bf", petalEdge: "#d9b679", heart: "#cf8f34",
};

/** Մեկ մաս (առանձին նկար). els՝ SVG տարրեր, pts՝ սահմանները հաշվելու համար։ */
export class Part {
  constructor(name) { this.name = name; this.els = []; this.pts = []; }
  add(el, pts) { this.els.push(el); this.pts.push(...pts); return this; }
  box(pad = 6) {
    const xs = this.pts.map((p) => p[0]), ys = this.pts.map((p) => p[1]);
    const x = Math.floor(Math.min(...xs) - pad), y = Math.floor(Math.min(...ys) - pad);
    return { x, y, w: Math.ceil(Math.max(...xs) + pad) - x, h: Math.ceil(Math.max(...ys) + pad) - y };
  }
}

const f = (n) => Math.round(n * 10) / 10;
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Տերև (նշաձև, երկգույն, միջին երակով). angle՝ աստիճան, L՝ երկարություն։ */
export function leaf(part, [x, y], angle, L, tone = 0) {
  const W = L * 0.21, k = `translate(${f(x)} ${f(y)}) rotate(${f(angle)})`;
  const fill = tone > 0.5 ? C.leafLight : C.leaf;
  part.add(`<g transform="${k}"><path d="M0 0C${f(L * .28)} ${f(-W * 1.9)} ${f(L * .72)} ${f(-W * 1.7)} ${f(L)} 0C${f(L * .7)} ${f(W * 1.7)} ${f(L * .3)} ${f(W * 1.8)} 0 0Z" fill="${fill}" stroke="${C.leafDark}" stroke-width="1.1"/>`
    + `<path d="M0 0C${f(L * .3)} ${f(W * 1.75)} ${f(L * .7)} ${f(W * 1.65)} ${f(L)} 0C${f(L * .6)} ${f(W * .5)} ${f(L * .3)} ${f(W * .4)} 0 0Z" fill="${C.leafDark}" opacity=".28"/>`
    + `<path d="M${f(L * .06)} 0Q${f(L * .5)} ${f(-W * .25)} ${f(L * .92)} 0" fill="none" stroke="${C.vein}" stroke-width="1" opacity=".55"/></g>`,
  [[x - L, y - L], [x + L, y + L]]);
}

/** Հինգթերթ ծաղիկ։ */
export function flower(part, [x, y], R, rot = 0) {
  const petals = [0, 1, 2, 3, 4].map((i) => `<ellipse cx="0" cy="${f(-R * .55)}" rx="${f(R * .42)}" ry="${f(R * .55)}" transform="rotate(${i * 72})"/>`).join("");
  part.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><g fill="${C.petal}" stroke="${C.petalEdge}" stroke-width="1">${petals}</g>`
    + `<circle r="${f(R * .26)}" fill="${C.heart}"/><circle r="${f(R * .1)}" cx="${f(-R * .07)}" cy="${f(-R * .07)}" fill="#f3d28a"/></g>`, [[x - R, y - R], [x + R, y + R]]);
}

/** Ոլորք (փոքր պարույր՝ ճյուղի ծայրին)։ dir՝ ±1 ուղղություն։ */
export function curl(part, [x, y], angle, size, dir = 1) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, a = (angle * Math.PI) / 180 + dir * t * Math.PI * 2.6, rr = size * (1 - t * 0.82);
    pts.push([x + Math.cos((angle * Math.PI) / 180) * size * t * 1.6 + Math.cos(a + dir * Math.PI / 2) * rr * t, y + Math.sin((angle * Math.PI) / 180) * size * t * 1.6 + Math.sin(a + dir * Math.PI / 2) * rr * t]);
  }
  part.add(`<path d="${smoothPath(pts)}" fill="none" stroke="${C.bark}" stroke-width="2.2" stroke-linecap="round"/>`, pts);
}

/** Նեղացող փայտե ձող (ճյուղ կամ արմատ)՝ լույսով և կեղևի գծերով։ */
export function limb(part, ctrl, w0, w1) {
  const pts = sample(ctrl, 48);
  const edge = offsets(pts, (t) => w0 + (w1 - w0) * Math.pow(t, 0.8));
  part.add(`<path d="${taper(pts, w0, w1)}" fill="${C.bark}" stroke="${C.line}" stroke-width="1.6" stroke-linejoin="round"/>`, [...edge.left, ...edge.right]);
  const [light, ...lines] = grain(pts, w0, w1, [0.45, -0.2, 0.15, -0.55]);
  part.add(`<path d="${light}" fill="none" stroke="${C.barkLight}" stroke-width="${f(Math.max(w0 * 0.14, 1.2))}" stroke-linecap="round" opacity=".7"/>`, []);
  lines.forEach((d) => part.add(`<path d="${d}" fill="none" stroke="${C.barkDark}" stroke-width="1" stroke-dasharray="18 7 30 9" opacity=".45"/>`, []));
  return pts;
}

/** Տերևների շարք ճյուղի երկայնքով և ծայրին փունջ։ */
export function foliage(part, ctrl, { from = 0.4, count = 6, size = 34, seed = 7, tip = true, flowers = 1 }) {
  const rand = rnd(seed);
  for (let i = 0; i < count; i++) {
    const t = from + ((1 - from) * (i + 0.5)) / count, [x, y] = bez(ctrl, t), [x2, y2] = bez(ctrl, Math.min(t + 0.02, 1));
    const dir = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI, side = i % 2 ? 1 : -1;
    leaf(part, [x, y], dir + side * (38 + rand() * 18), size * (0.75 + t * 0.35), rand());
  }
  if (!tip) return;
  const [x, y] = bez(ctrl, 1), [x0, y0] = bez(ctrl, 0.97), dir = (Math.atan2(y - y0, x - x0) * 180) / Math.PI;
  [-32, 0, 30].forEach((d, i) => leaf(part, [x, y], dir + d, size * (i === 1 ? 1.15 : 0.95), rand()));
  for (let i = 0; i < flowers; i++) {
    const t = 0.55 + rand() * 0.3, [fx, fy] = bez(ctrl, t);
    flower(part, [fx + (rand() - 0.5) * 18, fy - 14 - rand() * 8], size * 0.36, rand() * 70);
  }
}

/** Հյուսված բուն՝ մուգ միջուկով, 3 թելով (հետևից առաջ) և լույսով։ */
export function trunk(part, { cx, top, bottom, w0, w1, pitch = 2 }) {
  const width = (t) => w0 + (w1 - w0) * t;
  const core = sample([[cx, bottom], [cx, bottom + (top - bottom) * 0.3], [cx, bottom + (top - bottom) * 0.7], [cx, top]], 30);
  part.add(`<path d="${taper(core, w0 * 1.05, w1 * 0.9)}" fill="${C.core}"/>`, offsets(core, (t) => width(t) * 1.05).left);
  const chunks = braid({ cx, top, bottom, width: (t) => width(t) * 0.3, turns: Math.abs(bottom - top) / (w0 * pitch) });
  chunks.forEach(({ pts, rank }, n) => {
    // թելի կտորը գրվում է մեկ անգամ (defs), իսկ եզրը, գույնը և լույսը՝ <use>-ով
    const thin = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
    const d = smoothPath(thin.map((p) => [p.x, p.y])), sw = width(pts[0].t) * 0.42, id = `${part.name}${n}`;
    part.add(`<defs><path id="${id}" d="${d}" fill="none"/></defs><use href="#${id}" stroke="${C.line}" stroke-width="${f(sw + 3)}"/>`
      + `<use href="#${id}" stroke="${rank === 2 ? C.barkLight : rank === 1 ? C.bark : C.barkDark}" stroke-width="${f(sw)}"/>`
      + `<use href="#${id}" stroke="#e3bd86" stroke-width="${f(sw * 0.18)}" opacity="${rank === 2 ? 0.55 : 0.25}" transform="translate(${f(-sw * 0.2)} 0)"/>`,
    pts.map((p) => [p.x - sw, p.y]).concat(pts.map((p) => [p.x + sw, p.y])));
  });
}

// Ինչ է անում այս ֆայլը. կենաց ծառի նկարչական մասերը (տերև, ծաղիկ, ոլորք, ճյուղ, բուն)։ Կանչում է scripts/life-tree/build.mjs-ը։
