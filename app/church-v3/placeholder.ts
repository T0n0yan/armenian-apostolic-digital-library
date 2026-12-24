import { readPalette } from "./color";
import { cropOf, focusOf, PICTURE, type Fade } from "./layout";
import { mix, softer } from "./motion";
import { pictureOf, previewOf } from "./pictures";
import type { Slide } from "./types";

/**
 * Բաժնի նկարը (pictures.ts)։ Մինչև բեռնվելը՝ դրա մշուշոտ նախապատկերը։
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
  const picture = pictureOf(slide.slug, palette.night) ?? previewOf(slide.slug, palette.night);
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

/** Ցանկի էջի վերևի նկարը HTML-ում՝ կետ առ կետ նույնը, ինչ 3D-ում (shaders.ts). `fade`՝ որտեղ են մարում եզրերը (layout.ts, hero)։ */
export function paintHero(canvas: HTMLCanvasElement, slide: Slide, { down: low, side, top }: Fade) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const { clientWidth: width, clientHeight: height } = canvas;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen || !width || !height) return;
  const full = paintPicture(document.createElement("canvas"), slide, PICTURE.width, PICTURE.full);
  const [across, down] = cropOf({ width, height });
  const [w, h] = [full.width * across, full.height * down];
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  pen.imageSmoothingQuality = "high";
  pen.drawImage(full, (full.width - w) / 2, (full.height - h) * focusOf(slide.slug).page, w, h, 0, 0, canvas.width, canvas.height);
  pen.globalCompositeOperation = "destination-in";
  /** Մարել `from`-ից (անտեսանելի) մինչև `to` (ամբողջը երևում է)՝ էկրանի մեկ ուղղությամբ։ */
  const fade = (from: number, to: number, across = false) => {
    const veil = pen.createLinearGradient(0, 0, across ? canvas.width : 0, across ? 0 : canvas.height);
    for (let step = 0; step <= 16; step++) { const at = mix(from, to, step / 16); veil.addColorStop(at, `rgba(0,0,0,${softer(0, 1, step / 16)})`); }
    pen.fillStyle = veil;
    pen.fillRect(0, 0, canvas.width, canvas.height);
  };
  fade(1, low);
  if (side) { fade(0, side, true); fade(1, 1 - side, true); }
  if (top) fade(0, top);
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
