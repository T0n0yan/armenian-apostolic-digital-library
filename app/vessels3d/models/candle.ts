import { BufferAttribute, CanvasTexture, CircleGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, Vector2, Vector3, type Texture } from "three";
import type { Bench } from "./bench";
import { addFlame } from "./flame";
import { latheGeometry } from "./lathe-geometry";
import type { Lathe } from "./types";

/** Աշտանակը լուսանկարից նեղ է (նրբագեղ), մոմը՝ նրանից էլ փոքր (տիրոջ խնդրանք, 2026-12-24)։ */
export const SLIM = 0.78;
const CANDLE = 0.66;

/** Աշտանակի մոմը՝ նույն լուսանկարից, պտտման մարմին, բաժակի հատակին կանգնած. բոցը՝ flame.ts-ում։ */
export function addCandle(bench: Bench, data: Lathe, texture: Texture, scale: number, bottom: number, maxR: number) {
  const { root, disposables, photoMaterial, fit } = bench;
  if (!data.candle || !data.flame || !data.wick) return;
  const waxMaterial = photoMaterial(texture, { metalness: 0, roughness: 0.55, envMapIntensity: 0.35, bumpScale: 0.6, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.05, color: 0xe8d2a8 });
  const wax = new Mesh(latheGeometry(data.candle, data.axis, data.w, data.h, scale, bottom, 96, undefined, false, true), waxMaterial);
  disposables.push(wax.geometry);
  const yOf = (y: number) => (bottom - y) * scale;
  const stand = new Group(), candle = new Group();
  stand.scale.set(SLIM, 1, SLIM);
  const seat = yOf(data.socket?.[0] ?? data.candle[data.candle.length - 1][0]);
  candle.scale.setScalar(CANDLE); candle.position.y = seat * (1 - CANDLE);
  candle.add(wax);
  root.add(stand, candle);
  const waxTop = seat + (yOf(data.candle[0][0]) - seat) * CANDLE;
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
    stand.add(floor);
    // Մոմի ներքևի մասը՝ եզրից մինչև հատակ (նույն մոմի գույնը, առանց բաժակի ուլունքների)
    const last = data.candle[data.candle.length - 1];
    const lower = latheGeometry([[last[0] - 2, last[1]], [last[0] - 1.9, last[1]], [data.socket[0] - 0.1, last[1]], [data.socket[0], last[1]]], data.axis, data.w, data.h, scale, bottom, 96);
    const luv = lower.attributes.uv as BufferAttribute;
    const vRow = last[0] - 4; // մոմի ամենաներքևի (ուլունքներից վեր) տողի գույնը
    for (let i = 0; i < luv.count; i++) luv.setY(i, 1 - vRow / data.h);
    const stub = new Mesh(lower, waxMaterial);
    disposables.push(lower);
    candle.add(stub);
  }
  // Ափսեի ներսը՝ գոգավոր, հարթ արույր՝ շրջանաձև «խոզանակված» նախշով (լուսանկարի ձգված էլիպսի փոխարեն)
  if (data.dish) {
    const lift = 2.5; // մի քիչ վեր/ներս, որ լուսանկարի մակերեսի հետ չխառնվի
    const pts = data.dish.map(([y, r]) => new Vector2(Math.max(0.0001, (r - lift)) * scale, yOf(y - lift)));
    const geometry = new LatheGeometry(pts, bench.segs(160));
    // վերևից հարթ uv (շրջանաձև նախշը՝ կենտրոնի շուրջ)
    const p = geometry.attributes.position as BufferAttribute, uv = geometry.attributes.uv as BufferAttribute;
    const R = Math.max(...data.dish.map((d) => d[1])) * scale;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * R), 0.5 + p.getZ(i) / (2 * R));
    geometry.computeVertexNormals();
    const brush = brushedTexture();
    const dish = new Mesh(geometry, brass({ roughnessMap: brush, bumpMap: brush, bumpScale: 0.35, side: DoubleSide }));
    disposables.push(geometry, brush);
    stand.add(dish);
  }
  const topY = addFlame(bench, waxTop, (data.wick[1] - data.wick[0]) * scale * 1.25, (data.flame[1] - data.flame[0]) * scale * 1.1);
  // Կադր՝ ամբողջը, բոցի ծայրը նույնպես
  bench.target = new Vector3(0, topY / 2, 0);
  bench.distance = fit(topY, maxR * SLIM * 2);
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

// Ինչ է անում այս ֆայլը. աշտանակի մոմը, պատրույգը և բոցը. կանչում է build.ts-ը։
