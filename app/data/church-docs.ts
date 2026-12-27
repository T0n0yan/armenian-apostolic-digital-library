// «Կարգեր և վարքեր»-ի որոնման քարտերը՝ բոլոր բաժիններից (մաքուր ֆունկցիա, թեստերի համար էլ)։
import { CHURCH_ALIASES } from "./church-aliases";
import { ETIQUETTE_TOPICS } from "./etiquette";
import { SITUATIONS, situationHref } from "./situations";
import { VESSEL_GROUPS } from "../vessels3d/items";
import { detailParts } from "../church-v3/detail-parts";
import type { FindDoc } from "../utils/church-find-core";
import { applyTextEdits, type TextEdits } from "../utils/content-edits";
import { parseGuideMore } from "../utils/guide-more";
import { GUIDE_SECTIONS, guidePath, type Guide, type GuideBlock } from "../utils/guides";

/** «⚑ Ճշտել» նշումները մնում են ինդեքսում, որ տերը «Ճշտել» կամ «⚑» որոնելով գտնի ստուգելիք տեղերը (տիրոջ որոշում, 2026-12-21)։ */
const clean = (text = "") => text.trim();
const join = (...parts: Array<string | undefined>) => parts.map((part) => clean(part)).filter(Boolean).join("\n");
const words = (href: string) => [...(CHURCH_ALIASES[href]?.aliases ?? []), ...(CHURCH_ALIASES[href]?.questions ?? [])];

export const WHEN_TITLE = "Ի՞նչ անել, երբ…";
export const FAQ_TITLE = "Հաճախ տրվող հարցեր";

/** Երկար էջի մասերն ու հարցերը («Ե՞րբ է Եկեղեցին լուծում պսակը»). ամեն մեկը բացվում է իր տեղում (#part-9, #faq-2)։ */
function detailDocs(block: GuideBlock, page: string): FindDoc[] {
  if (!block.more) return [];
  const more = parseGuideMore(block.more);
  return [
    ...detailParts(block, more).flatMap((part): FindDoc[] => "text" in part ? [{
      href: `${page}#${part.id}`, section: block.title, title: part.title, kind: "part", aliases: words(`${page}:${part.title}`), body: clean(part.text.replace(/^### /gmu, "")),
    }] : []),
    ...more.faq.map((faq, index): FindDoc => ({ href: `${page}#faq-${index}`, section: block.title, title: faq.q, kind: "faq", summary: clean(faq.a) })),
  ];
}

/** Ինդեքսի լրացուցիչ աղբյուրները. տիրոջ խմբագրումները (որ որոնումը ցույց տա նույնը, ինչ էջը)։ */
export type ChurchExtras = { edits?: TextEdits };

export function churchDocs(guides: Guide[], questions: Array<{ id: number; question: string; answer: string; status?: string }>, extras: ChurchExtras = {}): FindDoc[] {
  const docs: FindDoc[] = [];

  for (const item of applyTextEdits(SITUATIONS, extras.edits, "situation:", (situation) => situation.id)) {
    docs.push({
      href: situationHref(item), section: WHEN_TITLE, title: item.title, kind: "situation",
      aliases: [...item.aliases, ...item.questions], summary: item.short,
      body: join(...item.steps, ...item.prepare, ...(item.faq ?? []).flatMap((faq) => [faq.q, faq.a])),
    });
  }

  for (const topic of applyTextEdits(ETIQUETTE_TOPICS, extras.edits, "etiquette:", (item) => item.slug)) {
    if (topic.status === "soon") continue;
    const base = `/church/etiquette/${topic.slug}`;
    docs.push({ href: base, section: "Վարք եկեղեցում", title: topic.title, kind: "topic", aliases: words(base), summary: join(topic.description, topic.summary) });
    for (const rule of topic.rules) docs.push({ href: `${base}#${rule.id}`, section: topic.title, title: rule.title, kind: "rule", summary: clean(rule.what), body: clean([rule.why, ...(rule.more ?? []).flatMap((part) => [part.title, part.text])].join(" ")) });
    for (const [index, faq] of (topic.faq ?? []).entries()) docs.push({ href: `${base}#faq-${index}`, section: topic.title, title: faq.q, kind: "faq", summary: clean(faq.a) });
  }

  for (const guide of guides) {
    const base = guidePath(guide);
    docs.push({
      href: base, section: GUIDE_SECTIONS[guide.section] ?? "Կարգեր և վարքեր", title: guide.slug === "questions" ? FAQ_TITLE : guide.title,
      kind: "guide", aliases: words(base), summary: join(guide.description, guide.summary),
    });
    if (guide.kind !== "guide" || guide.slug === "when") continue;
    // Սպասքի էջում բլոկներ չկան, միայն 3D առարկաներ. ամեն մեկը՝ իր հղումով (?item=)
    if (guide.slug === "symbols") {
      for (const vessel of applyTextEdits(VESSEL_GROUPS, extras.edits, "vessel:", (item) => item.key)) {
        docs.push({ href: `${base}?item=${vessel.key}`, section: guide.title, title: vessel.title, kind: "block", tags: guide.title, summary: clean(vessel.text) });
      }
    }
    for (const block of guide.slug === "symbols" ? [] : guide.body.blocks) {
      const href = `${base}#${block.id}`;
      docs.push({
        href, section: guide.title, title: block.title, kind: "block", aliases: words(href), tags: guide.title,
        summary: clean(block.text), body: join(block.when, block.prepare, block.steps, block.why),
      }, ...detailDocs(block, `${base}/${block.id}`));
    }
    for (const [index, faq] of guide.body.faq.entries()) docs.push({ href: `${base}#faq-${index}`, section: guide.title, title: faq.q, kind: "faq", summary: clean(faq.a) });
  }

  for (const item of questions) {
    // Ստուգման մեջ եղած հարցը էջում «⚑ Ճշտել · Ստուգման մեջ» պիտակ ունի. որոնումն էլ է այն գտնում։
    const tags = item.status && item.status !== "published" ? "⚑ Ճշտել · Ստուգման մեջ" : undefined;
    docs.push({ href: `/church/questions#q-${item.id}`, section: FAQ_TITLE, title: item.question, kind: "question", tags, summary: clean(item.answer) });
  }

  return docs;
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի որոնման փաստաթղթերը (իրավիճակներ, վարվելակարգ՝ տիրոջ խմբագրումներով,
// ուղեցույցներ, շարականներ, հարցեր). կանչում են church-index.server.ts-ը և թեստերը։
