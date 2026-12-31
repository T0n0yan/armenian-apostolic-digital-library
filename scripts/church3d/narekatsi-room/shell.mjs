// Պատերը, սյուները, կամարները, հատակը, պատուհաններն ու դռները։
import { Shape, Vector2 } from "three";
import { arch, poly, rect } from "./kit.mjs";
import { APSE_R, APSE_Z, ARCH_R, BEMA, CHANCEL, DOOR_Z, EAST, GALLERY, NORTH, PIERS, PIN, POUT, PZ, RAIL_Z, roofAt, SIDE, SILL, SOUTH, SPRING, TALL, WEST, WIN } from "./plan.mjs";

const ORANGE = [0.27, 0.1, 0.06], DARK = [0.105, 0.078, 0.067], BASALT = [0.085, 0.09, 0.1], BROWN = [0.2, 0.1, 0.05];
const TOP = 9.4, S = { split: 0.65 };

/** Կամարի քարերը՝ նարնջագույն և մուգ հերթով. `along`՝ կամարը ո՛ր առանցքով է։ */
function voussoirs(kit, along, center, r, from, to) {
  const n = 17, w = 0.36, lip = 0.015;
  const at = (a, rad, side) => { const u = center + rad * Math.cos(a), y = SPRING + rad * Math.sin(a); return along === "z" ? [side, y, u] : [u, y, side]; };
  for (let i = 0; i < n; i++) {
    const a0 = (Math.PI * i) / n, a1 = (Math.PI * (i + 1)) / n, tint = i % 2 ? ORANGE : DARK, turn = (u) => a0 + (a1 - a0) * u;
    for (const [side, d] of [[from - lip, -1], [to + lip, 1]]) kit.patch("plain", 2, 1, (u, v) => at(turn(u), r - 0.01 + w * v, side), { tint, toward: along === "z" ? [d, 0, 0] : [0, 0, d] });
    kit.patch("plain", 2, 2, (u, v) => at(turn(u), r - 0.012, from - lip + (to - from + 2 * lip) * v), { tint, toward: ([x, y, z]) => [along === "z" ? 0 : center - x, SPRING - y, along === "z" ? center - z : 0] });
  }
}

