// Այն, ինչ 3D շարժիչը ցույց է տալիս՝ պատրաստված որպես պատկեր (նկար, վերնագիր, եզրագիծ, քարտ)։
// Նկարում ենք պրոցեսորով (willReadFrequently). վիդեոքարտի առաջին պատրաստումը հենց դա էր կանգնեցնում անցումները։
import { CREAM, type Palette } from "./color";
import { cardSize, pictureUnit, RADIUS, titleStyle, type Layout } from "./layout";
import { PICTURE, paintPicture, roundBox } from "./placeholder";
import type { Slide } from "./types";

/** p = նկար, s = լիքը վերնագիր, o = վերնագրի եզրագիծ, c = քարտ։ */
export type ArtKind = "p" | "s" | "o" | "c";
export type ArtId = `${ArtKind}:${string}`;
export type Art = { image: HTMLCanvasElement; width: number; height: number; pad: number; mask: boolean };

const FONT = '"Noto Serif Armenian", Georgia, serif';
export const softPen = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true });

export function paintTitle(canvas: HTMLCanvasElement, slide: Slide, layout: Layout, kind: ArtKind, color: string, ratio: number): Art {
  const outline = kind === "o";
  const { size, width, spacing, lineHeight } = titleStyle(layout);
  const pen = softPen(canvas)!;
  const font = `700 ${size}px ${FONT}`;
  pen.font = font;
  const measure = (text: string) => pen.measureText(text).width + text.length * spacing;
  const lines: string[] = [];
  for (const word of slide.title.split(/\s+/)) {
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && measure(joined) <= width + 0.5) lines[lines.length - 1] = joined; else lines.push(word);
  }
  const box = pen.measureText("Աբգ");
  const rise = box.fontBoundingBoxAscent ?? size * 1.07;
  const fall = box.fontBoundingBoxDescent ?? size * 0.29;
  const pad = Math.ceil(size * 0.16);
  const art = { image: canvas, width: Math.ceil(Math.max(...lines.map(measure))) + pad * 2, height: Math.ceil(lines.length * lineHeight) + pad * 2, pad, mask: true };
  canvas.width = Math.round(art.width * ratio);
  canvas.height = Math.round(art.height * ratio);
  pen.scale(ratio, ratio);
  pen.font = font;
  pen.fillStyle = pen.strokeStyle = color;
  pen.lineWidth = 1.5;
  pen.lineJoin = "round";
  lines.forEach((line, row) => {
    const y = pad + row * lineHeight + (lineHeight - rise - fall) / 2 + rise;
    [...line].forEach((letter, at) => {
      const x = pad + pen.measureText(line.slice(0, at)).width + at * spacing;
      if (outline) pen.strokeText(letter, x, y); else pen.fillText(letter, x, y);
    });
  });
  return art;
}

function paintCard(canvas: HTMLCanvasElement, slide: Slide, layout: Layout, ratio: number, palette: Palette): Art {
  const { width, height, border } = cardSize(layout);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const pen = softPen(canvas)!;
  pen.scale(ratio, ratio);
  pen.fillStyle = palette.sheet;
  pen.fillRect(0, 0, width, height);
  pen.strokeStyle = palette.edge;
  pen.lineWidth = border * 2;
  pen.beginPath();
  roundBox(pen, 0, 0, width, height, RADIUS);
  pen.stroke();
  const big = `700 ${height * 0.27}px ${FONT}`;
  const small = `600 ${Math.max(12.5, height * 0.12)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  pen.font = big;
  const first = pen.measureText(slide.letter).width;
  pen.font = small;
  const gap = width * 0.05;
  const left = (width - first - gap - pen.measureText(slide.note).width) / 2;
  pen.fillStyle = palette.ink;
  pen.textBaseline = "middle";
  pen.fillText(slide.note, left + first + gap, height / 2);
  pen.font = big;
  pen.fillStyle = palette.gold;
  pen.fillText(slide.letter, left, height / 2);
  return { image: canvas, width, height, pad: 0, mask: false };
}

export function paintArt(kind: ArtKind, slide: Slide, layout: Layout, ratio: number, palette: Palette): Art {
  const canvas = document.createElement("canvas");
  if (kind === "p") {
    const unit = Math.max(layout.plane.width / PICTURE.width, pictureUnit(layout));
    paintPicture(canvas, slide, unit * PICTURE.width * ratio * 1.1, layout.upright ? PICTURE.tall : PICTURE.height);
    return { image: canvas, width: PICTURE.width, height: PICTURE.height, pad: 0, mask: false };
  }
  return kind === "c" ? paintCard(canvas, slide, layout, ratio, palette) : paintTitle(canvas, slide, layout, kind, CREAM, ratio);
}

// Ինչ է անում այս ֆայլը. պատրաստում է 3D շարժիչի պատկերները՝ նկար, վերնագիր, եզրագիծ, քարտ։
