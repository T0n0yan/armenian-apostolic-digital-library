// «Կարգեր և վարքեր»-ի որոնման քարտերը՝ բոլոր բաժիններից (մաքուր ֆունկցիա, թեստերի համար էլ)։
import { CHURCH_ALIASES } from "./church-aliases";
import { ETIQUETTE_TOPICS } from "./etiquette";
import { SITUATIONS, situationHref } from "./situations";
import type { FindDoc } from "../utils/church-find-core";
import { applyTextEdits, type TextEdits } from "../utils/content-edits";
import { GUIDE_SECTIONS, guidePath, type Guide } from "../utils/guides";
import { HOURS, type Hymn } from "../utils/hymns";
import { BLOCK_VESSEL } from "../vessels3d/items";

/** Ներքին նշումները (⚑ Ճշտել) որոնման հատվածում չեն երևում։ */
const clean = (text = "") => text.replace(/\s*⚑\s*Ճշտել\.?/g, "").trim();
const join = (...parts: Array<string | undefined>) => parts.map((part) => clean(part)).filter(Boolean).join("\n");
const words = (href: string) => [...(CHURCH_ALIASES[href]?.aliases ?? []), ...(CHURCH_ALIASES[href]?.questions ?? [])];

export const WHEN_TITLE = "Ի՞նչ անել, երբ…";
export const FAQ_TITLE = "Հաճախ տրվող հարցեր";
const HYMNAL_TITLE = "Շարականներ";
/** Շարականի տեքստից ինդեքսում՝ միայն սկիզբը (ամբողջը ինդեքսը կծանրացներ, իսկ մարդը փնտրում է սկզբով կամ անունով)։ */
const HYMN_TEXT = 400;

/** Ինդեքսի լրացուցիչ աղբյուրները. տիրոջ խմբագրումները (որ որոնումը ցույց տա նույնը, ինչ էջը) և շարականները։ */
export type ChurchExtras = { edits?: TextEdits; hymns?: Array<Pick<Hymn, "id" | "title" | "feast" | "hour" | "mode" | "performer" | "grabar" | "ashkharhabar">> };

export function churchDocs(guides: Guide[], questions: Array<{ id: number; question: string; answer: string }>, extras: ChurchExtras = {}): FindDoc[] {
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
    for (const block of guide.body.blocks) {
      // Սպասքի էջում բլոկների տեքստը չկա, կա 3D. հղումը բացում է 3D առարկան, իսկ 3D չունեցողը՝ էջը
      const href = guide.slug === "symbols" && !BLOCK_VESSEL[block.id] ? base : `${base}#${block.id}`;
      docs.push({
        href, section: guide.title, title: block.title, kind: "block", aliases: words(href), tags: guide.title,
        summary: clean(block.text), body: join(block.when, block.prepare, block.steps, block.why),
      });
    }
    for (const [index, faq] of guide.body.faq.entries()) docs.push({ href: `${base}#faq-${index}`, section: guide.title, title: faq.q, kind: "faq", summary: clean(faq.a) });
  }

  const hymns = extras.hymns ?? [];
  if (hymns.length) docs.push({ href: "/church/hymnal", section: "Կարգեր և վարքեր", title: HYMNAL_TITLE, kind: "guide", aliases: words("/church/hymnal"), summary: "Շարականները՝ ըստ տոնի և ժամի" });
  for (const hymn of hymns) {
    docs.push({
      href: `/church/hymnal/${hymn.id}`, section: HYMNAL_TITLE, title: hymn.title, kind: "hymn",
      tags: [hymn.feast, hymn.hour ? HOURS[hymn.hour] : "", hymn.mode, hymn.performer].filter(Boolean).join(" · "),
      summary: clean(hymn.ashkharhabar).slice(0, HYMN_TEXT), body: clean(hymn.grabar).slice(0, HYMN_TEXT),
    });
  }

  for (const item of questions) docs.push({ href: `/church/questions#q-${item.id}`, section: FAQ_TITLE, title: item.question, kind: "question", summary: clean(item.answer) });

  return docs;
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի որոնման փաստաթղթերը (իրավիճակներ, վարվելակարգ՝ տիրոջ խմբագրումներով,
// ուղեցույցներ, շարականներ, հարցեր). կանչում են church-index.server.ts-ը և թեստերը։
