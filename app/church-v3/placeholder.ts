import { readPalette, rgb } from "./color";
import type { Slide } from "./types";

/** `tall`՝ նույն նկարը հեռախոսի համար. վերևից ու ներքևից ավելի երկար, մեջտեղի մասը հենց պառկած նկարն է։ */
export const PICTURE = { width: 1200, height: 742, tall: 1240 };
const FONT = '"Noto Serif Armenian", Georgia, serif';

/**
 * Ժամանակավոր «նկար», մինչև իսկական մանրանկարները. բոլոր քարտերը նույնն են՝ թափանցիկ, միայն տառն է տարբեր։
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
  const base = palette.night ? [255, 255, 255] : [255, 252, 244];
  const veil = pen.createLinearGradient(0, -above, width * 0.5, height + above);
  const [strong, weak] = palette.night ? [0.1, 0.035] : [0.62, 0.3];
  veil.addColorStop(0, `rgba(${base.join(",")},${strong})`);
  veil.addColorStop(1, `rgba(${base.join(",")},${weak})`);
  pen.fillStyle = veil;
  pen.fillRect(0, -above, width, full);

  const gold = rgb(palette.gold).map((part) => Math.round(part * 255)).join(",");
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = `rgba(${gold},${palette.night ? 0.3 : 0.32})`;
  pen.font = `700 ${height * 0.7}px ${FONT}`;
  pen.fillText(slide.letter, width / 2, height * 0.5);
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

// Ինչ է անում այս ֆայլը. նկարում է ժամանակավոր «նկարները»՝ միևնույնը 3D-ի և HTML էջերի համար։
