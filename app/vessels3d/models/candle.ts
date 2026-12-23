import { BufferAttribute, CanvasTexture, CircleGeometry, CylinderGeometry, LatheGeometry, PointLight, Vector2, DoubleSide, Mesh, MeshStandardMaterial,
  PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3, AdditiveBlending, MeshBasicMaterial, Sprite, SpriteMaterial, type Material, type Texture } from "three";
import type { Bench } from "./bench";
import { latheGeometry } from "./lathe-geometry";
import type { Lathe } from "./types";

/**
 * Աշտանակի մոմը (նույն լուսանկարից, պտտման մարմին) և վառվող բոցը. բոցը՝ նկարված տեքստուրա (միշտ դեմքով դեպի տեսախցիկ,
 * միայն ուղղահայաց առանցքով), թրթռում է, շուրջը՝ փափուկ լուսապսակ, տաք լույսը (PointLight) արտացոլվում է արույրի վրա։
 */
export function addCandle(bench: Bench, data: Lathe, texture: Texture, scale: number, bottom: number, maxR: number) {
  const { camera, root, disposables, tick, photoMaterial, fit } = bench;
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
  bench.target = new Vector3(0, topY / 2, 0);
  bench.distance = fit(topY, maxR * 2);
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

// Ինչ է անում այս ֆայլը. աշտանակի մոմը, պատրույգը և բոցը. կանչում է build.ts-ը։
