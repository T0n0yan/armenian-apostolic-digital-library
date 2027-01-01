// «Կարգեր և վարքեր»-ի որոնման ինդեքսը (JSON)՝ բրաուզերում որոնելու համար (`/api/church-index`)։
// Բովանդակությունը բազայում է (ուղեցույցներ, ՀՏՀ) և կոդում (վարք, իրավիճակներ), ուստի ինդեքսը
// հավաքվում է սերվերում և պահվում հիշողության մեջ, իսկ բրաուզերը այն բեռնում է մեկ անգամ (🔍 սեղմելիս)։
import { churchDocs } from "./church-docs";
import { listOverrides } from "./calendar.server";
import { loadTextEdits } from "./content-edits.server";
import { listGuides } from "./guides.server";
import { remember } from "./memory-cache.server";
import { listQuestions } from "./questions.server";
import { yearFeasts } from "../utils/church-calendar";
import type { FindDoc, FindFeast } from "../utils/church-find-core";

export async function churchIndex(db: D1Database, day: string): Promise<{ docs: FindDoc[]; feasts: FindFeast[] }> {
  const year = Number(day.slice(0, 4));
  const [guides, questions, overrides, edits] = await Promise.all([
    remember(db, "church-guides", 60_000, () => listGuides(db)),
    remember(db, "church-questions", 60_000, () => listQuestions(db)),
    remember(db, `calendar-${year}`, 600_000, () => listOverrides(db, year)).catch(() => []),
    remember(db, "church-text-edits", 60_000, () => loadTextEdits(db, "situation:", "etiquette:", "vessel:")),
  ]);
  return { docs: churchDocs(guides, questions, { edits }), feasts: churchFeasts(year, overrides) };
}

/** Տոները՝ այս և հաջորդ տարվա (տարվա վերջում «Ծնունդ»-ը հունվարին է)։ */
export function churchFeasts(year: number, overrides: Parameters<typeof yearFeasts>[1] = []): FindFeast[] {
  return [...yearFeasts(year, overrides), ...yearFeasts(year + 1, overrides)]
    .filter((entry) => entry.kind !== "fast")
    .map(({ title, day, kind }) => ({ title, day, kind, aliases: FEAST_ALIASES[title] }));
}

/** Տոների կարճ անունները, ինչպես մարդիկ են գրում։ */
const FEAST_ALIASES: Record<string, string[]> = {
  "Կաղանդ, Տարեմուտ": ["Կաղանդ", "Տարեմուտ", "Ամանոր", "Նոր տարի"],
  "Սուրբ Ծնունդ և Աստվածահայտնություն": ["Սուրբ Ծնունդ", "Ծնունդ", "Աստվածահայտնություն"],
  "Սուրբ Զատիկ (Հարություն)": ["Զատիկ", "Հարություն", "Սուրբ Հարություն"],
  "Պայծառակերպություն (Վարդավառ)": ["Վարդավառ"],
  "Աստվածածնի Վերափոխում և Խաղողօրհնեք": ["Վերափոխում"],
  "Հոգեգալուստ (Պենտեկոստե)": ["Հոգեգալուստ"],
  "Նոր կիրակի (Կրկնազատիկ)": ["Կրկնազատիկ"],
  "Տյառնընդառաջ": ["Տրնդեզ", "Տեառնընդառաջ"],
};

// Ինչ է անում այս ֆայլը. կառուցում է «Կարգեր և վարքեր»-ի որոնման ցանկը (նյութեր և տոներ՝ իրենց կարճ անուններով)։
