import type { BufferGeometry } from "three";
import { CARVED_SIZE, drawBraid, drawKnot, drawLattice } from "./carving";
import { drawOak, OAK_SIZE } from "./oak";
import { drawRubble } from "./rubble";
import { drawStrata, STRATA_SIZE } from "./strata";

/** `mixed`՝ մեկ-մեկ մուգ քարերով (Հռիփսիմե, Գայանե), `patch`՝ շատ մեղմ «շախմատ», նարնջագույն և մուգ տուֆ (Նարեկացի, Արմավիր), `tuff`՝ շագանակագույն, կարմիր և մուգ քարեր (Մաստարա), `basalt`՝ սևացած բազալտ (Ապարան), `black`՝ մուգ սև քար, մեկ-մեկ ավելի բաց (Տեղեր), `aged`՝ հավասար քարեր, հազիվ տարբերվող երանգներով (Մայր Տաճար), `strata` և `facade`՝ ըստ բարձրության փոխվող քարեր (Ծիծեռնավանք, strata.ts), `tile`՝ կղմինդր, `knot`՝ հյուսկեն քանդակազարդ գոտի (Մայր Տաճար), `lattice` և `braid`՝ խաչքարերի ցանցահյուս և քառակուսի հյուսկեն քանդակը (Նարեկացի), `rubble`՝ կոպիտ բազալտ բաց շաղախով (Սևանավանք, rubble.ts), `oak`՝ կաղնու փայտ (նրա դուռը)։ */
export type StoneKind = "wall" | "roof" | "mixed" | "patch" | "tuff" | "basalt" | "black" | "aged" | "strata" | "facade" | "tile" | "knot" | "lattice" | "braid" | "oak" | "rubble";

/** Մոդելի մասի անունից (scripts/church3d) նրա քարաշարը, կամ null՝ հարթ գույն։ */
export function stoneOf(name: string): StoneKind | null {
  for (const kind of ["mixed", "patch", "tuff", "basalt", "black", "aged", "strata", "facade", "tile", "knot", "lattice", "braid", "oak", "rubble"] as const) if (name.startsWith(kind)) return kind;
  return /walls|tower|trim|base|portal/u.test(name) ? "wall" : /roof/u.test(name) ? "roof" : null;
}

/** Պատի մեկ կտորը (մետր), որի վրա տեղավորվում է քարաշարի նկարը։ */
export const TILE = 4.8;

/** GLB-ում նյութի կոորդինատներ չկան. դնում ենք ըստ պատի ուղղության։ `around`՝ կլոր թմբուկին շարքը շարունակվում է նիստից նիստ, `across`՝ նկարը պտտված է (լայնակի տախտակի երակները)։ */
export function wrapStone(geometry: BufferGeometry, around = false, across = false) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.computeVertexNormals();
  const at = flat.attributes.position, normal = flat.attributes.normal;
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z, nx, nz] = [at.getX(i), at.getY(i), at.getZ(i), normal.getX(i), normal.getZ(i)];
    const side = Math.hypot(nx, nz);
    // Պատին՝ հորիզոնական շարքեր իր երկայնքով, հարթ մակերեսին՝ վերևից
    uv[i * 2] = (side > 0.3 ? (x * nz - z * nx) / side + (around ? ((x * nx + z * nz) / side) * Math.atan2(nx, nz) : 0) : x) / TILE;
    uv[i * 2 + 1] = (side > 0.3 ? y / Math.max(0.35, side) : z) / TILE;
    if (across) uv.set([uv[i * 2 + 1], uv[i * 2]], i * 2);
  }
  flat.setAttribute("uv", new (at.constructor as new (array: Float32Array, size: number) => typeof at)(uv, 2));
  return flat;
}

type Tint = readonly [number, number, number];
/** Խառը քարերը՝ մասը (մինչև որ թիվը) և գույնը պատի գույնի համեմատ. վերջինը՝ մնացած քարերը։ */
const TINTS: Partial<Record<StoneKind, readonly (readonly [number, Tint])[]>> = {
  mixed: [[0.3, [0.85, 0.87, 0.9]], [1, [1, 1, 1]]],
  patch: [[0.36, [0.84, 0.89, 0.93]], [1, [1, 1, 1]]],
  tuff: [[0.2, [0.9, 0.71, 0.65]], [0.36, [0.7, 0.72, 0.75]], [0.5, [1, 0.99, 0.94]], [1, [0.86, 0.84, 0.83]]],
  basalt: [[0.36, [0.62, 0.62, 0.64]], [0.41, [1, 0.8, 0.62]], [0.68, [1, 0.98, 0.94]], [1, [0.77, 0.75, 0.73]]],
  black: [[0.28, [0.74, 0.76, 0.79]], [0.36, [1, 0.97, 0.94]], [0.68, [0.9, 0.91, 0.94]], [1, [0.82, 0.83, 0.86]]],
  aged: [[0.14, [0.91, 0.91, 0.92]], [0.26, [1, 0.96, 0.93]], [1, [1, 1, 1]]],
};

