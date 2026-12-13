import type { StoryBackground } from "../story-backgrounds";
import { LINE_HEIGHT, type StoryPlan, planStory } from "../story-layout";
import { CAP_LINES, FAMILY, FRAME_MIN, ORNATE_FAMILY, type Rect, SAFE, type StoryFont, type StoryLayout, type StoryStyle, TITLE_GAP, TITLE_WEIGHT, type TitlePlace, textPixels, titleBlock, titlePixels } from "./style";

/** Սկզբնական դասավորությունը՝ ձևավորման տարածքում. վերնագիրը վերևում, տակը՝ տեքստի շրջանակը։ */
export function defaultLayout(background: StoryBackground, style: StoryStyle): StoryLayout {
  const { box } = background.design;
  const reserve = style.title.show ? titleBlock(style) + TITLE_GAP : 0;
  return {
    title: { x: (box.left + box.right) / 2, y: box.top },
    frame: { left: box.left, top: box.top + reserve, width: box.right - box.left, height: box.bottom - box.top - reserve },
  };
}

/** Շրջանակը մնում է ազատ գոտում և չի փոքրանում նվազագույնից։ */
export function clampFrame(frame: Rect): Rect {
  const width = Math.min(Math.max(frame.width, FRAME_MIN.width), SAFE.right - SAFE.left);
  const height = Math.min(Math.max(frame.height, FRAME_MIN.height), SAFE.bottom - SAFE.top);
  const left = Math.min(Math.max(frame.left, SAFE.left), SAFE.right - width);
  const top = Math.min(Math.max(frame.top, SAFE.top), SAFE.bottom - height);
  return { left, top, width, height };
}

export function clampTitle(place: TitlePlace, width: number, style: StoryStyle): TitlePlace {
  const half = Math.min(width, SAFE.right - SAFE.left) / 2;
  return {
    x: Math.min(Math.max(place.x, SAFE.left + half), SAFE.right - half),
    y: Math.min(Math.max(place.y, SAFE.top), SAFE.bottom - titleBlock(style)),
  };
}

export function makeMeasure(context: CanvasRenderingContext2D, font: StoryFont) {
  return (value: string, size: number) => {
    context.font = `400 ${size}px ${FAMILY[font]}`;
    return context.measureText(value).width;
  };
}

const frameBox = (frame: Rect) => ({ left: frame.left, right: frame.left + frame.width, top: frame.top, bottom: frame.top + frame.height });

export type StoryInitial = { letter: string; size: number; width: number; ascent: number; left: number };
export type StoryPlanWithCap = StoryPlan & { initial: StoryInitial | null };

/** Աղոթքի առաջին տառը (եթե զարդատառը միացված է)՝ առանձնացված տեքստից։ */
function splitInitial(text: string) {
  const index = text.search(/\p{L}/u);
  if (index < 0 || /[\p{L}]/u.test(text.slice(0, index))) return null;
  return { letter: text[index], rest: text.slice(0, index) + text.slice(index + 1) };
}

export function planFor(context: CanvasRenderingContext2D, text: string, style: StoryStyle, frame: Rect, ornate = false): StoryPlanWithCap {
  const size = textPixels(style);
  const split = ornate && style.text.ornate ? splitInitial(text) : null;
  if (!split) return { ...planStory(text, size, frameBox(frame), makeMeasure(context, style.text.font)), initial: null };
  // Թռչնատառի պատկերը տառատեսակի մեջ փոքր է իր չափից. չափում ենք իրական բարձրությունը և
  // մեծացնում, որ զբաղեցնի ուղիղ CAP_LINES տող։
  context.font = `400 100px ${ORNATE_FAMILY}`;
  const probe = context.measureText(split.letter);
  const glyph = (probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent) || 60;
  const target = size * LINE_HEIGHT * CAP_LINES - size * 0.2;
  const capSize = Math.round((target / glyph) * 100);
  const scale = capSize / 100;
  const width = ((probe.actualBoundingBoxRight + probe.actualBoundingBoxLeft) || probe.width) * scale + size * 0.4;
  const plan = planStory(split.rest, size, frameBox(frame), makeMeasure(context, style.text.font), { width, lines: CAP_LINES });
  return { ...plan, initial: { letter: split.letter, size: capSize, width, ascent: probe.actualBoundingBoxAscent * scale, left: probe.actualBoundingBoxLeft * scale } };
}

export function titleWidth(context: CanvasRenderingContext2D, value: string, style: StoryStyle) {
  context.font = `${TITLE_WEIGHT[style.title.font]} ${titlePixels(style)}px ${FAMILY[style.title.font]}`;
  return Math.min(context.measureText(value).width, SAFE.right - SAFE.left);
}

export type Handle = "left" | "right" | "bottom" | "top" | "corner";

/** Չափը փոխելու կետերը. ձախ, աջ, վերև, ներքև և ներքևի աջ անկյուն։ */
export function frameHandles(frame: Rect): Array<[number, number, Handle]> {
  const right = frame.left + frame.width;
  const bottom = frame.top + frame.height;
  const middleY = frame.top + frame.height / 2;
  const middleX = frame.left + frame.width / 2;
  return [[frame.left, middleY, "left"], [right, middleY, "right"], [middleX, frame.top, "top"], [middleX, bottom, "bottom"], [right, bottom, "corner"]];
}

// Ինչ է անում այս ֆայլը. Story-ի դասավորությունը. սկզբնական տեղերը, շրջանակի և վերնագրի սահմանները, տեքստի պլանը, չափի կետերը։
// Մուտքը՝ app/utils/story-render.ts (կանչում է story-editor.tsx)։
