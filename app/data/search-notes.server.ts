import type { SearchMaterial } from "./search-materials";
import type { searchSavedMaterialNotes } from "./saved-materials.server";

type Saved = Awaited<ReturnType<typeof searchSavedMaterialNotes>>[number];

/** Պահված նյութը՝ որոնման արդյունքի տեսքով («Իմ նշումներից», «Իմ անկյունը»)։ */
export function savedToSearchMaterial(material: Saved): SearchMaterial {
  const category = material.noteSearchMatch?.scoreCategory;
  const details = material.noteSearchMatch?.reasons.filter((reason) => reason === "transliteration" || reason === "fuzzy") ?? [];
  return {
    id: material.id,
    title: material.title,
    telegramUrl: material.telegramUrl,
    categoryName: material.categoryName,
    categorySlug: material.categorySlug,
    numberValue: material.numberValue,
    dateValue: material.dateValue,
    publishedAt: material.publishedAt,
    mediaTypes: material.mediaTypes,
    excerpt: material.excerpt,
    contentType: material.contentType,
    preview: material.preview,
    personalNote: material.personalNote,
    searchHit: material.searchHit,
    matchReasons: ["personal-note", ...details],
    scoreCategory: category === "fuzzy" || category === "transliteration" ? category : "personal-note",
  };
}

// Ինչ է անում այս ֆայլը. պահված նյութից կազմում է որոնման արդյունք. կանչում են /search-ը և routes/search-notes.ts-ը։
