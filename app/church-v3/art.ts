// Այն, ինչ 3D շարժիչը ցույց է տալիս՝ պատրաստված որպես պատկեր (նկար և վերնագիր)։
// Նկարում ենք պրոցեսորով (willReadFrequently). վիդեոքարտի առաջին պատրաստումը հենց դա էր կանգնեցնում անցումները։
import type { Palette } from "./color";
import { PICTURE, titleStyle, type Layout } from "./layout";
import { paintPicture } from "./placeholder";
import type { Slide } from "./types";

/** p = նկար, d = սլայդի վերնագիր (մեկ տող), s = էջի վերնագիր։ */
export type ArtKind = "p" | "d" | "s";
export type ArtId = `${ArtKind}:${string}`;
export type Art = { image: HTMLCanvasElement; width: number; height: number; pad: number; mask: boolean };

const FONT = '"Noto Serif Armenian", Georgia, serif';
export const softPen = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true });

export function paintTitle(canvas: HTMLCanvasElement, slide: Slide, layout: Layout, color: string, ratio: number, deck = false): Art {
  const { size, width, spacing, lineHeight } = titleStyle(layout, deck ? "deck" : slide.id.includes("/") ? "topic" : "list"); // «բաժին/համար»՝ թեմայի էջ
  const pen = softPen(canvas)!;
  const font = `700 ${size}px ${FONT}`;
  pen.font = font;
  // Տառ առ տառ, առանց kerning-ի. տառատեսակը «՞»-ը նստեցնում է կողքի տառի վրա («Ինչի՞ն»)։ HTML-ում նույնը՝ v3.css, font-kerning
  const measure = (text: string) => [...text].reduce((sum, letter) => sum + pen.measureText(letter).width + spacing, 0);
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
      pen.fillText(letter, pad + measure(line.slice(0, at)), y);
    });
  });
  return art;
}

export function paintArt(kind: ArtKind, slide: Slide, layout: Layout, ratio: number, palette: Palette): Art {
  const canvas = document.createElement("canvas");
  if (kind === "p") {
    const { card, hero } = layout;
    const wide = Math.max(card.width, (card.height / PICTURE.full) * PICTURE.width, hero.width);
    paintPicture(canvas, slide, wide * ratio * 1.1, PICTURE.full, palette);
    return { image: canvas, width: PICTURE.width, height: PICTURE.height, pad: 0, mask: false };
  }
  return paintTitle(canvas, slide, layout, "#000", ratio, kind === "d"); // միայն ձևն է, գույնը տալիս է շարժիչը
}

// Ինչ է անում այս ֆայլը. պատրաստում է 3D շարժիչի պատկերները՝ նկար և վերնագիր։