/** Կղմինդրը՝ կիսակլոր շարքեր, ամեն շարքի ներքևում՝ ստվեր։ */
function drawTile(ctx: CanvasRenderingContext2D, full: number, next: () => number) {
  const wide = full / 20, tall = full / 12;
  for (let row = 0; row < 12; row++) for (let k = 0; k < 20; k++) {
    const light = 205 + next() * 45;
    const round = ctx.createLinearGradient(k * wide, 0, (k + 1) * wide, 0);
    for (const [at, part] of [[0, 0.62], [0.3, 0.95], [0.5, 1], [0.75, 0.88], [1, 0.58]]) round.addColorStop(at, `rgb(${light * part} ${light * part * 0.97} ${light * part * 0.94})`);
    ctx.fillStyle = round;
    ctx.fillRect(k * wide, row * tall, wide + 0.5, tall);
    ctx.fillStyle = "rgb(40 15 8 / 34%)";
    ctx.fillRect(k * wide, (row + 1) * tall - 5, wide + 0.5, 5);
  }
}

/** Տուֆի մանր հատիկները՝ ամբողջ նկարի վրա։ */
function speckle(canvas: HTMLCanvasElement, next: () => number) {
  const ctx = canvas.getContext("2d")!, full = canvas.width;
  for (let k = 0; k < 2600 * (full / 512) ** 2; k++) {
    ctx.fillStyle = next() > 0.5 ? "rgb(255 255 255 / 7%)" : "rgb(60 30 10 / 8%)";
    const size = 1 + next() * 5;
    ctx.fillRect(next() * full, next() * full, size, size);
  }
}

/** Քարաշարի (պատ) և սալածածկի (տանիք) նկարը՝ բաց գույնով. իսկական գույնը տալիս է մոդելը։ `repeat`՝ խառը քարերի նկարը երկու անգամ մեծ կտոր է, որ կրկնությունը չերևա։ */
export function drawStone(kind: StoneKind) {
  // Նույն նկարը ամեն անգամ՝ պարզ կեղծ պատահական թվերով
  let seed = kind === "roof" ? 19 : 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (kind === "strata" || kind === "facade") {
    const canvas = drawStrata(kind, next);
    speckle(canvas, next);
    return { canvas, repeat: TILE / STRATA_SIZE };
  }
  const tints = TINTS[kind];
  const full = tints || kind === "oak" || kind === "rubble" ? 1024 : 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = full;
  const ctx = canvas.getContext("2d")!;
  if (kind === "tile" || kind === "knot") {
    if (kind === "tile") drawTile(ctx, full, next); else drawKnot(ctx, full);
    return { canvas, repeat: 1 };
  }
  if (kind === "oak") {
    drawOak(ctx, full, next);
    return { canvas, repeat: TILE / OAK_SIZE };
  }
  if (kind === "lattice" || kind === "braid") {
    (kind === "lattice" ? drawLattice : drawBraid)(ctx, full);
    speckle(canvas, next);
    return { canvas, repeat: TILE / CARVED_SIZE };
  }
  if (kind === "rubble") {
    drawRubble(ctx, full, next);
    speckle(canvas, next);
    return { canvas, repeat: 512 / full };
  }
  const tall = kind === "roof" ? 51.2 : 64, wide = kind === "roof" ? 64 : 128;
  ctx.fillStyle = kind === "roof" ? "#a49a94" : "#b9ada4";
  ctx.fillRect(0, 0, full, full);
  for (let row = 0; row < Math.round(full / tall); row++) {
    const shift = row % 2 ? wide / 2 : 0;
    for (let k = 0; k < full / wide; k++) {
      const light = 222 + next() * 33, warm = next() * 10;
      const lot = tints ? next() : 0;
      const [r, g, b] = tints?.find(([until]) => lot < until)?.[1] ?? [1, 1, 1];
      const gap = kind === "roof" ? 2.4 : 1.6;
      ctx.fillStyle = `rgb(${light * r} ${(light - warm) * g} ${(light - warm * 1.6) * b})`;
      for (const x of [k * wide + shift, k * wide + shift - full]) ctx.fillRect(x + gap / 2, row * tall + gap / 2, wide - gap, tall - gap);
    }
  }
  speckle(canvas, next);
  return { canvas, repeat: 512 / full };
}

// Ինչ է անում այս ֆայլը. նկարում է քարաշարի հյուսվածքը եկեղեցիների մոդելների համար. կանչում է types-models.ts-ը։
