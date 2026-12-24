import { readPalette } from "./color";
import { PICTURE } from "./layout";
import { pictureOf } from "./pictures";
import type { Slide } from "./types";

/**
 * Բաժնի նկարը (pictures.ts)։ Մինչև բեռնվելը՝ դատարկ թափանցիկ քարտ։
 * Եզրը նկարում են shaders.ts-ը և v3.css-ը (.v3-picture), որ կլոր անկյունին ճիշտ նստի։
 */
export function paintPicture(canvas: HTMLCanvasElement, slide: Slide, pixels = PICTURE.width, full = PICTURE.height, palette = readPalette()) {
  const { width, height } = PICTURE;
  const above = (full - height) / 2;
  const size = Math.min(1, pixels / width);
  canvas.width = Math.round(width * size);
  canvas.height = Math.round(full * size);
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return canvas;
  pen.scale(size, size);
  pen.translate(0, above);
  const picture = pictureOf(slide.slug, palette.night);
  if (picture) {
    pen.imageSmoothingQuality = "high";
    const rise = (width * picture.naturalHeight) / picture.naturalWidth;
    pen.drawImage(picture, 0, (height - rise) / 2, width, rise);
    return canvas;
  }
  const base = palette.night ? [255, 255, 255] : [255, 252, 244];
  const veil = pen.createLinearGradient(0, -above, width * 0.5, height + above);
  const [strong, weak] = palette.night ? [0.1, 0.035] : [0.62, 0.3];
  veil.addColorStop(0, `rgba(${base.join(",")},${strong})`);
  veil.addColorStop(1, `rgba(${base.join(",")},${weak})`);
  pen.fillStyle = veil;
  pen.fillRect(0, -above, width, full);
  return canvas;
}

let ready: Promise<unknown> | undefined;
let loaded = false;
export const fontsReady = () => loaded;
/** Տառատեսակը պետք է բեռնված լինի, մինչև canvas-ի վրա գրելը։ */
export function pictureFonts() {
  ready ??= Promise.all(["400", "600", "700"].map((weight) => document.fonts?.load(`${weight} 80px "Noto Serif Armenian"`, "Աբգ"))).catch(() => undefined).then(() => { loaded = true; });
  return ready;
}

// Ինչ է անում այս ֆայլը. նկարում է բաժնի նկարը canvas-ի վրա՝ միևնույնը 3D-ի և HTML էջերի համար։