function piers(kit) {
  for (const s of [-1, 1]) {
    const ends = [[PIERS[0] + PZ, WEST], ...PIERS.map((z, i) => [(PIERS[i + 1] ?? EAST - PZ) + PZ, z - PZ])].slice(1);
    // Նավի պատը սյուներով և կամարներով՝ մեկ ձևով. վերևը մտնում է տանիքի տախտակների մեջ
    const line = [[EAST, 0]], shape = new Shape();
    shape.moveTo(...line[0]);
    for (const [a, b] of [...ends].reverse()) { const r = (b - a) / 2; if (a > EAST) shape.lineTo(a, 0); shape.lineTo(a, SPRING); shape.absarc((a + b) / 2, SPRING, r, Math.PI, 0, true); shape.lineTo(b, 0); }
    shape.lineTo(WEST, 0); shape.lineTo(WEST, TOP); shape.lineTo(EAST, TOP);
    if (s < 0) shape.holes.push(arch(9.35, GALLERY + 0.02, 1.15, 2.3)); // աստիճանից դեպի վերնատուն
    // «x-»-ում u = z, «x+»-ում u = −z. ձևը կառուցված է z-ով, ուստի երկու կողմն էլ նայում են «x-»
    kit.wall("stone", shape, "x-", s < 0 ? -POUT : PIN, { deep: POUT - PIN, both: true, ...S });
    for (const [a, b] of ends) voussoirs(kit, "z", (a + b) / 2, (b - a) / 2, s < 0 ? -POUT : PIN, s < 0 ? -PIN : POUT);
    for (const z of [...PIERS, EAST]) {
      const z0 = z === EAST ? EAST : z - PZ, z1 = z + PZ;
      // Բարակ որմնասյունները՝ նավի և կողքի կողմից, խոյակը՝ սանդղակով, տակը՝ բազալտ
      for (const [x, out] of [[s * PIN, -s], [s * POUT, s]]) if (z !== EAST) kit.box("stone", [Math.min(x, x + out * 0.1), Math.max(x, x + out * 0.1)], [0, SPRING], [z - 0.26, z + 0.26], S);
      for (const [k, h] of [[0.08, 0], [0.13, 0.09], [0.19, 0.17]]) kit.box("plain", s < 0 ? [-POUT - k - 0.02, -PIN + k + 0.02] : [PIN - k - 0.02, POUT + k + 0.02], [SPRING - 0.27 + h, SPRING - 0.27 + h + 0.1], [z0 - (z === EAST ? 0 : k), z1 + k - (z === EAST ? 0.35 : 0)], { tint: [0.42, 0.15, 0.085] });
      if (z !== EAST) kit.box("plain", s < 0 ? [-POUT - 0.16, -PIN + 0.16] : [PIN - 0.16, POUT + 0.16], [0, 0.2], [z - PZ - 0.06, z + PZ + 0.06], { tint: BASALT });
    }
    // Կողային նավի լայնակի կամարները՝ սյունից պատ
    for (const z of PIERS) {
      const [a, b] = [POUT + 0.1, SIDE - 0.2], r = (b - a) / 2, c = s * (a + b) / 2, at = (x) => [s * x, 0];
      const q = new Shape(); const [l, h] = s > 0 ? [POUT, SIDE] : [-SIDE, -POUT];
      q.moveTo(l, SPRING); q.lineTo(c - r, SPRING); q.absarc(c, SPRING, r, Math.PI, 0, true); q.lineTo(h, SPRING); q.lineTo(h, roofAt(h) + 0.1); q.lineTo(l, roofAt(l) + 0.1);
      kit.wall("stone", q, "z+", z + 0.3, { deep: 0.6, both: true, ...S });
      voussoirs(kit, "x", c, r, z - 0.3, z + 0.3);
      kit.box("stone", [Math.min(at(SIDE)[0], at(SIDE - 0.2)[0]), Math.max(at(SIDE)[0], at(SIDE - 0.2)[0])], [0, SPRING], [z - 0.35, z + 0.35], S);
      kit.box("plain", s > 0 ? [SIDE - 0.3, SIDE] : [-SIDE, -SIDE + 0.3], [SPRING - 0.16, SPRING], [z - 0.42, z + 0.42], { tint: [0.2, 0.1, 0.07] });
    }
    // Վերնատան տակի պատը՝ սյունից արևմտյան պատ (սյունաշարի ձևի մեջ է), վրան՝ բազալտե եզր
    kit.box("plain", s < 0 ? [-PIN, -PIN + 0.06] : [PIN - 0.06, PIN], [0, 0.2], [PIERS[0] + PZ, WEST], { tint: BASALT });
  }
}

/** Պատուհան՝ խոր թեքված կողերով, սպիտակ շրջանակով և վառ ապակիով։ */
function pane(kit, facing, u, plane, w, h, sill, deep = 0.42) {
  const sign = facing[1] === "+" ? 1 : -1, back = plane - sign * deep, white = [0.9, 0.92, 0.95];
  const g = arch(u, sill, w - 0.02, h - 0.02, Shape);
  kit.wall("glass", g, facing, back + sign * 0.02, { split: 0.4, seen: false });
  const bar = (u0, u1, y0, y1) => kit.wall("plain", rect(u0, u1, y0, y1), facing, back + sign * 0.06, { deep: 0.04, tint: white });
  const r = w / 2, top = sill + h - r;
  bar(u - 0.03, u + 0.03, sill, top + (w > 0.7 ? 0 : r)); bar(u - r, u + r, top - 0.03, top + 0.03); bar(u - r, u + r, sill, sill + 0.05);
  for (const k of [-1, 1]) bar(u + k * r - 0.03, u + k * r + 0.03, sill, top);
}

function sides(kit) {
  for (const [s, zs] of [[-1, NORTH], [1, SOUTH]]) {
    const facing = s < 0 ? "x+" : "x-", u = (z) => (s < 0 ? -z : z), [a, b] = [u(EAST), u(WEST)].sort((p, q) => p - q);
    const shape = rect(a, b, 0, roofAt(SIDE) + 0.15);
    for (const z of zs) shape.holes.push(arch(u(z), SILL, WIN, TALL));
    if (s > 0) shape.holes.push(new Shape([[DOOR_Z - 0.95, 0.001], [DOOR_Z + 0.95, 0.001], [DOOR_Z + 0.95, 2.65], [DOOR_Z - 0.95, 2.65]].map((p) => new Vector2(...p))));
    kit.wall("stone", shape, facing, s * SIDE, { reveal: 0.45, ...S });
    for (const z of zs) pane(kit, facing, u(z), s * SIDE, WIN, TALL, SILL);
    for (const [z0, z1] of s > 0 ? [[EAST, DOOR_Z - 0.95], [DOOR_Z + 0.95, WEST]] : [[EAST, WEST]]) kit.box("plain", s > 0 ? [SIDE - 0.07, SIDE] : [-SIDE, -SIDE + 0.07], [0, 0.24], [z0, z1], { tint: BASALT });
  }
}

