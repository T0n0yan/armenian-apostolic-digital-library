import { AdditiveBlending, CanvasTexture, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, type BufferAttribute, type Material } from "three";
import { handSpeed, springy } from "../motion";
import type { Bench } from "./bench";

const ROWS = 18;

/**
 * Վառվող բոց (պատրույգ, բոց, լուսապսակ, տաք լույս)։ Բոցը թեթև է. աշտանակը աջ շարժելիս ծայրը ձախ է թեքվում, կանգնելիս մի քիչ անցնում է մեջտեղը
 * և հանդարտվում, ինչպես իսկական մոմինը։ Հիմքը միշտ պատրույգի վրա է։ Վերադարձնում է բոցի ծայրի բարձրությունը։
 */
export function addFlame(bench: Bench, waxTop: number, wickLen: number, fh: number) {
  const { camera, root, disposables, tick } = bench;
  const own = <T extends { dispose: () => void }>(item: T) => { disposables.push(item); return item; };
  const wick = new Mesh(own(new CylinderGeometry(wickLen * 0.09, wickLen * 0.12, wickLen, 8)), own(new MeshStandardMaterial({ color: 0x1b130d, roughness: 0.9 })));
  wick.position.y = waxTop + wickLen * 0.35;
  wick.rotation.z = 0.08;
  const ember = new Mesh(own(new SphereGeometry(wickLen * 0.13, 10, 8)), own(new MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false })) as Material);
  ember.position.set(-wickLen * 0.05, waxTop + wickLen * 0.82, 0);
  // Բոց՝ նկարված կաթիլ, միշտ դեմքով դեպի դիտողը. ուղղահայաց շերտերը թեքվում են ամեն մեկն իր չափով
  const geometry = own(new PlaneGeometry(fh * 0.42, fh, 1, ROWS));
  geometry.translate(0, fh / 2, 0);
  const place = geometry.attributes.position as BufferAttribute;
  const rest = Float32Array.from(place.array);
  const flame = new Mesh(geometry, own(new MeshBasicMaterial({ map: own(flameCanvas()), transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide })));
  const base = waxTop + wickLen * 0.25;
  flame.position.y = base;
  flame.renderOrder = 2;
  flame.frustumCulled = false;
  const halo = new Sprite(own(new SpriteMaterial({ map: own(haloCanvas()), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, toneMapped: false })));
  halo.scale.setScalar(fh * 3.2);
  halo.renderOrder = 3;
  const light = new PointLight(0xffa04a, 0.9, 0, 2);
  root.add(wick, ember, flame, halo, light);

  // Թրթռոց՝ մի քանի անկանոն սինուսների գումար (կրկնվող ռիթմ չի զգացվում)
  const noise = (t: number, k: number) => Math.sin(t * 7.3 + k) * 0.5 + Math.sin(t * 13.1 + k * 2.1) * 0.3 + Math.sin(t * 23.7 + k * 0.7) * 0.2;
  const hand = handSpeed(bench), lean = springy(95, 7.5, 1.15), tall = springy(70, 9, 0.5);
  tick.push((t, dt) => {
    const calm = noise(t, 0), sway = noise(t * 0.55, 3);
    const { side, up } = hand(dt);
    // Հակառակ կողմ. արագ շարժելիս բոցը պառկում է և կարճանում
    const bend = lean(Math.max(-1.1, Math.min(1.1, -side * 0.42)), dt), stretch = tall(Math.max(-0.4, Math.min(0.4, -up * 0.2)), dt);
    const high = (1 + 0.07 * calm + stretch) * (1 - 0.2 * Math.min(1, Math.abs(bend))), wide = 1 - 0.05 * calm - 0.12 * Math.abs(bend);
    for (let i = 0; i < place.count; i++) {
      const v = rest[i * 3 + 1] / fh; // 0՝ հիմք, 1՝ ծայր
      const ripple = Math.sin(v * 5 - t * 11) * 0.018 * v * (1 + 2.4 * Math.abs(bend));
      place.setX(i, rest[i * 3] * wide + fh * (bend * 0.62 * v ** 1.6 + sway * 0.035 * v * v + ripple));
      place.setY(i, rest[i * 3 + 1] * high);
    }
    place.needsUpdate = true;
    // Միայն ուղղահայաց առանցքով դեպի տեսախցիկ
    const angle = Math.atan2(camera.position.x, camera.position.z), shift = fh * bend * 0.2;
    flame.rotation.y = angle;
    halo.position.set(Math.cos(angle) * shift, base + fh * 0.42 * high, -Math.sin(angle) * shift);
    halo.material.opacity = 0.5 + 0.08 * calm;
    light.position.copy(halo.position);
    light.intensity = 0.9 * (1 + 0.12 * calm + 0.08 * sway) * (1 - 0.25 * Math.abs(bend));
  });
  return base + fh;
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

// Ինչ է անում այս ֆայլը. մոմի բոցը՝ շարժմանը հակառակ թեքվող. կանչում է candle.ts-ը, իներցիան՝ ../motion.ts-ից։
