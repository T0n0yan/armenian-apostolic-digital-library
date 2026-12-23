// «Կարգեր և վարքեր»-ի հասցեները sitemap-ի համար. ամեն հասցե՝ մեկ անգամ (առաջինը մնում է)։
import { buildDecks } from "../church-v3/decks.server";
import { CHURCH_SECTIONS, churchSectionPath } from "./church-sections";
import { readyEtiquetteTopics } from "./etiquette";
import { listGuides } from "./guides.server";
import { SITUATIONS } from "./situations";

export type SitemapPath = { path: string; changed?: string | null; priority: string };

export async function churchSitemapPaths(db: D1Database): Promise<SitemapPath[]> {
  const guides = await listGuides(db);
  const paths: SitemapPath[] = [
    { path: "/church", priority: "0.7" },
    ...["/church/etiquette", "/church/when", "/church/questions", "/church/calendar"].map((path) => ({ path, priority: "0.6" })),
    ...CHURCH_SECTIONS.map((section) => ({ path: churchSectionPath(section.key), priority: "0.6" })),
    // Բաժինների բոլոր էջերը, նաև առանձին էջ դարձած մասերը (/church/rites/matagh)
    ...Object.values(buildDecks(CHURCH_SECTIONS, guides)).flat().filter((slide) => !slide.out).map((slide) => ({ path: slide.to, priority: "0.6" })),
    ...SITUATIONS.filter((item) => !item.home).map((item) => ({ path: `/church/when/${item.id}`, priority: "0.6" })),
    ...readyEtiquetteTopics().map((topic) => ({ path: `/church/etiquette/${topic.slug}`, priority: "0.6" })),
    ...guides.filter((guide) => guide.kind === "guide").flatMap((guide) => [
      { path: `/church/${guide.slug}`, changed: guide.updatedAt, priority: "0.6" },
      ...guide.body.blocks.filter((block) => block.more && guide.slug !== "symbols").map((block) => ({ path: `/church/${guide.slug}/${block.id}`, changed: guide.updatedAt, priority: "0.5" })),
    ]),
  ];
  const seen = new Set<string>();
  return paths.filter((item) => !seen.has(item.path) && Boolean(seen.add(item.path)));
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի բոլոր հրապարակային հասցեները (բաժիններ, թեմաներ, ուղեցույցներ,
// շարականներ, տոնացույց, ՀՏՀ)՝ առանց կրկնության. կանչում է sitemap.ts-ը։
