// Գրքի էջի նկարելը. թանաք, տող, թիվ, զարդատառ
export const PAGE_W = 1200;
export const PAGE_H = 1488;
export const MIDDLE = 604;
export const INK = "#24150c";
export const RED = "#a82a18";
export const BROWN = "#6a4522";
export const PALE = "#8a683a";

/** Սեղմվող տեղ էջի վրա (էջի px-երով)։ */
export type Hit = { x: number; y: number; w: number; h: number; label: string; book?: string; chapter?: number };
export type DrawnPage = { canvas: HTMLCanvasElement; hits: Hit[] };
export type Ink = { text: string; x: number; y: number; font: string; color?: string; align?: CanvasTextAlign };

export const FONTS = {
  title: '"Noto Serif Armenian"',
  hand: '"Arian Grqi"',
  bird: '"Trchnatar Birds Color"',
};
export const title = (size: number) => `600 ${size}px ${FONTS.title}`;
export const plain = (size: number) => `400 ${size}px ${FONTS.title}`;
export const hand = (size: number) => `${size}px ${FONTS.hand}`;
export const bird = (size: number) => `${size}px ${FONTS.bird}`;

export function newSheet() {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx, hits: [] as Hit[] };
}
export type Sheet = ReturnType<typeof newSheet>;

export function write(ctx: CanvasRenderingContext2D, { text, x, y, font, color = INK, align = "left" }: Ink) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

let ruler: CanvasRenderingContext2D | null = null;
export function measure(text: string, font: string) {
  ruler ??= document.createElement("canvas").getContext("2d")!;
  ruler.font = font;
  return ruler.measureText(text).width;
}

/** Ամենամեծ չափը, որով անունը տեղավորվում է լայնության մեջ։ */
export function fitTitle(text: string, size: number, width: number) {
  let fits = size;
  while (fits > 20 && measure(text, title(fits)) > width) fits--;
  return fits;
}

export function redLine(ctx: CanvasRenderingContext2D, y: number, width: number) {
  ctx.strokeStyle = RED;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(MIDDLE - width / 2, y);
  ctx.lineTo(MIDDLE + width / 2, y);
  ctx.stroke();
}

export const pageNumber = (ctx: CanvasRenderingContext2D, text: string) =>
  write(ctx, { text, x: MIDDLE, y: 1466, font: plain(30), color: PALE, align: "center" });

// Ինչ է անում այս ֆայլը. էջ նկարելու ընդհանուր գործիքները։ Կանչում են pages-list.ts-ը և pages-text.ts-ը։
