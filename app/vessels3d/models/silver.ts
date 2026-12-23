// Արծաթի տեսքը. ինչ է արտացոլում հղկված մետաղը և ինչ հետք ունի նրա վրա։
import { CanvasTexture, DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace } from "three";

const W = 512, H = 256;
/** Լուսավոր պատուհանները՝ [կենտրոն x, կենտրոն y, կիսալայնք, կիսաբարձրություն, ուժ], 0…1. ուժը 1-ից մեծ է, որ փայլը սպիտակ վառվի։ */
const LAMPS = [
  [0.13, 0.36, 0.045, 0.2, 4], [0.31, 0.42, 0.014, 0.24, 3], [0.5, 0.34, 0.05, 0.17, 3.4], [0.7, 0.42, 0.016, 0.24, 3], [0.88, 0.36, 0.04, 0.2, 3.8], [0.5, 0.02, 0.5, 0.07, 1.6],
  // Ներքևի արտացոլանքները՝ նավակի դեպի ցած նայող կողերի համար
  [0.05, 0.76, 0.03, 0.14, 1.5], [0.2, 0.74, 0.05, 0.13, 1.9], [0.38, 0.77, 0.025, 0.14, 1.4], [0.56, 0.74, 0.05, 0.13, 1.9], [0.74, 0.77, 0.025, 0.14, 1.5], [0.9, 0.74, 0.04, 0.13, 1.8],
] as const;

/** Լուսանկարչի ստուդիա՝ վառ պատուհաններ մուգ պատերի միջև. լույսի ու ստվերի այդ կտրուկ անցումից է աչքը մետաղը ճանաչում։ */
export function silverRoom() {
  const data = new Uint16Array(W * H * 4), one = DataUtils.toHalfFloat(1);
  const soft = (d: number, half: number, edge: number) => { const t = Math.min(1, Math.max(0, (half + edge - d) / (2 * edge))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) / W, y = (j + 0.5) / H; // y՝ 0 վերևում
    // Պատերը՝ վերևում բաց, հորիզոնի մոտ մուգ, հատակը՝ մեղմ լուսավոր
    let light = y < 0.55 ? 0.62 - 0.46 * soft(Math.abs(y - 0.55), 0.03, 0.16) : 0.16 + 0.12 * Math.min(1, (y - 0.55) / 0.3);
    for (const [cx, cy, w, h, power] of LAMPS) {
      const dx = Math.abs(x - cx);
      light += power * soft(Math.min(dx, 1 - dx), w, 0.014) * soft(Math.abs(y - cy), h, 0.04);
    }
    const at = ((H - 1 - j) * W + i) * 4;
    data[at] = DataUtils.toHalfFloat(light); data[at + 1] = DataUtils.toHalfFloat(light * 0.985); data[at + 2] = DataUtils.toHalfFloat(light * 0.95); data[at + 3] = one;
  }
  const map = new DataTexture(data, W, H, RGBAFormat, HalfFloatType, EquirectangularReflectionMapping);
  map.minFilter = map.magFilter = LinearFilter; map.wrapS = RepeatWrapping; map.colorSpace = LinearSRGBColorSpace; map.needsUpdate = true;
  return map;
}

/** Խոզանակով հղկված մետաղի բարակ գծիկները (փարչի պես)՝ նավակի երկայնքով։ */
export function brushed() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const ctx = c.getContext("2d")!; ctx.fillStyle = "#e9e9e9"; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const g = Math.random() < 0.5 ? 255 : 196, x = Math.random() * 512, y = Math.random() * 512, w = 40 + Math.random() * 200;
    ctx.fillStyle = `rgba(${g},${g},${g},${0.06 + Math.random() * 0.12})`; ctx.fillRect(x, y, w, 1); ctx.fillRect(x - 512, y, w, 1);
  }
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.wrapS = map.wrapT = RepeatWrapping; map.repeat.set(4, 2); map.anisotropy = 8;
  return map;
}

// Ինչ է անում այս ֆայլը. արծաթի արտացոլանքն ու հղկման գծերը. կանչում են incense-boat.ts-ը (տապանակ) և lathe.ts-ը (փարչի կանթ)։
