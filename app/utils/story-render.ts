// Story-ի նկարը canvas-ի վրա (միայն բրաուզերում)։ Դասավորությունը՝ story-layout.ts։
// Երկու առանձին մաս՝ վերնագիր և տեքստի շրջանակ. ամեն մեկն ունի իր չափը, գույնը, տառատեսակը և
// տակի շերտը։ Շրջանակը ընթերցողը տեղափոխում և լայնացնում/նեղացնում է, վերնագիրը՝ տեղափոխում։
// apostolic.am-ի գոտին (ներքևում) միշտ ազատ է մնում։

export { TEXT_SIZES, TITLE_SIZES, DEFAULT_STYLE, normalizeStyle, SAFE, FRAME_MIN, textPixels, titlePixels } from "./story-render/style";
export type { StoryFont, StoryEffect, PartStyle, StoryStyle, Rect, TitlePlace, StoryLayout } from "./story-render/style";
export { loadStoryFonts, loadBackground, measureBrightness, canvasBlob } from "./story-render/assets";
export type { Brightness } from "./story-render/assets";
export { defaultLayout, clampFrame, clampTitle, makeMeasure, planFor, frameHandles } from "./story-render/layout";
export type { StoryInitial, StoryPlanWithCap, Handle } from "./story-render/layout";
export type { StoryHit, StoryGuides } from "./story-render/paint";
export { drawStoryPage } from "./story-render/draw-page";

// Ինչ է անում այս ֆայլը. story-ի նկարչության մուտքը (re-export). մասերը՝ app/utils/story-render/։
// Կանչում է app/components/story-editor.tsx-ը։
