// Փայտե պտտվող աստիճանը՝ հյուսիս-արևմտյան անկյունից դեպի վերնատուն։
import { Vector3 } from "three";
import { GALLERY } from "./plan.mjs";

const WOOD = [0.5, 0.2, 0.07], RAILS = [0.46, 0.18, 0.065], N = 18, HALF = 0.46;
const LINE = [1.1, (Math.PI / 2) * 1.55, 0.45], LONG = LINE[0] + LINE[1] + LINE[2];

/** Աստիճանի մեջտեղի գիծը. սկիզբը հյուսիսային պատի մոտ է, հետո թեքվում է դեպի վերնատան դռնակը։ `t`՝ 0–1, `side`՝ −1 ներսի կողմը, 1 դրսինը։ */
function on(t, side = 0) {
  const d = t * LONG, [cx, cz, r] = [-4.15, 7.85, 1.55], k = side * HALF;
  if (d < LINE[0]) return [cx - r - k, cz - LINE[0] + d];
  if (d < LINE[0] + LINE[1]) { const a = (d - LINE[0]) / r; return [cx - (r + k) * Math.cos(a), cz + (r + k) * Math.sin(a)]; }
  return [cx + d - LINE[0] - LINE[1], cz + r + k];
}

export function stairs(kit) {
  const rise = GALLERY / N, up = [0, 1, 0];
  for (let i = 0; i < N; i++) {
    const [t0, t1] = [i / N, (i + 1) / N], y = rise * (i + 1);
    kit.patch("wood", 2, 2, (u, v) => { const [x, z] = on(t0 - 0.006 + (t1 - t0 + 0.006) * v, 2 * u - 1); return [x, y, z]; }, { tint: WOOD, toward: up });
    const [ax, az] = on(t0), [bx, bz] = on(t1);
    kit.patch("wood", 2, 1, (u, v) => { const [x, z] = on(t0, 2 * u - 1); return [x, y - rise * (1 - v), z]; }, { tint: WOOD.map((c) => c * 0.85), toward: [ax - bx, 0, az - bz], grain: "x" });
  }
  for (const side of [-1, 1]) {
    // Կողի լայն տախտակը, ճաղերը և բռնակը
    const center = new Vector3(-4.15, 0, 7.85);
    for (const out of [-1, 1]) kit.patch("wood", 26, 1, (u, v) => { const [x, z] = on(u, side * 1.04 + out * 0.035); return [x, Math.max(0, GALLERY * u - 0.24) + v * (GALLERY * u + 0.2 - Math.max(0, GALLERY * u - 0.24)), z]; }, { tint: WOOD, toward: ([x, , z]) => { const d = new Vector3(x, 0, z).sub(center); return [out * d.x, 0, out * d.z]; }, grain: "z" });
    for (let i = 0; i < N; i++) { const [x, z] = on((i + 0.5) / N, side), y = rise * (i + 1); kit.lathe("plain", [[0.022, 0], [0.022, 0.1], [0.014, 0.14], [0.026, 0.3], [0.014, 0.5], [0.022, 0.6], [0.016, 0.82]], 6, { tint: RAILS, at: [x, y - 0.02, z] }); }
    kit.tube("plain", Array.from({ length: 15 }, (_, i) => { const [x, z] = on(i / 14, side); return [x, (GALLERY * i) / 14 + 0.92, z]; }), 0.034, { tint: RAILS }, 26, 5);
    const [x, z] = on(0, side); kit.box("wood", [x - 0.045, x + 0.045], [0, 1.02], [z - 0.045, z + 0.045], { tint: RAILS });
  }
  // Տակի կողմը և կախված արծաթագույն կտորը
  kit.patch("wood", 24, 1, (u, v) => { const [x, z] = on(u, 2 * v - 1); return [x, Math.max(0.02, GALLERY * u - 0.22), z]; }, { tint: WOOD.map((c) => c * 0.6), toward: [0, -1, 0] });
  kit.patch("plain", 60, 4, (u, v) => { const t = 0.3 + 0.7 * u, [x, z] = on(t, -1 + 0.1 * Math.sin(u * 62)); return [x, 0.02 + (GALLERY * t - 0.26) * v, z]; }, { tint: [0.62, 0.52, 0.5], toward: ([x, , z]) => [-4.15 - x, 0, 7.4 - z] });
}

// Ինչ է անում այս ֆայլը. կառուցում է վերնատան աստիճանը. կանչում է build.mjs-ը։
