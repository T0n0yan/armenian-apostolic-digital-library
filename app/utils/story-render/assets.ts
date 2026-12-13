import { STORY_HEIGHT, STORY_WIDTH } from "../story-layout";
import type { Rect } from "./style";

/** Տառատեսակները պետք է բեռնված լինեն, թե չէ canvas-ը կնկարի այլ տառերով։ */
export async function loadStoryFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  const sample = "Տէր Աստուած";
  await Promise.all([
    document.fonts.load(`400 48px "Arian Grqi"`, sample),
    document.fonts.load(`400 48px "Noto Serif Armenian"`, sample),
    document.fonts.load(`600 60px "Noto Serif Armenian"`, sample),
    document.fonts.load(`400 120px "Trchnatar Birds Color"`, "ՓՏԱՄ"),
  ]).catch(() => undefined);
}

const images = new Map<string, Promise<HTMLImageElement | null>>();

export function loadBackground(src: string) {
  let pending = images.get(src);
  if (!pending) {
    pending = new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => { images.delete(src); resolve(null); };
      image.src = src;
    });
    images.set(src, pending);
  }
  return pending;
}

/** Ֆոնի պայծառությունը փոքր ցանցով (27×48)՝ «Ավտո» գույնի համար։ */
export type Brightness = { columns: number; rows: number; values: Float32Array };

export function measureBrightness(image: HTMLImageElement | null): Brightness | null {
  if (!image) return null;
  const columns = 27;
  const rows = 48;
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, columns, rows);
  const pixels = context.getImageData(0, 0, columns, rows).data;
  const values = new Float32Array(columns * rows);
  for (let index = 0; index < values.length; index += 1) {
    values[index] = 0.299 * pixels[index * 4] + 0.587 * pixels[index * 4 + 1] + 0.114 * pixels[index * 4 + 2];
  }
  return { columns, rows, values };
}

export function brightnessIn(brightness: Brightness | null, rect: Rect, fallback: number) {
  if (!brightness) return fallback;
  const { columns, rows, values } = brightness;
  const x0 = Math.max(0, Math.floor((rect.left / STORY_WIDTH) * columns));
  const x1 = Math.min(columns - 1, Math.ceil(((rect.left + rect.width) / STORY_WIDTH) * columns));
  const y0 = Math.max(0, Math.floor((rect.top / STORY_HEIGHT) * rows));
  const y1 = Math.min(rows - 1, Math.ceil(((rect.top + rect.height) / STORY_HEIGHT) * rows));
  let sum = 0;
  let count = 0;
  for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) { sum += values[y * columns + x]; count += 1; }
  return count ? sum / count : fallback;
}

export function luminance(color: string) {
  const value = Number.parseInt(color.slice(1), 16);
  return 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255);
}

export function canvasBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}

// Ինչ է անում այս ֆայլը. Story-ի ռեսուրսները. տառատեսակների և ֆոնի բեռնում, ֆոնի պայծառությունը «Ավտո» գույնի համար, JPEG-ի ստացում։
// Մուտքը՝ app/utils/story-render.ts (կանչում է story-editor.tsx)։