/** Երկփեղկ փայտե դուռ՝ երեքական խորը տախտակով։ */
function leaves(kit, facing, u, plane, w, h, tint, grip = true) {
  const sign = facing[1] === "+" ? 1 : -1;
  kit.wall("wood", rect(u - w / 2, u + w / 2, 0, h), facing, plane, { tint });
  for (const s of [-1, 1]) {
    const c = u + (s * w) / 4;
    for (const [y0, y1] of [[0.18, 0.36], [0.4, 0.62], [0.66, 0.94]]) {
      kit.wall("wood", rect(c - w * 0.17, c + w * 0.17, h * y0, h * y1), facing, plane + sign * 0.035, { deep: 0.035, tint: tint.map((c1) => c1 * 0.72) });
      kit.wall("wood", rect(c - w * 0.13, c + w * 0.13, h * (y0 + 0.025), h * (y1 - 0.025)), facing, plane + sign * 0.055, { deep: 0.03, tint: tint.map((c1) => c1 * 1.12) });
    }
    if (grip) kit.wall("plain", rect(u + s * 0.05 - 0.018, u + s * 0.05 + 0.018, h * 0.4, h * 0.56), facing, plane + sign * 0.07, { deep: 0.05, tint: [0.05, 0.05, 0.05] });
  }
  kit.wall("plain", rect(u - 0.012, u + 0.012, 0, h), facing, plane + sign * 0.006, { tint: [0.06, 0.04, 0.03] });
}

