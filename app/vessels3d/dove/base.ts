import { Group, SphereGeometry, Vector3 } from "three";
import { lathe, feather, rope } from "./geometry";
import type { Kit } from "./kit";
import { SPHERE } from "./shape";
import { TAU, clamp01 } from "./util";

/** Հիմքը, ոտքը և գունդը։ */
export function addBase(kit: Kit) {
  const { model, add, beads, ring, polished, satin, dark, fili, leafMat, bandMat, filiMat, octagon, garnet } = kit;
  const base = new Group();
  model.add(base);
  // ութանկյուն տակդիր (8 հարթ նիստ)
  add(lathe([[0, 0], [15.6, 0], [15.6, 1.7], [15.1, 2.3], [13.6, 2.75], [0, 2.75]], 8, undefined, Math.PI / 8), octagon, base);
  add(rope(13.05, 0.6, 3.35, 140), satin, base);
  add(lathe([[13.3, 2.7], [13.4, 3.0], [12.9, 3.6], [12.85, 4.1], [12.6, 4.55]]), satin, base);
  // ֆիլիգրան (բաց նախշ) և նրա ետևում՝ մուգ միջուկ
  add(lathe([[12.6, 4.5], [11.2, 4.6], [10.6, 4.9], [10.4, 11.2], [11.3, 11.4]]), dark, base);
  fili.map.repeat.set(1, 1);
  add(lathe([[12.65, 4.45], [12.85, 6], [12.75, 8], [12.3, 9.9], [11.85, 11.05]], 192), filiMat, base);
  add(rope(11.95, 0.42, 11.15, 110), satin, base);
  // վերին գմբեթ
  const dome: number[][] = [];
  for (let i = 0; i <= 12; i++) { const t = (i / 12) * (Math.PI / 2); dome.push([5.9 + 5.9 * Math.cos(t), 11.35 + 3.7 * Math.sin(t)]); }
  add(lathe(dome), polished, base);
  // տերևների պսակ (ծայրերը ներքև)
  add(lathe([[6.9, 14.2], [6.6, 15.1], [5.6, 16], [4.6, 16.6], [4.2, 16.9]], 160, (a, _y, t) => 1 + 0.16 * (1 - t) * Math.pow(Math.max(0, Math.cos(a * 12)), 3)), satin, base);
  beads(base, polished, 0.33, ring(28, 4.35, 16.95));
  // ոտք (ստեղն) տերևներով, վերևում՝ օղակ
  const leaf = (a: number, y: number) => {
    const t = clamp01((y - 19.3) / 8.6), lobe = Math.max(0, Math.cos(a * 4)); // 8 տերև
    return 1 + 0.3 * Math.pow(lobe, 1.2 + 6 * t * t) * (1 - t * 0.5) * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05));
  };
  add(lathe([[3.4, 16.8], [2.5, 17.6], [2.2, 18.6], [2.5, 19.4], [3.2, 20.8], [3.6, 22.6], [3.6, 24.2], [3.2, 25.9], [2.6, 27.3], [2.25, 28.4], [2.2, 29.2]], 192, leaf), satin, base);
  // ականթի տերևներ՝ ոտքի շուրջը (4 մեծ, 4 փոքր՝ արանքներում), ծայրերը դուրս են ծռվում
  for (let i = 0; i < 8; i++) {
    const big = i % 2 === 0, phi = (i / 8) * TAU + Math.PI / 8;
    const H = big ? 9.2 : 6.4, bulge = big ? 1.7 : 1.1, half = big ? 0.48 : 0.36;
    const at = (s: number, a: number) => {
      const ang = phi + a * half;
      const r = 2.3 + bulge * Math.sin(Math.PI * Math.min(1, s * 1.05)) + 1.1 * s ** 4 - 0.35 * a * a;
      const y = 19.2 + H * s - 0.9 * s ** 4;
      return new Vector3(r * Math.cos(ang), y, -r * Math.sin(ang));
    };
    add(feather(at, () => new Vector3(Math.cos(phi), 0, -Math.sin(phi)), 0.22, 22, 14, 0.75), leafMat, base);
  }
  add(lathe([[2.3, 29.1], [3.3, 29.5], [4.5, 30.2], [4.85, 30.9], [4.6, 31.5], [3.9, 32], [3.4, 32.6]], 160, (a) => 1 + 0.04 * Math.pow(Math.abs(Math.cos(a * 8)), 3)), polished, base);
  beads(base, polished, 0.26, ring(26, 4.9, 30.9));
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) { // փոքր նռնաքարեր ոտքի տերևների մեջ
    const g = add(new SphereGeometry(0.55, 14, 10), garnet, base);
    g.position.set(4.3 * Math.cos(a + Math.PI / 4), 23.8, -4.3 * Math.sin(a + Math.PI / 4));
    g.scale.set(0.7, 1, 0.7);
  }
  // գունդ և զարդագոտի
  const sphere = add(new SphereGeometry(SPHERE.r, 96, 64), polished, base);
  sphere.position.y = SPHERE.y;
  const rs = (y: number) => Math.sqrt(Math.max(0, SPHERE.r ** 2 - (y - SPHERE.y) ** 2));
  const y0 = SPHERE.y - 2.9, y1 = SPHERE.y + 2.7;
  const bandProf: number[][] = [[rs(y0) - 0.2, y0]];
  for (let i = 0; i <= 10; i++) { const y = y0 + ((y1 - y0) * i) / 10; bandProf.push([rs(y) + 0.55, y]); }
  bandProf.push([rs(y1) - 0.2, y1]);
  add(lathe(bandProf, 256), bandMat, base);
  beads(base, polished, 0.3, ring(84, rs(y0) + 0.45, y0 + 0.05));
  beads(base, polished, 0.3, ring(84, rs(y1) + 0.45, y1 - 0.05));
}

// Ինչ է անում այս ֆայլը. հիմքը, ոտքը և գունդը. օգտագործում է aghavni.ts-ը։
