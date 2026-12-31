// Ներսի լույսի հաշվարկը նախապես՝ պատուհաններ, ջահեր, մոմեր, ստվերներ և երկու անդրադարձ պատերից։ Արդյունքը գագաթների գույներն են։
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { createBvh } from "./bvh.mjs";

/** Հյուսվածքների միջին գույնը (գծային), որ անդրադարձը ճիշտ գույն ունենա։ */
const ALBEDO = { stone: [0.3, 0.19, 0.15], floor: [0.55, 0.47, 0.37], planks: [0.75, 0.68, 0.6], wood: [0.75, 0.66, 0.55], cloth: [0.5, 0.55, 0.7], "rug-red": [0.35, 0.06, 0.07], "rug-runner": [0.35, 0.06, 0.07], "rug-navy": [0.12, 0.05, 0.09], "rug-light": [0.5, 0.3, 0.27], curtain: [0.15, 0.03, 0.05] };
/** `QUICK=1`՝ արագ փորձ, կոպիտ լույսով։ */
const QUICK = Boolean(process.env.QUICK), RAYS = QUICK ? 16 : 96, BOUNCES = QUICK ? 1 : 2;

/** Ուղղությունները կիսագնդում՝ կոսինուսով, բոլոր կետերի համար նույնը (հարևան կետերը հարթ են անցնում)։ */
const HEMI = Array.from({ length: RAYS }, (_, i) => { const u = (i + 0.5) / RAYS, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });

/** Մեկ մասը. `mode`՝ «direct» (ուղիղ լույս) կամ «gather» (անդրադարձ `light`-ից)։ */
function work({ tri, spots, corner, color, lights }, cast, mode, light, [from, to]) {
  const out = new Float32Array((to - from) * 3);
  for (let i = from; i < to; i++) {
    const [px, py, pz, nx, ny, nz] = spots.subarray(i * 6, i * 6 + 6), o = (i - from) * 3;
    if (mode === "direct") {
      for (const { at, rgb, normal, wide = 0 } of lights) {
        let dx = at[0] - px, dy = at[1] - py, dz = at[2] - pz;
        const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d;
        const face = nx * dx + ny * dy + nz * dz, back = normal ? -(normal[0] * dx + normal[1] * dy + normal[2] * dz) : 1;
        if (face <= 0 || back <= 0) continue;
        const k = (face * back) / (d2 + wide);
        if (k * Math.max(...rgb) < 2e-4 || cast(px, py, pz, dx, dy, dz, d - 0.06, true) >= 0) continue;
        for (let c = 0; c < 3; c++) out[o + c] += rgb[c] * k;
      }
      continue;
    }
    const s = nz < 0 ? -1 : 1, a = -1 / (s + nz), b = nx * ny * a, t = [1 + s * nx * nx * a, s * b, -s * nx], w = [b, s + ny * ny * a, -ny];
    for (const [hx, hy, hz] of HEMI) {
      const dx = t[0] * hx + w[0] * hy + nx * hz, dy = t[1] * hx + w[1] * hy + ny * hz, dz = t[2] * hx + w[2] * hy + nz * hz, hit = cast(px, py, pz, dx, dy, dz, 60, false);
      if (hit < 0) continue;
      const k = hit * 9, ux = tri[k + 3] - tri[k], uy = tri[k + 4] - tri[k + 1], uz = tri[k + 5] - tri[k + 2], vx = tri[k + 6] - tri[k], vy = tri[k + 7] - tri[k + 1], vz = tri[k + 8] - tri[k + 2];
      if ((uy * vz - uz * vy) * dx + (uz * vx - ux * vz) * dy + (ux * vy - uy * vx) * dz > 0) continue; // հետևի երեսը մութ է
      for (let c = 0; c < 3; c++) out[o + c] += (color[hit * 3 + c] * (light[corner[hit * 3] * 3 + c] + light[corner[hit * 3 + 1] * 3 + c] + light[corner[hit * 3 + 2] * 3 + c])) / 3 / RAYS;
    }
  }
  return out;
}

if (!isMainThread) {
  const cast = createBvh(workerData.tri);
  parentPort.on("message", ({ mode, light, range }) => { const out = work(workerData, cast, mode, light, range); parentPort.postMessage(out, [out.buffer]); });
}

const key = (...n) => n.map((v) => Math.round(v * 500)).join();