function ends(kit) {
  const west = poly([-SIDE, 0], [SIDE, 0], [SIDE, roofAt(SIDE) + 0.1], [0, roofAt(0) + 0.1], [-SIDE, roofAt(SIDE) + 0.1]);
  for (const x of [-5.15, 5.15]) west.holes.push(arch(x, 3.2, 0.62, 1.5));
  west.holes.push(rect(-1.1, 1.1, 0.001, 2.75));
  kit.wall("stone", west, "z-", WEST, { reveal: 0.45, ...S });
  for (const x of [-5.15, 5.15]) pane(kit, "z-", x, WEST, 0.62, 1.5, 3.2);
  leaves(kit, "z-", 0, WEST + 0.3, 2.2, 2.75, BROWN);
  leaves(kit, "x-", DOOR_Z, SIDE + 0.36, 1.9, 2.65, [0.5, 0.26, 0.12]);
  for (const [a, b] of [[-SIDE, -1.1], [1.1, SIDE]]) kit.box("plain", [a, b], [0, 0.24], [WEST - 0.07, WEST], { tint: BASALT });
  // Արևելյան պատը՝ խորանի մեծ կամարով, կողքերին՝ փոքր դռներ կամարաձև ճակատով
  const east = poly([-SIDE, 0], [SIDE, 0], [SIDE, roofAt(SIDE) + 0.1], [0, roofAt(0) + 0.1], [-SIDE, roofAt(SIDE) + 0.1]);
  east.holes.push(arch(0, 0.001, 2 * ARCH_R - 0.03, SPRING + ARCH_R - 0.215));
  kit.wall("stone", east, "z+", EAST, { ...S });
  for (const s of [-1, 1]) {
    const c = s * 5.85, tint = [0.24, 0.085, 0.05];
    kit.wall("wood", rect(c - 0.45, c + 0.45, CHANCEL, 2.1), "z+", EAST + 0.05, { deep: 0.05, tint });
    for (const [y0, y1] of [[0.35, 0.95], [1.05, 1.9]]) kit.wall("wood", rect(c - 0.3, c + 0.3, y0, y1), "z+", EAST + 0.075, { deep: 0.03, tint: tint.map((v) => v * 0.75) });
    kit.wall("plain", arch(c, 2.12, 1.1, 0.62, Shape), "z+", EAST + 0.09, { deep: 0.09, tint: [0.26, 0.1, 0.065] });
    kit.wall("plain", arch(c, 2.18, 0.84, 0.48, Shape), "z+", EAST + 0.1, { deep: 0.02, tint: [0.15, 0.07, 0.05] });
  }
  // Խորանի ուղիղ մասը, աստիճանաձև եզրը, կիսաշրջան պատը և կիսագմբեթը
  const top = SPRING - 0.2, long = EAST - APSE_Z;
  for (const s of [-1, 1]) kit.patch("stone", 4, 9, (u, v) => [s * ARCH_R, top * v, s < 0 ? APSE_Z + long * (1 - u) : APSE_Z + long * u], { uv: (u, v) => [u * long / 4.8, top * v / 4.8], toward: [-s, 0, 0] });
  kit.patch("stone", 28, 4, (u, v) => { const a = Math.PI * u; return [ARCH_R * Math.cos(a), top + ARCH_R * Math.sin(a), APSE_Z + long * (1 - v)]; }, { uv: (u, v) => [v * long / 4.8, u * Math.PI * ARCH_R / 4.8], toward: ([x, y]) => [-x, top - y, 0] });
  const step = arch(0, 0.001, 2 * ARCH_R, top + ARCH_R, Shape);
  step.holes.push(arch(0, 0.002, 2 * APSE_R - 0.03, top + APSE_R - 0.015));
  kit.wall("stone", step, "z+", APSE_Z, S);
  const inward = ([x, y, z]) => [-x, y > top ? top - y : 0, APSE_Z - z];
  const ring = (a, r) => [r * Math.cos(a), APSE_Z - r * Math.sin(a)];
  kit.patch("stone", 28, 9, (u, v) => { const [x, z] = ring(Math.PI * (1 - u), APSE_R); return [x, top * v, z]; }, { uv: (u, v) => [u * Math.PI * APSE_R / 4.8, top * v / 4.8], toward: inward });
  kit.patch("stone", 28, 10, (u, v) => { const e = Math.PI / 2 * v, [x, z] = ring(Math.PI * (1 - u), APSE_R * Math.cos(e)); return [x, top + APSE_R * Math.sin(e), z]; }, { uv: (u, v) => [u * Math.PI * APSE_R / 4.8, (top + v * Math.PI / 2 * APSE_R) / 4.8], toward: inward });
  for (const a of [0.82, Math.PI - 0.82]) kit.patch("glass", 1, 1, (u, v) => { const [x, z] = ring(a + 0.06 * (1 - 2 * u), APSE_R - 0.02); return [x, 2.6 + 0.8 * v, z]; }, { seen: false, toward: inward });
}

function floor(kit) {
  const f = (x0, x1, z0, z1, y, mat = "floor", tint = [1, 1, 1]) => kit.patch(mat, 1, 1, (u, v) => [x0 + (x1 - x0) * u, y, z1 + (z0 - z1) * v], { split: 0.5, tint, toward: [0, 1, 0] });
  f(-SIDE, SIDE, RAIL_Z + 0.28, WEST, 0);
  f(-SIDE, SIDE, EAST, RAIL_Z + 0.28, CHANCEL);
  kit.box("plain", [-SIDE, SIDE], [0, CHANCEL + 0.004], [RAIL_Z - 0.3, RAIL_Z + 0.3], { tint: BASALT, split: 0.6 });
  // Մուգ քարե եզրեր պատերի տակ, ինչպես իսկականում
  for (const s of [-1, 1]) f(s < 0 ? -SIDE : SIDE - 0.26, s < 0 ? -SIDE + 0.26 : SIDE, RAIL_Z + 0.3, WEST, 0.004, "plain", BASALT);
  f(-SIDE, SIDE, WEST - 0.26, WEST, 0.004, "plain", BASALT);
  f(-2.9, 2.9, APSE_Z - APSE_R, EAST, BEMA, "floor", [0.95, 0.9, 0.85]);
}

export function shell(kit) { floor(kit); piers(kit); sides(kit); ends(kit); }

// Ինչ է անում այս ֆայլը. կառուցում է Նարեկացու ներսի քարե մասը. կանչում է build.mjs-ը։
