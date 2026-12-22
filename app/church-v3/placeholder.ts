import type { Slide } from "./types";

export const PICTURE = { width: 1200, height: 742 };
const FONT = '"Noto Serif Armenian", Georgia, serif';

/** Ժամանակավոր «նկար»՝ գույն և մեծ տառ։ Հետո այստեղ կլինի իսկական մանրանկարը։ */
export function paintPicture(canvas: HTMLCanvasElement, slide: Slide, pixels = PICTURE.width) {
  const { width, height } = PICTURE;
  const size = Math.min(1, pixels / width);
  canvas.width = Math.round(width * size);
  canvas.height = Math.round(height * size);
  const pen = canvas.getContext("2d");
  if (!pen) return canvas;
  pen.scale(size, size);
  pen.fillStyle = slide.paint;
  pen.fillRect(0, 0, width, height);
  const glow = pen.createRadialGradient(width * 0.68, height * 0.2, 0, width * 0.68, height * 0.2, width * 0.8);
  glow.addColorStop(0, "rgb(255 236 200 / 34%)");
  glow.addColorStop(1, "rgb(20 8 4 / 30%)");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, width, height);

  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "rgb(255 246 226 / 30%)";
  pen.font = `700 ${height * 0.98}px ${FONT}`;
  pen.fillText(slide.letter, width / 2, height * 0.5);

  pen.font = `400 30px ${FONT}`;
  pen.fillStyle = "rgb(255 246 226 / 78%)";
  pen.fillText("նկարի տեղը", width / 2, height * 0.88);

  pen.strokeStyle = "rgb(255 246 226 / 55%)";
  pen.lineWidth = 3;
  pen.strokeRect(34, 34, width - 68, height - 68);
  return canvas;
}

let ready: Promise<unknown> | undefined;
/** Տառատեսակը պետք է բեռնված լինի, մինչև canvas-ի վրա գրելը։ */
export function pictureFonts() {
  ready ??= Promise.all(["400", "600", "700"].map((weight) => document.fonts?.load(`${weight} 80px "Noto Serif Armenian"`, "Աբգ"))).catch(() => undefined);
  return ready;
}

// Ինչ է անում այս ֆայլը. նկարում է ժամանակավոր «նկարները»՝ միևնույնը 3D-ի և ընթերցման էջի համար։