/** Բոլոր մասերի համար՝ լույսը ամեն գագաթին (RGB)։ */
export async function bake(kits, lights) {
  const tris = [], color = [], lists = [];
  for (const kit of kits) for (const [mat, part] of kit.parts) {
    const normal = [], n = part.pos.length / 9, avg = ALBEDO[mat] ?? (mat.startsWith("pic") ? [0.25, 0.22, 0.2] : [0.9, 0.9, 0.9]);
    for (let i = 0; i < n; i++) {
      const p = part.pos.slice(i * 9, i * 9 + 9), u = [3, 4, 5].map((k) => p[k] - p[k - 3]), v = [6, 7, 8].map((k) => p[k] - p[k - 6]);
      const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c);
      normal.push(c.map((x) => x / l));
      if (part.seen[i]) { tris.push(p); color.push(...avg.map((x, k) => Math.min(0.9, x * part.tint[i * 9 + k]))); }
    }
    lists.push({ mat, part, normal, solid: part.seen });
  }
  // Կլոր ձևերին՝ հարթեցված ուղղություն, սուր անկյուններին՝ իրենցը
  const spots = [], known = new Map(), corner = [];
  for (const list of lists) {
    const near = new Map(); list.index = [];
    list.normal.forEach((n, i) => { for (let k = 0; k < 3; k++) { const id = key(...list.part.pos.slice(i * 9 + k * 3, i * 9 + k * 3 + 3)); near.set(id, [...(near.get(id) ?? []), n]); } });
    list.normal.forEach((n, i) => {
      const p = list.part.pos.slice(i * 9, i * 9 + 9), c = [0, 1, 2].map((k) => (p[k] + p[k + 3] + p[k + 6]) / 3);
      for (let k = 0; k < 3; k++) {
        const at = p.slice(k * 3, k * 3 + 3), sum = [0, 0, 0];
        for (const m of near.get(key(...at))) if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > (list.mat === "smooth" ? 0.3 : 0.72)) m.forEach((x, a) => { sum[a] += x; });
        const l = Math.hypot(...sum), s = sum.map((x) => x / l), id = key(...at, ...s.map((x) => x / 25), list.mat === "glow" ? 1 : 0);
        if (!known.has(id)) { known.set(id, spots.length / 6); const d = Math.hypot(...c.map((x, a) => x - at[a])), go = Math.min(0.5, 0.03 / d); spots.push(...at.map((x, a) => x + (c[a] - x) * go + s[a] * 0.012), ...s); }
        list.index.push(known.get(id));
        if (list.solid[i]) corner.push(known.get(id));
      }
    });
  }
  const shared = (T, data) => { const a = new T(new SharedArrayBuffer(data.length * T.BYTES_PER_ELEMENT)); a.set(data); return a; };
  const data = { tri: shared(Float32Array, tris.flat()), spots: shared(Float32Array, spots), corner: shared(Uint32Array, corner), color: shared(Float32Array, color), lights }, count = spots.length / 6;
  const crew = Array.from({ length: availableParallelism() }, () => new Worker(new URL(import.meta.url), { workerData: data }));
  const run = async (mode, light) => {
    const chunk = 2000, out = new Float32Array(new SharedArrayBuffer(count * 12)); let next = 0;
    await Promise.all(crew.map(async (worker) => { while (next < count) { const range = [next, Math.min(count, next + chunk)]; next += chunk; worker.postMessage({ mode, light, range }); out.set(await new Promise((done, fail) => { worker.once("message", done); worker.once("error", fail); }), range[0] * 3); worker.removeAllListeners("error"); } }));
    return out;
  };
  const total = await run("direct");
  let last = total.slice();
  for (let i = 0; i < BOUNCES; i++) { const send = new Float32Array(new SharedArrayBuffer(last.length * 4)); send.set(last); last = await run("gather", send); last.forEach((x, k) => { total[k] += x; }); }
  for (const worker of crew) await worker.terminate();
  if (QUICK) console.log(lists.map(({ mat, solid }) => `${mat} ${solid.length}`).join(", "));
  console.log(`եռանկյուն ${tris.length}, կետ ${count}`);
  return lists.map(({ index }) => index.flatMap((i) => [total[i * 3], total[i * 3 + 1], total[i * 3 + 2]]));
}

// Ինչ է անում այս ֆայլը. հաշվում է ներսի լույսը (բոլոր պրոցեսորներով). կանչում է build.mjs-ը։
