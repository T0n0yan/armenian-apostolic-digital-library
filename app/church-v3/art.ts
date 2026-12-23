// Այն, ինչ 3D շարժիչը ցույց է տալիս՝ պատրաստված որպես պատկեր (նկար և վերնագիր)։
// Նկարում ենք պրոցեսորով (willReadFrequently). վիդեոքարտի առաջին պատրաստումը հենց դա էր կանգնեցնում անցումները։
import type { Palette } from "./color";
import { PICTURE, pictureUnit, titleStyle, type Layout } from "./layout";
import { paintPicture } from "./placeholder";
import type { Slide } from "./types";

/** p = նկար, s = վերնագիր։ */
export type ArtKind = "p" | "s";
export type ArtId = `${ArtKind}:${string}`;
export type Art = { image: HTMLCanvasElement; width: number; height: number; pad: number; mask: boolean };

const FONT = '"Noto Serif Armenian", Georgia, serif';
export const softPen = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true });

export function paintTitle(canvas: HTMLCanvasElement, slide: Slide, layout: Layout, color: string, ratio: number): Art {
  const { size, width, spacing, lineHeight } = titleStyle(layout, slide.id.includes("/")); // «բաժին/համար»՝ թեմայի էջ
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
  pen.fillStyle = color;
  lines.forEach((line, row) => {
    const y = pad + row * lineHeight + (lineHeight - rise - fall) / 2 + rise;
    [...line].forEach((letter, at) => {
      pen.fillText(letter, pad + pen.measureText(line.slice(0, at)).width + at * spacing, y);
    });
  });
  return art;
}

export function paintArt(kind: ArtKind, slide: Slide, layout: Layout, ratio: number, palette: Palette): Art {
  const canvas = document.createElement("canvas");
  if (kind === "p") {
    const unit = Math.max(layout.plane.width / PICTURE.width, pictureUnit(layout));
    paintPicture(canvas, slide, unit * PICTURE.width * ratio * 1.1, layout.upright ? PICTURE.tall : PICTURE.height, palette);
    return { image: canvas, width: PICTURE.width, height: PICTURE.height, pad: 0, mask: false };
  }
  return paintTitle(canvas, slide, layout, "#000", ratio); // միայն ձևն է, գույնը տալիս է շարժիչը
}

// Ինչ է անում այս ֆայլը. պատրաստում է 3D շարժիչի պատկերները՝ նկար և վերնագիր։
