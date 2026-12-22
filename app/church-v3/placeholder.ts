import type { Slide } from "./types";

/** `tall`՝ նույն նկարը հեռախոսի համար. վերևից ու ներքևից ավելի երկար, մեջտեղի մասը հենց պառկած նկարն է։ */
export const PICTURE = { width: 1200, height: 742, tall: 1240 };
const FONT = '"Noto Serif Armenian", Georgia, serif';

/** Ժամանակավոր «նկար»՝ գույն և մեծ տառ։ Հետո այստեղ կլինի իսկական մանրանկարը։ */
/** Կլորացված ուղղանկյուն (roundRect-ը հին Safari-ում չկա)։ */
export function roundBox(pen: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  pen.moveTo(x + radius, y);
  pen.arcTo(x + width, y, x + width, y + height, radius);
  pen.arcTo(x + width, y + height, x, y + height, radius);
  pen.arcTo(x, y + height, x, y, radius);
  pen.arcTo(x, y, x + width, y, radius);
  pen.closePath();
}

/** «Հաջորդը» նկարը՝ արդեն մոխրագույն, թեքված և փոքրացված։ CSS filter-ը և rotate-ը բրաուզերին առաջին անգամ 0.2 վրկ կանգնեցնում էին։ */
export function paintNext(canvas: HTMLCanvasElement, slide: Slide, pixels: number, radius = 0) {
  const flat = paintPicture(document.createElement("canvas"), slide, pixels);
  const [scale, turn] = [0.85, 0.1];
  canvas.width = Math.ceil(scale * (flat.width * Math.cos(turn) + flat.height * Math.sin(turn)));
  canvas.height = Math.ceil(scale * (flat.width * Math.sin(turn) + flat.height * Math.cos(turn)));
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return;
  pen.translate(canvas.width / 2, canvas.height / 2);
  pen.rotate(-turn);
  pen.scale(scale, scale);
  pen.beginPath();
  roundBox(pen, -flat.width / 2, -flat.height / 2, flat.width, flat.height, radius);
  pen.clip();
  pen.drawImage(flat, -flat.width / 2, -flat.height / 2);
  const image = pen.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  // Նույն տաք մոխրագույնը, ինչ renderer.ts-ում
  for (let at = 0; at < data.length; at += 4) {
    const gray = data[at] * 0.3 + data[at + 1] * 0.59 + data[at + 2] * 0.11;
    data[at] = gray * 1.1;
    data[at + 1] = gray;
    data[at + 2] = gray * 0.86;
  }
  pen.putImageData(image, 0, 0);
}

export function paintPicture(canvas: HTMLCanvasElement, slide: Slide, pixels = PICTURE.width, full = PICTURE.height) {
  const { width, height } = PICTURE;
  const above = (full - height) / 2;
  const size = Math.min(1, pixels / width);
  canvas.width = Math.round(width * size);
  canvas.height = Math.round(full * size);
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return canvas;
  pen.scale(size, size);
  pen.translate(0, above);
  pen.fillStyle = slide.paint;
  pen.fillRect(0, -above, width, full);
  const glow = pen.createRadialGradient(width * 0.68, height * 0.2, 0, width * 0.68, height * 0.2, width * 0.8);
  glow.addColorStop(0, "rgb(255 236 200 / 34%)");
  glow.addColorStop(1, "rgb(20 8 4 / 30%)");
  pen.fillStyle = glow;
  pen.fillRect(0, -above, width, full);

  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "rgb(255 246 226 / 30%)";
  pen.font = `700 ${height * 0.98}px ${FONT}`;
  pen.fillText(slide.letter, width / 2, height * 0.5);

  pen.font = `400 30px ${FONT}`;
  pen.fillStyle = "rgb(255 246 226 / 78%)";
  pen.fillText("նկարի տեղը", width / 2, height * 0.88);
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

// Ինչ է անում այս ֆայլը. նկարում է ժամանակավոր «նկարները»՝ միևնույնը 3D-ի և ընթերցման էջի համար։
