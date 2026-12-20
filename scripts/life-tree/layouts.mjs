// Կենաց ծառի դասավորությունները. v՝ հեռախոս (ուղղահայաց, 1-ը ներքևում), h՝ համակարգիչ (լայն սաղարթ, 2 շարք)։
// Ամեն ինչ 1000 միավոր լայնությամբ կադրում է։ Ամեն ճյուղ՝ առանձին մաս, իր շրջանակով (box) և օրորման կենտրոնով (pivot)։
import { Part, curl, flower, foliage, leaf, limb, trunk } from "./parts.mjs";

const W = 1000;

function roots(part, cx, y, spread) {
  [-1, -0.55, -0.15, 0.3, 0.7, 1].forEach((d, i) => {
    const end = [cx + d * spread, y + 34 + (i % 2) * 14];
    limb(part, [[cx + d * 30, y - 70], [cx + d * 50, y - 10], [cx + d * spread * 0.6, y + 20], end], 46 - Math.abs(d) * 14, 4);
  });
}

/** Հեռախոս. 8 ճյուղ ձախ-աջ հերթով, տակից վերև։ */
function vertical() {
  const H = 2040, cx = 500, boxW = 360, boxH = 206, step = 196;
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1, cy = H - 340 - i * step;
    const p = new Part(`b${i}`), sx = (k) => cx + side * k;
    // ճյուղը դուրս է գալիս բնից, անցնում շրջանակի տակով և ծայրը բարձրանում է նրա կողքից
    const ctrl = [[cx, cy + 172], [sx(160), cy + 142], [sx(330), cy + 130], [sx(462), cy + 34]];
    const twig = [[sx(150), cy + 146], [sx(210), cy + 190], [sx(270), cy + 226], [sx(350), cy + 244]];
    limb(p, twig, 15, 3);
    foliage(p, twig, { from: 0.35, count: 4, size: 38, seed: 11 + i, flowers: i % 2 });
    curl(p, twig[3], side > 0 ? 10 : 170, 15, side);
    limb(p, ctrl, 56, 8);
    foliage(p, ctrl, { from: 0.62, count: 3, size: 44, seed: 3 + i, flowers: 1 });
    parts.push({ index: i, part: p, pivot: [cx, cy + 172], box: { x: cx + side * 292 - boxW / 2, y: cy - boxH / 2, w: boxW, h: boxH } });
  }
  const crown = new Part("crown"), ct = H - 340 - 7 * step - 40;
  [[-1, 0.1], [1, 0.0], [-0.55, 0.55], [0.6, 0.6], [0.05, 1]].forEach(([d, s], i) => {
    const ctrl = [[cx + d * 14, ct + 120], [cx + d * 40, ct - 10], [cx + d * 160, ct - 60 - s * 70], [cx + d * 300, ct - 130 - s * 90]];
    limb(crown, ctrl, 38 - s * 10, 5);
    foliage(crown, ctrl, { from: 0.3, count: 5, size: 42, seed: 21 + i, flowers: 1 });
    curl(crown, ctrl[3], d > 0 ? -40 : 220, 14, d > 0 ? -1 : 1);
  });
  const stem = new Part("trunk");
  roots(stem, cx, H - 70, 260);
  trunk(stem, { cx, top: ct + 40, bottom: H - 60, w0: 168, w1: 84, pitch: 1.6 });
  return { name: "v", width: W, height: H, parts, crown, trunk: stem };
}

/** Համակարգիչ. լայն սաղարթ։ Վերևի շարքը (1–4)՝ ճյուղերը բարձրանում են մեջտեղով և տարածվում շարքերի միջև, ներքևինը (5–8)՝ բնի կողքերով։ */
function horizontal() {
  const H = 720, cx = 500, top = 430, boxW = 196, boxH = 124;
  const spots = [[130, 96], [370, 96], [630, 96], [870, 96], [150, 300], [365, 300], [635, 300], [850, 300]];
  const parts = spots.map(([bx, cy], i) => {
    const p = new Part(`b${i}`), side = bx > cx ? 1 : -1, upper = i < 4, foot = cy + boxH / 2;
    const ctrl = upper
      ? [[cx + side * 6, top], [cx + side * 10, 250], [cx + (bx - cx) * 0.55, 212], [bx, foot - 6]]
      : [[cx + side * 6, top], [cx + side * 60, top - 20], [bx - side * 40, foot + 40], [bx + side * 70, foot - 4]];
    limb(p, ctrl, upper ? 30 : 36, 9);
    const twig = upper
      ? [[cx + (bx - cx) * 0.7, 206], [bx + side * 90, 205], [bx + side * 118, 150], [bx + side * 124, 40]]
      : [[bx + side * 40, foot + 6], [bx + side * 100, foot - 6], [bx + side * 120, foot - 50], [bx + side * 130, foot - 110]];
    limb(p, twig, 11, 3);
    foliage(p, twig, { from: 0.3, count: 5, size: 28, seed: 5 + i, flowers: 1 });
    curl(p, twig[3], -90 + side * 30, 11, side > 0 ? -1 : 1);
    if (!upper) foliage(p, ctrl, { from: 0.35, count: 3, size: 28, seed: 31 + i, tip: false });
    return { index: i, part: p, pivot: [cx, top], box: { x: bx - boxW / 2, y: cy - boxH / 2, w: boxW, h: boxH } };
  });
  const crown = new Part("crown");
  [[-1, 0], [1, 1]].forEach(([d], i) => {
    const ctrl = [[cx, 215], [cx + d * 10, 150], [cx + d * 30, 90], [cx + d * 40, 20]];
    limb(crown, ctrl, 16, 4);
    foliage(crown, ctrl, { from: 0.3, count: 4, size: 26, seed: 41 + i, flowers: 1 });
  });
  const stem = new Part("trunk");
  roots(stem, cx, H - 40, 210);
  trunk(stem, { cx, top: top - 10, bottom: H - 30, w0: 128, w1: 86 });
  return { name: "h", width: W, height: H, parts, crown, trunk: stem };
}

export const LAYOUTS = [vertical(), horizontal()];

// Ինչ է անում այս ֆայլը. կենաց ծառի երկու դասավորությունը (հեռախոս/համակարգիչ)։ Կանչում է scripts/life-tree/build.mjs-ը։
