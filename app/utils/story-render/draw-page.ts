import type { StoryBackground } from "../story-backgrounds";
import { LINE_HEIGHT, PARAGRAPH_GAP, STORY_HEIGHT, STORY_WIDTH } from "../story-layout";
import { type Brightness, luminance } from "./assets";
import { type StoryPlanWithCap, clampTitle, frameHandles, titleWidth } from "./layout";
import { type StoryGuides, type StoryHit, colorsFor, drawGuides, drawShade, grow, paintLine, rgba, roundedRect } from "./paint";
import { FAMILY, ORNATE_FAMILY, type Rect, SAFE, SHADE_PAD, type StoryLayout, type StoryStyle, TITLE_WEIGHT, titleBlock, titlePixels } from "./style";

/** Նկարում է մեկ էջը։ Վերադարձնում է վերնագրի և շրջանակի տեղերը (քաշելու համար)։ */
export function drawStoryPage(context: CanvasRenderingContext2D, options: {
  background: StoryBackground;
  image: HTMLImageElement | null;
  brightness: Brightness | null;
  style: StoryStyle;
  layout: StoryLayout;
  plan: StoryPlanWithCap;
  page: number;
  title: string;
  /** Խմբագրում՝ եզրագծեր և շրջանակի չափը փոխելու կետեր։ */
  outline?: "title" | "text" | null;
  guides?: StoryGuides | null;
}): StoryHit {
  const { background, image, brightness, style, layout, plan, page, title, outline, guides } = options;
  const frame = layout.frame;
  const size = plan.size;
  const lines = plan.pages[page]?.lines ?? [];
  context.save();
  context.clearRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  if (image) {
    context.drawImage(image, 0, 0, STORY_WIDTH, STORY_HEIGHT);
  } else {
    // Նկարը չբեռնվեց. նույն տոնի պարզ ֆոն և apostolic.am-ը։
    context.fillStyle = background.tone === "dark" ? "#22142e" : "#ecdcb8";
    context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    context.textAlign = "center";
    context.fillStyle = background.tone === "dark" ? "#d9b56f" : "#7a5a2e";
    context.font = `400 44px ${FAMILY.serif}`;
    context.fillText("apostolic.am", STORY_WIDTH / 2, 1790);
  }
  if (guides) drawGuides(context, guides);
  context.textBaseline = "alphabetic";

  // Վերնագիր (և էջի համարը)
  let titleRect: Rect | null = null;
  const header = title;
  if (style.title.show) {
    const pixels = titlePixels(style);
    const width = titleWidth(context, header, style);
    const place = clampTitle(layout.title, width, style);
    titleRect = { left: place.x - width / 2, top: place.y, width, height: titleBlock(style) };
    const color = colorsFor(style.title, titleRect, brightness, background.tone, true);
    drawShade(context, grow(titleRect, SHADE_PAD * 0.7), style.title.shade, style.title.effect !== "gold" && luminance(color) < 128);
    context.textAlign = "center";
    context.font = `${TITLE_WEIGHT[style.title.font]} ${pixels}px ${FAMILY[style.title.font]}`;
    let shown = header;
    while (shown.length > 4 && context.measureText(shown).width > SAFE.right - SAFE.left) shown = `${shown.slice(0, -2)}…`;
    paintLine(context, shown, place.x, place.y + pixels, pixels, color, style.title.effect, style.title.strength);
    // Բարակ գիծ վերնագրի տակ՝ եզրերից մարող
    const line = context.createLinearGradient(place.x - 70, 0, place.x + 70, 0);
    const lineColor = style.title.effect === "gold" ? "232, 197, 127" : luminance(color) < 128 ? "110, 31, 43" : "232, 197, 127";
    line.addColorStop(0, `rgba(${lineColor}, 0)`);
    line.addColorStop(0.5, `rgba(${lineColor}, 0.9)`);
    line.addColorStop(1, `rgba(${lineColor}, 0)`);
    context.fillStyle = line;
    context.fillRect(place.x - 70, place.y + pixels * 1.25 + 14, 140, 3);
  }

  // Տեքստ. շրջանակի մեջ, ուղղահայաց՝ մեջտեղում
  const capHeight = plan.initial && page === 0 ? size * LINE_HEIGHT * 2 : 0;
  const height = Math.max(plan.pages[page]?.height ?? 0, capHeight);
  const top = frame.top + Math.max(0, (frame.height - height) / 2);
  const textArea = { left: frame.left, top, width: frame.width, height: Math.max(height, size) };
  const color = colorsFor(style.text, textArea, brightness, background.tone, false);
  // Շերտը գրկում է հենց տեքստը (ոչ թե ամբողջ շրջանակը), որ կարճ տեքստի տակ դատարկ տեղ չմնա։
  const textBlock = { left: frame.left, top, width: frame.width, height: Math.max(height, size * LINE_HEIGHT) };
  drawShade(context, grow(textBlock, SHADE_PAD), style.text.shade, style.text.effect !== "gold" && luminance(color) < 128);
  // Էջի համարը (1/2)՝ տեքստի տակ, շերտից դուրս. տեղ չլինելու դեպքում՝ տեքստից վերև։
  if (plan.pages.length > 1) {
    context.textAlign = "center";
    context.font = `600 34px ${FAMILY.serif}`;
    const below = textBlock.top + textBlock.height + SHADE_PAD + 48;
    const y = below <= SAFE.bottom + 20 ? below : Math.max(SAFE.top + 34, textBlock.top - SHADE_PAD - 22);
    paintLine(context, `${page + 1} / ${plan.pages.length}`, frame.left + frame.width / 2, y, 34, color, "shadow", 0.4);
  }
  // Տողերի տեղը։ Զարդատառը կպած է իր կողքի տողերին. մեջտեղով հավասարեցնելիս «զարդատառ + տողեր»
  // խումբը միասին է կենտրոնացվում, այլ ոչ թե տառը մնում է շրջանակի ձախ եզրին։
  context.font = `400 ${size}px ${FAMILY[style.text.font]}`;
  const center = style.text.align === "center";
  const capped = page === 0 && plan.initial ? lines.filter((entry) => entry.indent > 0) : [];
  let capLeft = frame.left;
  let cappedLeft = frame.left + (plan.initial?.width ?? 0);
  let cappedWidth = frame.width - (plan.initial?.width ?? 0);
  if (plan.initial && capped.length && center) {
    const widest = Math.max(...capped.map((entry) => context.measureText(entry.text).width));
    const group = plan.initial.width + widest;
    capLeft = frame.left + (frame.width - group) / 2;
    cappedLeft = capLeft + plan.initial.width;
    cappedWidth = widest;
  }
  if (plan.initial && page === 0) {
    context.save();
    context.textAlign = "left";
    context.font = `400 ${plan.initial.size}px ${ORNATE_FAMILY}`;
    context.fillStyle = color;
    context.fillText(plan.initial.letter, capLeft + plan.initial.left, top + size * 0.12 + plan.initial.ascent);
    context.restore();
  }
  context.font = `400 ${size}px ${FAMILY[style.text.font]}`;
  context.textAlign = center ? "center" : "left";
  let y = top;
  lines.forEach((entry, index) => {
    if (index > 0 && entry.paragraphStart) y += size * PARAGRAPH_GAP;
    const beside = entry.indent > 0 && plan.initial && page === 0;
    const left = beside ? cappedLeft : frame.left;
    const width = beside ? cappedWidth : frame.width;
    // Զարդատառի կողքի տողերը սկսվում են հենց տառից հետո (ինչպես կայքում)։
    context.textAlign = center && !beside ? "center" : "left";
    const x = center && !beside ? left + width / 2 : left;
    paintLine(context, entry.text, x, y + size * (LINE_HEIGHT / 2 + 0.33), size, color, style.text.effect, style.text.strength);
    y += size * LINE_HEIGHT;
  });

  if (outline !== undefined) {
    const darkText = luminance(color) < 128;
    const stroke = (rect: Rect, active: boolean) => {
      context.setLineDash(active ? [] : [14, 12]);
      context.lineWidth = active ? 5 : 3;
      context.strokeStyle = active ? "#e2c27e" : darkText ? "rgba(60, 30, 20, 0.45)" : "rgba(255, 245, 220, 0.55)";
      roundedRect(context, rect, 16);
      context.stroke();
    };
    if (titleRect) stroke(grow(titleRect, 14), outline === "title");
    stroke(frame, outline === "text");
    // Շրջանակի չափը փոխելու կետերը՝ կողքերին և անկյունում։
    if (outline === "text") {
      context.setLineDash([]);
      for (const [hx, hy] of frameHandles(frame)) {
        context.beginPath();
        context.arc(hx, hy, 22, 0, Math.PI * 2);
        context.fillStyle = "#e2c27e";
        context.fill();
        context.lineWidth = 4;
        context.strokeStyle = "#2a1708";
        context.stroke();
      }
    }
  }
  context.restore();
  return { frame, title: titleRect };
}

// Ինչ է անում այս ֆայլը. Story-ի մեկ էջի ամբողջ նկարը (drawStoryPage)՝ մյուս մասերի օգնությամբ։
// Մուտքը՝ app/utils/story-render.ts (կանչում է story-editor.tsx)։
