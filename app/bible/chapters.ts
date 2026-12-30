// Գրաբար (1895) հրատարակության գլուխները՝ ամեն գրքի համար
import counts from "./chapters-grabar-1895.json";

const COUNTS = counts as Record<string, number | string[]>;
const cache = new Map<string, string[]>();

/** Գլուխները՝ տպագրի հերթականությամբ. սովորաբար 1, 2, 3…, բայց Եսթերում՝ 11, 12, 1, 2, 3, 13, 4, 13-2 (13-ի շարունակությունը), 14։ */
export function chapterLabels(id: string): string[] {
  let labels = cache.get(id);
  if (!labels) {
    const value = COUNTS[id] ?? 0;
    labels = Array.isArray(value) ? value : Array.from({ length: value }, (_, i) => String(i + 1));
    cache.set(id, labels);
  }
  return labels;
}

/** Ինչպես է գլուխը գրվում էջի վրա (հասցեում՝ «13-2», էջին՝ «13»)։ */
export const chapterName = (id: string, chapter: number) => chapterLabels(id)[chapter]?.split("-")[0] ?? "";

/** Գրքեր, որոնց մի քանի գլուխը մեր աղբյուրում չկա (Եսթեր՝ 14-ից հետո, Դանիել՝ 13 և 14)։ */
export const INCOMPLETE = new Set(["ESG", "DAG"]);
export const INCOMPLETE_NOTE = "Մյուս գլուխները դեռ ավելացված չեն";

// Ինչ է անում այս ֆայլը. ասում է՝ ամեն գիրք քանի գլուխ ունի գրաբարում։ Թվերը ստեղծում է scripts/bible/build-grabar.py-ն։
