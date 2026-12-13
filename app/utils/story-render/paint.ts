import type { StoryBackground } from "../story-backgrounds";
import { STORY_HEIGHT, STORY_WIDTH } from "../story-layout";
import { type Brightness, brightnessIn } from "./assets";
import type { PartStyle, Rect, StoryEffect } from "./style";

export function roundedRect(context: CanvasRenderingContext2D, rect: Rect, radius: number) {
  const { left: x, top: y, width, height } = rect;
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function grow(rect: Rect, by: number): Rect {
  return { left: rect.left - by, top: rect.top - by, width: rect.width + by * 2, height: rect.height + by * 2 };
}

export function colorsFor(part: PartStyle, rect: Rect, brightness: Brightness | null, tone: StoryBackground["tone"], accent: boolean) {
  const under = brightnessIn(brightness, rect, tone === "dark" ? 40 : 220);
  if (part.color !== "auto") return part.color;
  if (under > 140) return accent ? "#6e1f2b" : "#24150d";
  return accent ? "#e8c57f" : "#f7ecd2";
}

/** Կիսաթափանցիկ շերտ՝ փափուկ եզրերով։ */
export function drawShade(context: CanvasRenderingContext2D, rect: Rect, shade: number, darkText: boolean) {
  if (shade <= 0.01) return;
  const alpha = Math.min(0.88, shade * 0.85);
  const color = darkText ? `rgba(255, 249, 236, ${alpha})` : `rgba(16, 9, 20, ${alpha})`;
  context.save();
  context.fillStyle = color;
  context.shadowColor = color;
  context.shadowBlur = 40;
  roundedRect(context, rect, 38);
  context.fill();
  context.restore();
}

function goldFill(context: CanvasRenderingContext2D, top: number, size: number) {
  // Մեղմ ոսկեզօծ. նուրբ անցում բաց ոսկուց մուգ ոսկու և հետ։
  const fill = context.createLinearGradient(0, top, 0, top + size * 1.05);
  fill.addColorStop(0, "#f8e6b8");
  fill.addColorStop(0.45, "#e2bd72");
  fill.addColorStop(0.75, "#c99a4a");
  fill.addColorStop(1, "#e9cd8c");
  return fill;
}

export function rgba(color: string, alpha: number) {
  const value = Number.parseInt(color.slice(1), 16);
  return `rgba(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

/**
 * Տող՝ ընտրված էֆեկտով, `strength` (0–1) ուժգնությամբ.
 * «Ստվեր»՝ մուգ ստվեր տակից (ցանկացած գույնի տառերին), «Լույս»՝ տառերի իսկ գույնով լուսապսակ,
 * «Ոսկեզօծ»՝ ոսկու երանգ և մեղմ տաք լույս։
 */
export function paintLine(context: CanvasRenderingContext2D, value: string, x: number, baseline: number, size: number, color: string, effect: StoryEffect, strength = 0.5) {
  const k = Math.min(1, Math.max(0, strength));
  const fill = effect === "gold" ? goldFill(context, baseline - size * 0.8, size) : color;
  context.save();
  context.fillStyle = fill;
  if (effect === "shadow" && k > 0) {
    context.shadowColor = `rgba(0, 0, 0, ${0.25 + 0.6 * k})`;
    context.shadowBlur = size * (0.08 + 0.45 * k);
    context.shadowOffsetY = size * (0.03 + 0.07 * k);
  }
  if (effect === "glow" && k > 0) {
    context.shadowColor = rgba(color, 0.35 + 0.55 * k);
    context.shadowBlur = size * (0.15 + 0.85 * k);
    context.fillText(value, x, baseline);
    if (k > 0.6) context.fillText(value, x, baseline);
  }
  if (effect === "gold" && k > 0) {
    context.shadowColor = `rgba(214, 160, 70, ${0.2 + 0.45 * k})`;
    context.shadowBlur = size * (0.1 + 0.5 * k);
  }
  context.fillText(value, x, baseline);
  context.restore();
}

export type StoryHit = { frame: Rect; title: Rect | null };
/** Մեջտեղի օգնական գծերը (քաշելիս). x՝ ուղղահայաց գիծ, y՝ հորիզոնական։ */
export type StoryGuides = { x: boolean; y: boolean };

export function drawGuides(context: CanvasRenderingContext2D, guides: StoryGuides) {
  context.save();
  // Թույլ ցանց (երրորդներ) և մեջտեղի գծերը. կպչելու դեպքում՝ ոսկեգույն։
  context.lineWidth = 2;
  context.strokeStyle = "rgba(255, 255, 255, 0.16)";
  context.setLineDash([10, 14]);
  for (const x of [STORY_WIDTH / 3, (STORY_WIDTH * 2) / 3]) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, STORY_HEIGHT); context.stroke(); }
  for (const y of [STORY_HEIGHT / 3, (STORY_HEIGHT * 2) / 3]) { context.beginPath(); context.moveTo(0, y); context.lineTo(STORY_WIDTH, y); context.stroke(); }
  context.setLineDash([]);
  context.lineWidth = 4;
  context.strokeStyle = guides.x ? "#f0d397" : "rgba(255, 255, 255, 0.28)";
  context.beginPath(); context.moveTo(STORY_WIDTH / 2, 0); context.lineTo(STORY_WIDTH / 2, STORY_HEIGHT); context.stroke();
  context.strokeStyle = guides.y ? "#f0d397" : "rgba(255, 255, 255, 0.28)";
  context.beginPath(); context.moveTo(0, STORY_HEIGHT / 2); context.lineTo(STORY_WIDTH, STORY_HEIGHT / 2); context.stroke();
  context.restore();
}

// Ինչ է անում այս ֆայլը. Story-ի նկարչական մասերը. շերտ, ոսկեզօծ տառեր, ստվեր/լույս, օգնական գծեր։
// Մուտքը՝ app/utils/story-render.ts (կանչում է story-editor.tsx)։
