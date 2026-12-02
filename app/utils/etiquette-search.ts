import { matchSearchableText, parseTelegramSearchQuery } from "../../shared/telegram-search";
import { ETIQUETTE_TOPICS } from "../data/etiquette";
import { guidePath, type Guide } from "./guides";

/** Ուղեցույցի այն մասը, որ պետք է որոնմանը (սերվերից)։ */
export type SearchableGuide = Pick<Guide, "slug" | "title" | "kind" | "link" | "body">;

export type EtiquetteHit = { href: string; title: string; text: string; topic: string; rank: number };

/**
 * «Վարք եկեղեցում»-ի որոնում՝ նույն կանոններով, ինչ կայքի որոնումը (վերջավորություններ,
 * դասական ուղղագրություն, լատինատառ)։ Վերնագրում գտնվածը առաջ է։
 */
export function searchEtiquette(query: string, limit = 20, guides: SearchableGuide[] = [], questions: Array<{ id: number; question: string; answer: string }> = []): EtiquetteHit[] {
  const parsed = parseTelegramSearchQuery(query);
  if (!parsed.normalized) return [];
  const hits: EtiquetteHit[] = [];
  const score = (title: string, ...rest: Array<string | undefined>) =>
    matchSearchableText(title, parsed) ? 2 : rest.some((value) => value && matchSearchableText(value, parsed)) ? 1 : 0;
  for (const topic of ETIQUETTE_TOPICS) {
    if (topic.status === "soon") continue;
    const base = `/church/etiquette/${topic.slug}`;
    for (const rule of topic.rules) {
      const rank = score(rule.title, rule.what, rule.why, ...(rule.more ?? []).flatMap((part) => [part.title, part.text]), topic.title);
      if (rank) hits.push({ href: `${base}#${rule.id}`, title: rule.title, text: rule.what, topic: topic.title, rank });
    }
    for (const [index, item] of (topic.faq ?? []).entries()) {
      const rank = score(item.q, item.a);
      if (rank) hits.push({ href: `${base}#faq-${index}`, title: item.q, text: item.a, topic: topic.title, rank });
    }
  }
  // Ուղեցույցի էջերը (Հիշատակության օրեր և այլն)։
  for (const guide of guides) {
    if (guide.kind !== "guide") continue;
    const base = guidePath(guide);
    for (const block of guide.body.blocks) {
      const rank = score(block.title, block.text, block.when, block.why, block.prepare, block.steps, guide.title);
      if (rank) hits.push({ href: `${base}#${block.id}`, title: block.title, text: block.text, topic: guide.title, rank });
    }
    for (const [index, item] of guide.body.faq.entries()) {
      const rank = score(item.q, item.a);
      if (rank) hits.push({ href: `${base}#faq-${index}`, title: item.q, text: item.a, topic: guide.title, rank });
    }
  }
  for (const item of questions) {
    const rank = score(item.question, item.answer);
    if (rank) hits.push({ href: `/church/questions#q-${item.id}`, title: item.question, text: item.answer, topic: "Հարց ու պատասխան", rank });
  }
  return hits.sort((left, right) => right.rank - left.rank).slice(0, limit);
}

/** Բաժնի բոլոր տեքստերը՝ «Գուցե նկատի ունեիք…»-ի բառարանի համար։ */
export function churchSearchTexts(guides: SearchableGuide[], questions: Array<{ question: string; answer: string }>) {
  const texts: string[] = [];
  for (const topic of ETIQUETTE_TOPICS) {
    texts.push(topic.title);
    for (const rule of topic.rules) texts.push(rule.title, rule.what, rule.why ?? "");
    for (const item of topic.faq ?? []) texts.push(item.q, item.a);
  }
  for (const guide of guides) {
    texts.push(guide.title);
    for (const block of guide.body.blocks) texts.push(block.title, block.text, block.when ?? "", block.why ?? "", block.prepare ?? "", block.steps ?? "");
    for (const item of guide.body.faq) texts.push(item.q, item.a);
  }
  for (const item of questions) texts.push(item.question, item.answer);
  return texts.filter(Boolean);
}
