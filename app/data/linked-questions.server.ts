// «Բոլոր հարցերը»՝ հարցերը, որ ապրում են այլ էջերում (ուղեցույցների «Հաճախ հարցնում են», խորհուրդների
// «Հարցեր և առարկություններ», «Վարք եկեղեցում»-ի հարցերը)։ Տիրոջ որոշում (2026-12-15)՝ /church/questions-ում լինեն բոլոր հարցերը։
import { loadTextEdits } from "./content-edits.server";
import { listGuides } from "./guides.server";
import { ETIQUETTE_TOPICS, POPULAR_QUESTIONS } from "./etiquette";
import { CHURCH_SECTIONS, type ChurchSectionKey } from "./church-sections";
import type { Guide } from "../utils/guides";
import { applyTextEdits, type TextEdits } from "../utils/content-edits";
import { parseGuideMore } from "../utils/guide-more";

export type LinkedQuestion = { q: string; a: string; href: string };
export type LinkedGroup = { key: ChurchSectionKey; title: string; items: LinkedQuestion[] };

const norm = (text: string) => text.toLocaleLowerCase("hy").replace(/[՞՛՜«»().,։:]/gu, "").replace(/\s+/gu, " ").trim();

/** Մեկ ուղեցույցի հարցերը. էջի «Հաճախ հարցնում են» և ամեն բլոկի «Մանրամասն» էջի հարցերը։ */
function guideQuestions(guide: Guide): LinkedQuestion[] {
  const base = `/church/${guide.slug}`;
  const own = guide.body.faq.map((item, index) => ({ q: item.q, a: item.a, href: `${base}#faq-${index}` }));
  const more = guide.body.blocks.flatMap((block) => block.more
    ? parseGuideMore(block.more).faq.map((item) => ({ q: item.q, a: item.a, href: `${base}/${block.id}#detail-faq` }))
    : []);
  return [...own, ...more];
}

/** «Վարք եկեղեցում»-ի հարցերը. թեմաների ՀՏՀ և հաճախ տրվող հարցերը (պատասխանը՝ կանոնի «Ինչ անել»-ից, տիրոջ խմբագրումներով)։ */
function etiquetteQuestions(edits: TextEdits): LinkedQuestion[] {
  const topics = applyTextEdits(ETIQUETTE_TOPICS, edits, "etiquette:", (topic) => topic.slug);
  const popular = POPULAR_QUESTIONS.flatMap(([q, slug, id]) => {
    const rule = topics.find((topic) => topic.slug === slug)?.rules.find((item) => item.id === id);
    return rule ? [{ q, a: rule.what, href: `/church/etiquette/${slug}#${id}` }] : [];
  });
  const faq = topics.flatMap((topic) => (topic.faq ?? []).map((item, index) => ({ q: item.q, a: item.a, href: `/church/etiquette/${topic.slug}#faq-${index}` })));
  return [...popular, ...faq];
}

/** Բաժիններով խմբավորված, առանց կրկնության (նաև առանց ընտրված ՀՏՀ-ում արդեն եղած հարցերի)։ */
export async function listLinkedQuestions(db: D1Database, skip: string[]): Promise<LinkedGroup[]> {
  const [guides, edits] = await Promise.all([listGuides(db).catch(() => [] as Guide[]), loadTextEdits(db, "etiquette:")]);
  const seen = new Set(skip.map(norm));
  const unique = (items: LinkedQuestion[]) => items.filter((item) => {
    const key = norm(item.q);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return CHURCH_SECTIONS.map(({ key, title }) => {
    const fromGuides = guides.filter((guide) => guide.section === key && guide.kind === "guide").flatMap(guideQuestions);
    const items = unique([...fromGuides, ...(key === "conduct" ? etiquetteQuestions(edits) : [])]);
    return { key, title, items };
  }).filter((group) => group.items.length);
}

// Ինչ է անում այս ֆայլը. հավաքում է «Կարգեր և վարքեր»-ի բոլոր էջերի հարցերը (ուղեցույցներ, խորհուրդների մանրամասներ,
// «Վարք եկեղեցում»)՝ բաժիններով. կանչում է /church/questions-ը (church-v3/asks.tsx)։
