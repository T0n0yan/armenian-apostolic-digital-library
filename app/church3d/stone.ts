import type { BufferGeometry } from "three";

/** `mixed`՝ մեկ-մեկ մուգ քարերով (Հռիփսիմե, Գայանե), `patch`՝ շատ մեղմ «շախմատ», նարնջագույն և մուգ տուֆ (Նարեկացի, Արմավիր)։ */
export type StoneKind = "wall" | "roof" | "mixed" | "patch";

/** Մոդելի մասի անունից (scripts/church3d) նրա քարաշարը, կամ null՝ հարթ գույն։ */
export function stoneOf(name: string): StoneKind | null {
  if (name.startsWith("mixed")) return "mixed";
  if (name.startsWith("patch")) return "patch";
  return /walls|tower|trim|base|portal/u.test(name) ? "wall" : /roof/u.test(name) ? "roof" : null;
}

/** Պատի մեկ կտորը (մետր), որի վրա տեղավորվում է քարաշարի նկարը։ */
const TILE = 4.8;

/** GLB-ում քարաշարի կոորդինատներ չկան. դնում ենք ըստ պատի ուղղության։ */
export function wrapStone(geometry: BufferGeometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.computeVertexNormals();
  const at = flat.attributes.position, normal = flat.attributes.normal;
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z, nx, ny, nz] = [at.getX(i), at.getY(i), at.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i)];
    const side = Math.hypot(nx, nz);
    // Պատին՝ հորիզոնական շարքեր իր երկայնքով, հարթ մակերեսին՝ վերևից
    uv[i * 2] = (side > 0.3 ? (x * nz - z * nx) / side : x) / TILE;
    uv[i * 2 + 1] = (Math.abs(ny) < 0.95 ? y / Math.max(0.35, side) : z) / TILE;
  }
  flat.setAttribute("uv", new (at.constructor as new (array: Float32Array, size: number) => typeof at)(uv, 2));
  return flat;
}

/** Մուգ քարերի մասը և գույնը (պատի գույնի համեմատ)։ */
const DARK = { mixed: { share: 0.3, tint: [0.85, 0.87, 0.9] }, patch: { share: 0.36, tint: [0.84, 0.89, 0.93] } } as const;

/** Քարաշարի (պատ) և սալածածկի (տանիք) նկարը՝ բաց գույնով. իսկական գույնը տալիս է մոդելը։ `repeat`՝ խառը քարերի նկարը երկու անգամ մեծ կտոր է, որ կրկնությունը չերևա։ */
export function drawStone(kind: StoneKind) {
  const dark = kind === "mixed" || kind === "patch" ? DARK[kind] : null;
  const full = dark ? 1024 : 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = full;
  const ctx = canvas.getContext("2d")!;
  // Նույն նկարը ամեն անգամ՝ պարզ կեղծ պատահական թվերով
  let seed = kind === "roof" ? 19 : 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tall = kind === "roof" ? 51.2 : 64, wide = kind === "roof" ? 64 : 128;
  ctx.fillStyle = kind === "roof" ? "#a49a94" : "#b9ada4";
  ctx.fillRect(0, 0, full, full);
  for (let row = 0; row < Math.round(full / tall); row++) {
    const shift = row % 2 ? wide / 2 : 0;
    for (let k = 0; k < full / wide; k++) {
      const light = 222 + next() * 33, warm = next() * 10;
      const [r, g, b] = dark && next() < dark.share ? dark.tint : [1, 1, 1];
      const gap = kind === "roof" ? 2.4 : 1.6;
      ctx.fillStyle = `rgb(${light * r} ${(light - warm) * g} ${(light - warm * 1.6) * b})`;
      for (const x of [k * wide + shift, k * wide + shift - full]) ctx.fillRect(x + gap / 2, row * tall + gap / 2, wide - gap, tall - gap);
    }
  }
  for (let k = 0; k < 2600 * (full / 512) ** 2; k++) {
    ctx.fillStyle = next() > 0.5 ? "rgb(255 255 255 / 7%)" : "rgb(60 30 10 / 8%)";
    const size = 1 + next() * 5;
    ctx.fillRect(next() * full, next() * full, size, size);
  }
  return { canvas, repeat: 512 / full };
}

// Ինչ է անում այս ֆայլը. նկարում է քարաշարի հյուսվածքը եկեղեցիների մոդելների համար. կանչում է types-models.ts-ը։
