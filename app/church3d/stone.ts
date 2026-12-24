import type { BufferGeometry } from "three";

export type StoneKind = "wall" | "roof" | "checker";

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

/** Քարաշարի (պատ) և սալածածկի (տանիք) նկարը՝ բաց գույնով. իսկական գույնը տալիս է մոդելը։ */
export function drawStone(kind: StoneKind) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  // Նույն նկարը ամեն անգամ՝ պարզ կեղծ պատահական թվերով
  let seed = kind === "roof" ? 19 : 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows = kind === "roof" ? 10 : 8;
  const tall = 512 / rows;
  ctx.fillStyle = kind === "roof" ? "#a49a94" : "#b9ada4";
  ctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < rows; row++) {
    const count = kind === "wall" ? 4 : 8;
    const wide = 512 / count;
    const shift = row % 2 && kind !== "checker" ? wide / 2 : 0;
    for (let k = 0; k < count; k++) {
      const light = 222 + next() * 33, warm = next() * 10;
      // «Շախմատ»՝ սև և նարնջագույն տուֆ (Նարեկացի, Վանաձոր)
      const [r, g, b] = kind !== "checker" ? [light, light - warm, light - warm * 1.6] : (row + k) % 2 ? [light * 0.3, light * 0.28, light * 0.27] : [light * 0.88, light * 0.6, light * 0.36];
      const style = `rgb(${r} ${g} ${b})`;
      const gap = kind === "roof" ? 2.4 : 1.6;
      for (const x of [k * wide + shift, k * wide + shift - 512]) {
        ctx.fillStyle = style;
        ctx.fillRect(x + gap / 2, row * tall + gap / 2, wide - gap, tall - gap);
      }
    }
  }
  for (let k = 0; k < 2600; k++) {
    ctx.fillStyle = next() > 0.5 ? "rgb(255 255 255 / 7%)" : "rgb(60 30 10 / 8%)";
    const size = 1 + next() * 5;
    ctx.fillRect(next() * 512, next() * 512, size, size);
  }
  return canvas;
}

// Ինչ է անում այս ֆայլը. նկարում է քարաշարի հյուսվածքը եկեղեցիների մոդելների համար. կանչում է types-viewer.ts-ը։
