import { matchSearchableText, parseTelegramSearchQuery } from "../../shared/telegram-search";
import { ETIQUETTE_TOPICS } from "../data/etiquette";
import { guidePath, type Guide } from "./guides";

/** Ուղեցույցի այն մասը, որ պետք է որոնմանը (սերվերից)։ */
export type SearchableGuide = Pick<Guide, "slug" | "title" | "kind" | "link" | "body">;

/** [սկիզբ, վերջ]՝ ընդգծվող մասը տեքստում (UTF-16 դիրքեր)։ */
export type TextMark = [number, number];

export type EtiquetteHit = {
  href: string; title: string; text: string; topic: string; rank: number;
  /** Գտնված բառը վերնագրում / տեքստի հատվածում՝ ընդգծելու համար */
  titleMark?: TextMark; textMark?: TextMark;
  /** Ինչ վառել բացված էջում (find-flash). հայերեն որոնման բառը կամ գտնված բառաձևը */
  find?: string;
};

/**
 * Եկեղեցական հոմանիշներ. «քավոր» բառը բովանդակության մեջ գրված է «կնքահայր» և այլն։
 * Բանալին և արժեքները՝ փոքրատառ։ Որոնվում են նաև հոմանիշները, արդյունքները՝ միասին։
 */
const SYNONYMS: Record<string, string[]> = {
  "քավոր": ["կնքահայր", "կնքամայր"],
  "քավորկին": ["կնքամայր"],
  "կնքահայր": ["քավոր"],
  "կնքամայր": ["քավորկին"],
  "տերտեր": ["քահանա"],
  "պսակադրություն": ["պսակ"],
  "հարսանիք": ["պսակ"],
  "թաղման": ["թաղում"],
  "հոգեհանգիստ": ["հոգեհանգստյան"],
  "մկրտել": ["մկրտություն"],
  "կնունք": ["մկրտություն"],
};

// Հատվածի չափը. գտնված բառից առաջ մի քիչ, հետո՝ ավելին (2 տող հեռախոսում)
const BEFORE = 36;
const SNIPPET = 150;

/** Տեքստի կտոր գտնված բառի շուրջը՝ բառերի սահմանով, «…»-ով։ */
function around(value: string, start: number, length: number): { text: string; mark: TextMark } {
  let from = Math.max(0, start - BEFORE);
  if (from > 0) { const space = value.indexOf(" ", from); from = space !== -1 && space < start ? space + 1 : from; }
  let to = Math.min(value.length, Math.max(from + SNIPPET, start + length + 20));
  if (to < value.length) { const space = value.lastIndexOf(" ", to); to = space > start + length ? space : to; }
  const prefix = from > 0 ? "…" : "";
  return { text: `${prefix}${value.slice(from, to)}${to < value.length ? "…" : ""}`, mark: [start - from + prefix.length, start - from + prefix.length + length] };
}

type Found = { rank: number; field: number; start: number; length: number };

/** Լավագույն համընկնումը դաշտերից (0-ն՝ վերնագիրը)։ Բառի ներսում գտնվածը (կա-րիքավոր-ներին «քավոր»-ի համար) չի հաշվվում։ */
function bestMatch(fields: Array<string | undefined>, parsed: ReturnType<typeof parseTelegramSearchQuery>): Found | null {
  let best: Found | null = null;
  fields.forEach((value, field) => {
    if (!value) return;
    const match = matchSearchableText(value, parsed);
    if (!match || match.rank === 3) return;
    // Վերնագիրը մի աստիճան առաջ է
    const rank = match.rank + (field === 0 ? 0.5 : 0);
    if (!best || rank > best.rank) best = { rank, field, start: match.hit?.start ?? 0, length: match.hit?.length ?? 0 };
  });
  return best;
}

/**
 * «Կարգեր և վարքեր»-ի որոնում՝ նույն կանոններով, ինչ կայքի որոնումը (վերջավորություններ,
 * դասական ուղղագրություն, լատինատառ) և հոմանիշներով։ Վերնագրում գտնվածը առաջ է։ Արդյունքի
 * տեքստը գտնված բառի շուրջն է (նախադասության մեջտեղից էլ), բառը նշված է ընդգծման համար։
 */
export function searchEtiquette(query: string, limit = 20, guides: SearchableGuide[] = [], questions: Array<{ id: number; question: string; answer: string }> = []): EtiquetteHit[] {
  const main = parseTelegramSearchQuery(query);
  if (!main.normalized) return [];
  const synonyms = [...new Set([main.normalized, ...main.aliases].flatMap((word) => SYNONYMS[word] ?? []))];
  const queries = [main, ...synonyms.map((word) => parseTelegramSearchQuery(word))];
  const armenian = /\p{Script=Armenian}/u.test(main.normalized);
  const hits = new Map<string, EtiquetteHit>();
  const add = (href: string, topic: string, title: string, rest: Array<string | undefined>) => {
    for (const parsed of queries) {
      const found = bestMatch([title, ...rest], parsed);
      if (!found || (hits.get(href)?.rank ?? 0) >= found.rank) continue;
      const fields = [title, ...rest];
      const value = fields[found.field] ?? "";
      const word = value.slice(found.start, found.start + found.length);
      const hit: EtiquetteHit = { href, title, topic, rank: found.rank, text: rest.find(Boolean) ?? "", find: parsed === main && armenian ? main.original : word || undefined };
      if (found.field === 0) { if (found.length) hit.titleMark = [found.start, found.start + found.length]; }
      else if (found.length) { const snippet = around(value, found.start, found.length); hit.text = snippet.text; hit.textMark = snippet.mark; }
      hits.set(href, hit);
    }
  };
  for (const topic of ETIQUETTE_TOPICS) {
    if (topic.status === "soon") continue;
    const base = `/church/etiquette/${topic.slug}`;
    for (const rule of topic.rules) add(`${base}#${rule.id}`, topic.title, rule.title, [rule.what, rule.why, ...(rule.more ?? []).flatMap((part) => [part.title, part.text])]);
    for (const [index, item] of (topic.faq ?? []).entries()) add(`${base}#faq-${index}`, topic.title, item.q, [item.a]);
  }
  // Ուղեցույցի էջերը (Հիշատակության օրեր և այլն)։
  for (const guide of guides) {
    if (guide.kind !== "guide") continue;
    const base = guidePath(guide);
    for (const block of guide.body.blocks) add(`${base}#${block.id}`, guide.title, block.title, [block.text, block.when, block.why, block.prepare, block.steps]);
    for (const [index, item] of guide.body.faq.entries()) add(`${base}#faq-${index}`, guide.title, item.q, [item.a]);
  }
  for (const item of questions) add(`/church/questions#q-${item.id}`, "Հարց ու պատասխան", item.question, [item.answer]);
  let list = [...hits.values()];
  // Տառասխալով (մոտավոր) գտնվածները՝ միայն եթե ճշգրիտ ոչինչ չկա
  if (list.some((hit) => hit.rank >= 2)) list = list.filter((hit) => hit.rank >= 2);
  return list.sort((left, right) => right.rank - left.rank).slice(0, limit);
}

/** Բաժնի բոլոր տեքստերը՝ «Գուցե նկատի ունեիք…»-ի բառարանի համար։ */
export function churchSearchTexts(guides: SearchableGuide[], questions: Array<{ question: string; answer: string }>) {
  const texts: string[] = [];
  for (const topic of ETIQUETTE_TOPICS) {
    texts.push(topic.title);
    for (const rule of topic.rules) texts.push(rule.title, rule.what, rule.why ?? "", ...(rule.more ?? []).flatMap((part) => [part.title, part.text]));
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
