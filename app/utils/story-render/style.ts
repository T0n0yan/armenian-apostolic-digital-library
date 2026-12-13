import { STORY_SCALE, STORY_WIDTH, type StoryAlign } from "../story-layout";

export type StoryFont = "book" | "serif";
/** Տառերի էֆեկտը. «gold»-ը (ոսկեզօծ) ունի իր գույնը։ Ուժգնությունը՝ `strength`։ */
export type StoryEffect = "none" | "shadow" | "glow" | "gold";

export type PartStyle = {
  /** Չափը «պիքսելներով» (հեռախոսի էկրանի պես). նկարում՝ ×3։ */
  size: number;
  /** "auto"՝ ֆոնի հակառակ գույնը հենց այդ մասի տակ։ */
  color: "auto" | string;
  font: StoryFont;
  /** Տակի շերտի ուժը՝ 0 (չկա) – 1 (խիտ)։ */
  shade: number;
  effect: StoryEffect;
  /** Էֆեկտի ուժգնությունը՝ 0–1 (ստվերի խտություն, լույսի լայնություն, ոսկու փայլ)։ */
  strength: number;
};

export type StoryStyle = {
  title: PartStyle & { show: boolean };
  /** `ornate`՝ աղոթքի առաջին տառը թռչնագրով։ */
  text: PartStyle & { align: StoryAlign; ornate: boolean };
};

export const TEXT_SIZES = { min: 10, max: 24, start: 16 };
export const TITLE_SIZES = { min: 12, max: 32, start: 21 };

export const DEFAULT_STYLE: StoryStyle = {
  title: { show: true, size: TITLE_SIZES.start, color: "auto", font: "serif", shade: 0, effect: "gold", strength: 0.4 },
  text: { size: TEXT_SIZES.start, color: "auto", font: "book", shade: 0, effect: "shadow", strength: 0.35, align: "center", ornate: true },
};

/** Պահված հին կարգավորումները (շերտը 0/1/2 էր)՝ նոր ձևի։ */
export function normalizeStyle(value: Partial<StoryStyle> | undefined): StoryStyle {
  const part = <T extends PartStyle>(base: T, saved: Partial<T> | undefined): T => {
    const merged = { ...base, ...saved };
    const shade = typeof merged.shade === "number" ? merged.shade : 0;
    const strength = typeof merged.strength === "number" ? Math.min(1, Math.max(0, merged.strength)) : base.strength;
    return { ...merged, shade: shade > 1 ? shade / 2 : Math.max(0, shade), strength };
  };
  return { title: part(DEFAULT_STYLE.title, value?.title), text: part(DEFAULT_STYLE.text, value?.text) };
}

export type Rect = { left: number; top: number; width: number; height: number };
/** Վերնագրի տեղը՝ նրա մեջտեղը (x) և վերևը (y)։ */
export type TitlePlace = { x: number; y: number };
export type StoryLayout = { frame: Rect; title: TitlePlace };

export const FAMILY: Record<StoryFont, string> = {
  book: '"Arian Grqi", "Noto Serif Armenian", Georgia, serif',
  serif: '"Noto Serif Armenian", Georgia, serif',
};
export const TITLE_WEIGHT: Record<StoryFont, number> = { book: 400, serif: 600 };
export const ORNATE_FAMILY = '"Trchnatar Birds Color", "Noto Serif Armenian", serif';
/** Զարդատառը զբաղեցնում է 2 տող։ */
export const CAP_LINES = 2;
/** Ազատ գոտին. վերևում՝ story-ի կոճակները, ներքևում՝ apostolic.am-ը։ */
export const SAFE = { left: 36, right: STORY_WIDTH - 36, top: 110, bottom: 1715 };
export const FRAME_MIN = { width: 320, height: 180 };
export const SHADE_PAD = 40;
export const TITLE_GAP = 34;

export const textPixels = (style: StoryStyle) => style.text.size * STORY_SCALE;
export const titlePixels = (style: StoryStyle) => style.title.size * STORY_SCALE;
export const titleBlock = (style: StoryStyle) => titlePixels(style) * 1.25 + 22;

// Ինչ է անում այս ֆայլը. Story-ի ոճը. տառատեսակ, չափեր, էֆեկտներ, ազատ գոտին (SAFE) և հին կարգավորումների փոխարկումը։
// Մուտքը՝ app/utils/story-render.ts (կանչում է story-editor.tsx)։
