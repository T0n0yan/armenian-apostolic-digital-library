// Փայտե տանիքը ներսից՝ տախտակներ, ծպեղներ (ֆերմաներ), լամպեր և ջահեր։
import { steps } from "./kit.mjs";
import { EAST, PIN, POUT, roofAt, SIDE, SLOPE, WEST } from "./plan.mjs";

const PINE = [0.86, 0.5, 0.2], BEAM = [0.74, 0.43, 0.18], SHADE = [0.3, 0.14, 0.06], IRON = [0.09, 0.075, 0.065];
export const TIE = 8.9;
/** Ջահերը՝ [z, օղակի բարձրություն, շառավիղ, լամպերի թիվ, վառվա՞ծ է]։ */
export const LAMPS = [[2.6, 6.55, 1.12, 16, true], [-3.7, 6.3, 0.74, 12, true], [9.1, 6.7, 0.42, 6, false]];

function truss(kit, z) {
  const o = { tint: BEAM, grain: "x", split: 1.1 }, y = TIE, top = (x) => roofAt(x) - 0.1;
  kit.box("wood", [-PIN + 0.004, PIN - 0.004], [y, y + 0.17], [z - 0.07, z + 0.07], o);
  for (const s of [-1, 1]) {
    // Պատի մոտ՝ սանդղակաձև հենակներ, ինչպես իսկականում
    for (const [long, down] of [[0.62, 0.11], [0.4, 0.22]]) kit.box("wood", s < 0 ? [-PIN, -PIN + long] : [PIN - long, PIN], [y - down, y - down + 0.12], [z - 0.07, z + 0.07], o);
    kit.beam("wood", [s * 0.04, top(0), z], [s * (PIN + 0.02), top(PIN), z], 0.12, 0.14, o);
    kit.beam("wood", [s * 0.05, y + 0.18, z], [s * 1.35, top(1.35) - 0.05, z], 0.1, 0.11, { tint: SHADE, grain: "x", split: 1.1 });
    // Կողային նավերի թեք գերանները
    kit.beam("wood", [s * POUT, roofAt(POUT) - 0.09, z], [s * SIDE, roofAt(SIDE) - 0.09, z], 0.12, 0.16, o);
  }
  kit.box("wood", [-0.07, 0.07], [y + 0.1, top(0)], [z - 0.06, z + 0.06], { tint: SHADE });
  kit.box("wood", [-0.95, 0.95], [y + 0.95, y + 1.06], [z - 0.05, z + 0.05], { tint: SHADE, grain: "x" });
}

export function roof(kit) {
  for (const s of [-1, 1]) for (const [a, b] of [[0, PIN], [POUT, SIDE]]) kit.patch("planks", 1, 1, (u, v) => { const x = s * (a + (b - a) * u); return [x, roofAt(x), EAST + (WEST - EAST) * v]; }, {
    tint: PINE, split: 0.6, toward: [-s * SLOPE, -1, 0], uv: (u, v) => [((a + (b - a) * u) * Math.hypot(1, SLOPE)) / 1.6, (v * (WEST - EAST)) / 1.6],
  });
  for (const z of steps(17, 10.1, EAST + 0.45)) truss(kit, z);
  for (const z of [5.2, 0.4, -2.45]) { // ցերեկային լույսի լամպեր՝ գերաններից կախված
    kit.box("plain", [-0.75, 0.75], [TIE - 0.1, TIE - 0.03], [z - 0.16, z + 0.16], { tint: [0.75, 0.75, 0.72] });
    for (const k of [-0.09, 0, 0.09]) kit.box("glow", [-0.7, 0.7], [TIE - 0.135, TIE - 0.1], [z + k - 0.015, z + k + 0.015], { tint: [1, 0.95, 0.8], seen: false });
  }
}

/** Դարբնած ջահ՝ լամպերի օղակ, շառավիղներ, գանգուրներ և կոնաձև զամբյուղ ներքևում։ Վերադարձնում է լամպերի տեղերը։ */
function chandelier(kit, [z, y, r, n, lit]) {
  const o = { tint: IRON }, on = (a, rad, h) => [rad * Math.cos(a), h, z + rad * Math.sin(a)], ring = (rad, h, thick) => kit.tube("plain", steps(17, 0, Math.PI * 2).slice(0, 16).map((a) => on(a, rad, h)), thick, o, 28, 4, true);
  kit.box("plain", [-0.012, 0.012], [y + 0.55, TIE], [z - 0.012, z + 0.012], o);
  ring(r * 0.93, y - 0.12, 0.016); ring(r * 0.55, y - 0.05, 0.014); ring(r * 0.42, y - 0.62, 0.014); ring(r * 0.22, y - 0.98, 0.012);
  const bulbs = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    kit.beam("plain", on(a, 0.03, y + 0.5), on(a, r * 0.93, y - 0.12), 0.014, 0.014, o);
    kit.tube("plain", [on(a, r * 0.93, y - 0.12), on(a, r * 1.05, y - 0.1), on(a, r, y)], 0.01, o, 4, 4);
    if (i % 2 === 0) {
      kit.tube("plain", [on(a, r * 0.93, y - 0.12), on(a + 0.12, r * 0.72, y - 0.42), on(a, r * 0.42, y - 0.62), on(a - 0.2, r * 0.36, y - 0.85), on(a, r * 0.22, y - 0.98), on(a, 0.02, y - 1.12)], 0.011, o, 14, 4);
      const c = on(a + Math.PI / n, r * 0.7, y - 0.24); // գանգուրը
      kit.tube("plain", steps(8, 0, 5.2).map((t) => { const q = 0.03 + 0.022 * t; return [c[0] + q * Math.cos(t) * Math.cos(a), c[1] + q * Math.sin(t), c[2] + q * Math.cos(t) * Math.sin(a)]; }), 0.009, o, 12, 3);
    }
    kit.rod("plain", 0.02, 0.07, { tint: [0.8, 0.75, 0.6], at: on(a, r, y) }, 5);
    kit.ball(lit ? "glow" : "plain", 0.036, { tint: lit ? [1, 0.93, 0.75] : [0.4, 0.38, 0.34], at: on(a, r, y + 0.1), seen: false }, 6);
    if (lit) bulbs.push(on(a, r, y + 0.1));
  }
  return bulbs;
}
export const chandeliers = (kit) => LAMPS.flatMap((lamp) => chandelier(kit, lamp));

// Ինչ է անում այս ֆայլը. կառուցում է ներսի փայտե առաստաղը և ջահերը. կանչում է build.mjs-ը։
