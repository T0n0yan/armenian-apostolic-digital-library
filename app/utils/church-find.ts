// «Կարգեր և վարքեր»-ի որոնման շարժիչը (բրաուզերում)։ Ինդեքսը փոքր է (մի քանի հարյուր քարտ),
// ուստի սեփական շարժիչ է՝ առանց գրադարանի. բառերը համեմատվում են 4 ձևով (ճշգրիտ, արմատ,
// լատինատառ «կմախք», տառասխալ), դաշտերը ունեն կշիռ, իսկ մարդկային ձևակերպումները (aliases)
// ամբողջությամբ համընկնելիս քարտը բարձրանում է։
import {
  coarseArmenian, coarseCyrillic, coarseLatin, coarseStem, distance, foldWord, fromKeyboard, fuzzyLimit, stem, STOP_WORDS, words,
} from "./church-fold";

export type FindKind = "situation" | "topic" | "guide" | "block" | "rule" | "faq" | "question";

/** Մեկ քարտ որոնման ինդեքսում (սերվերից՝ /api/church-index)։ */
export type FindDoc = {
  href: string;
  /** Բաժնի անունը (արդյունքի վերևում՝ փոքր) */
  section: string;
  title: string;
  kind: FindKind;
  /** Մարդկային ձևակերպումներ և հարցեր */
  aliases?: string[];
  /** Պիտակներ (բաժնի անուն և այլն) */
  tags?: string;
  summary?: string;
  body?: string;
};

/** Տոն՝ «intent» քարտի համար (օրացույցից)։ */
export type FindFeast = { title: string; day: string; kind: string; aliases?: string[] };

export type TextMark = [number, number];

export type FindHit = {
  doc: FindDoc;
  score: number;
  titleMarks: TextMark[];
  snippet: string;
  snippetMarks: TextMark[];
  /** Գտնված բառը՝ բացված էջում վառելու համար */
  find?: string;
};

export type FindResult = {
  hits: FindHit[];
  /** Վերևի քարտ. տոն կամ «Ի՞նչ անել, երբ…» իրավիճակ */
  intent: { type: "feast"; feast: FindFeast } | { type: "situation"; hit: FindHit } | null;
};

type Token = { norm: string; stem: string; coarse: string; cstem: string; start: number; end: number; stop: boolean };
type Field = { text: string; tokens: Token[]; weight: number; phrase: boolean };
type Entry = { doc: FindDoc; fields: Field[]; boost: number };

export type FindIndex = { entries: Entry[]; feasts: Array<{ feast: FindFeast; fields: Field[] }> };

// Դաշտերի կշիռները
const TITLE = 5, ALIAS = 4, TAGS = 3, SUMMARY = 2, BODY = 1;
// Քարտերը, որոնք պատասխանում են ընդհանուր հարցին (իրավիճակ, «Վարք»-ի թեմա), մի քիչ առաջ են,
// իսկ ամբողջ ուղեցույցի էջը՝ մի քիչ հետ (նրա բլոկներն ավելի ճշգրիտ են)։
const BOOST: Record<FindKind, number> = { situation: 1.4, topic: 1.4, guide: 0.85, block: 1, rule: 1, faq: 1, question: 1 };

const ARMENIAN = /\p{Script=Armenian}/u;
const CYRILLIC = /\p{Script=Cyrillic}/u;

/** Հոմանիշներ. բովանդակության մեջ գրված է այլ բառով։ */
const SYNONYMS: Record<string, string[]> = {
  քավոր: ["կնքահայր", "կնքամայր"],
  կնքահայր: ["քավոր"],
  տերտեր: ["քահանա"],
  հարսանիք: ["պսակ"],
  կնունք: ["մկրտություն"],
  մոմավառություն: ["մոմ"],
};

function token(word: string, start: number, end: number): Token {
  if (ARMENIAN.test(word)) {
    const norm = foldWord(word);
    const root = stem(norm);
    return { norm, stem: root, coarse: coarseArmenian(norm), cstem: coarseArmenian(root), start, end, stop: STOP_WORDS.has(norm) };
  }
  const norm = word.toLowerCase();
  const coarse = CYRILLIC.test(word) ? coarseCyrillic(word) : coarseLatin(word);
  return { norm, stem: norm, coarse, cstem: coarseStem(coarse), start, end, stop: STOP_WORDS.has(norm) };
}

const tokenize = (text: string) => words(text).map((span) => token(span.word, span.start, span.end));

function field(text: string | undefined, weight: number, phrase = false): Field | null {
  if (!text) return null;
  return { text, tokens: tokenize(text), weight, phrase };
}

/** Ինդեքս՝ քարտերից և տոներից (մեկ անգամ, ինդեքսը բեռնվելիս)։ */
export function buildFindIndex(docs: FindDoc[], feasts: FindFeast[] = []): FindIndex {
  const entries = docs.map((doc) => ({
    doc,
    boost: BOOST[doc.kind] ?? 1,
    fields: [
      field(doc.title, TITLE, true),
      ...(doc.aliases ?? []).map((alias) => field(alias, ALIAS, true)),
      field(doc.tags, TAGS),
      field(doc.summary, SUMMARY),
      field(doc.body, BODY),
    ].filter((item): item is Field => Boolean(item)),
  }));
  return {
    entries,
    feasts: feasts.map((feast) => ({ feast, fields: [feast.title, ...(feast.aliases ?? [])].map((text) => field(text, TITLE, true)!) })),
  };
}

/** Հարցման մեկ բառը՝ իր բոլոր հնարավոր ձևերով։ */
type Term = { raw: string; stop: boolean; norms: Set<string>; stems: Set<string>; coarses: Set<string>; cstems: Set<string>; armenian: boolean; length: number };

function term(raw: string): Term {
  const lower = raw.toLowerCase();
  if (ARMENIAN.test(raw)) {
    const norm = foldWord(raw);
    const forms = [norm, ...(SYNONYMS[norm] ?? SYNONYMS[stem(norm)] ?? []).map(foldWord)];
    return {
      raw, stop: STOP_WORDS.has(norm), armenian: true, length: norm.length,
      norms: new Set(forms), stems: new Set(forms.map(stem)),
      coarses: new Set(forms.map(coarseArmenian)), cstems: new Set(forms.map((form) => coarseArmenian(stem(form)))),
    };
  }
  const coarse = CYRILLIC.test(raw) ? coarseCyrillic(raw) : coarseLatin(raw);
  // Լատինատառը կարող է լինել նաև սխալ դասավորությամբ գրված հայերեն («mwm» → «մոմ»)
  const keyboard = CYRILLIC.test(raw) ? "" : foldWord(fromKeyboard(raw));
  return {
    raw, stop: STOP_WORDS.has(lower) || STOP_WORDS.has(coarse.toLowerCase()), armenian: false, length: coarse.length,
    norms: new Set(keyboard ? [keyboard] : []), stems: new Set(keyboard ? [stem(keyboard)] : []),
    coarses: new Set([coarse, ...(keyboard ? [coarseArmenian(keyboard)] : [])]), cstems: new Set([coarseStem(coarse)]),
  };
}

/** Որքան է բառը համընկնում (0՝ ոչ). ճշգրիտ > արմատ > լատինատառ > սկիզբ > տառասխալ։ */
function quality(item: Token, query: Term): number {
  if (query.norms.has(item.norm)) return 1;
  if (item.stem.length >= 3 && query.stems.has(item.stem)) return 0.95;
  if (query.coarses.has(item.coarse)) return 0.88;
  if (item.cstem.length >= 3 && query.cstems.has(item.cstem)) return 0.85;
  if (query.stop || query.length < 3) return 0;
  for (const norm of query.norms) if (norm.length >= 3 && item.norm.startsWith(norm)) return 0.7;
  for (const coarse of query.coarses) if (coarse.length >= 3 && item.coarse.startsWith(coarse)) return 0.68;
  const limit = fuzzyLimit(query.length);
  if (!limit) return 0;
  if (query.armenian) {
    for (const norm of query.norms) if (distance(item.norm, norm, limit) <= limit) return 0.55;
  }
  for (const coarse of query.coarses) if (coarse.length >= 4 && distance(item.coarse, coarse, limit) <= limit) return 0.5;
  return 0;
}

// Հատվածի չափը. գտնված բառից առաջ մի քիչ, հետո՝ ավելին (2 տող հեռախոսում)
const BEFORE = 40;
const SNIPPET = 160;

function snippetAround(text: string, marks: TextMark[]): { text: string; marks: TextMark[] } {
  if (!marks.length || text.length <= SNIPPET) return { text: text.length <= SNIPPET ? text : `${text.slice(0, text.lastIndexOf(" ", SNIPPET))}…`, marks: text.length <= SNIPPET ? marks : [] };
  const first = marks[0][0];
  let from = Math.max(0, first - BEFORE);
  if (from > 0) { const space = text.indexOf(" ", from); from = space !== -1 && space < first ? space + 1 : from; }
  let to = Math.min(text.length, from + SNIPPET);
  if (to < text.length) { const space = text.lastIndexOf(" ", to); to = space > marks[0][1] ? space : to; }
  const prefix = from > 0 ? "…" : "";
  const shift = prefix.length - from;
  return {
    text: `${prefix}${text.slice(from, to)}${to < text.length ? "…" : ""}`,
    marks: marks.filter(([start, end]) => start >= from && end <= to).map(([start, end]) => [start + shift, end + shift]),
  };
}

/** Որոնում ինդեքսում. արդյունքները՝ ըստ կշռի, վերևում՝ տոն կամ իրավիճակ (եթե հարցումը դա է)։ */
export function findInChurch(index: FindIndex, query: string): FindResult {
  const seen = new Set<string>();
  const terms = words(query).map((span) => term(span.word)).filter((item) => {
    const key = [...item.norms, ...item.coarses].join("|") || item.raw;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const main = terms.filter((item) => !item.stop);
  if (!main.length) return { hits: [], intent: null };
  const cache = new Map<string, number[]>();
  const qualities = (item: Token) => {
    const key = `${item.norm}|${item.coarse}`;
    let value = cache.get(key);
    if (!value) { value = terms.map((query) => quality(item, query)); cache.set(key, value); }
    return value;
  };

  const hits: FindHit[] = [];
  for (const entry of index.entries) {
    const best = terms.map(() => 0);
    let titleBonus = 0;
    let phraseBonus = 0;
    const titleMarks: TextMark[] = [];
    const textMarks = new Map<Field, TextMark[]>();
    for (const item of entry.fields) {
      const matched = terms.map(() => false);
      let content = 0, covered = 0;
      for (const piece of item.tokens) {
        const values = qualities(piece);
        let hit = false;
        values.forEach((value, position) => {
          if (!value) return;
          hit = true;
          matched[position] = true;
          const weighted = value * item.weight * (terms[position].stop ? 0.15 : 1);
          if (weighted > best[position]) best[position] = weighted;
        });
        if (!piece.stop) { content++; if (hit) covered++; }
        if (hit) {
          if (item.weight === TITLE) titleMarks.push([piece.start, piece.end]);
          else if (item.weight !== ALIAS) textMarks.set(item, [...(textMarks.get(item) ?? []), [piece.start, piece.end]]);
        }
      }
      if (item.weight === TITLE && matched.some((value, position) => value && !terms[position].stop)) titleBonus = 0.3;
      // Ամբողջ ձևակերպումը (վերնագիր կամ alias) համընկավ՝ մեծ բոնուս
      if (item.phrase && content) phraseBonus = Math.max(phraseBonus, covered / content);
    }
    const matchedMain = main.filter((query) => best[terms.indexOf(query)] > 0).length;
    if (!matchedMain) continue;
    const coverage = matchedMain / main.length;
    const raw = best.reduce((sum, value) => sum + value, 0) + titleBonus + phraseBonus;
    const score = raw * entry.boost * (0.4 + 0.6 * coverage);
    // Հատված՝ առաջին դաշտից, որտեղ բառը գտնվեց (ամփոփում կամ տեքստ)
    const source = [...textMarks.keys()].sort((left, right) => right.weight - left.weight)[0];
    const fallback = entry.doc.summary || entry.doc.body || "";
    const piece = source ? snippetAround(source.text, textMarks.get(source) ?? []) : snippetAround(fallback, []);
    const findMark = source ? textMarks.get(source)?.[0] : titleMarks[0];
    const findText = findMark ? (source ?? entry.fields[0]).text.slice(findMark[0], findMark[1]) : undefined;
    hits.push({ doc: entry.doc, score, titleMarks, snippet: piece.text, snippetMarks: piece.marks, find: findText });
  }
  hits.sort((left, right) => right.score - left.score);
  // Մեծ մասը տառասխալով է, բայց կան ճշգրիտներ. թույլերը (երեք անգամ թույլ) դուրս
  const top = hits[0]?.score ?? 0;
  const list = hits.filter((hit) => hit.score >= top * 0.12);

  let intent: FindResult["intent"] = null;
  const feast = matchFeast(index, main);
  if (feast) intent = { type: "feast", feast };
  else if (list[0]?.doc.kind === "situation") intent = { type: "situation", hit: list.shift()! };
  return { hits: list, intent };
}

// Տոնի անվան ընդհանուր բառերը (չեն հաշվվում «հիմնական մասի» մեջ)
const GENERIC = new Set(["սուրբ", "սրբի", "սրբերի"]);

/** Տոն, որի անունը ամբողջությամբ ծածկում է հարցումը (տաղավարը՝ առաջ)։ */
function matchFeast(index: FindIndex, main: Term[]): FindFeast | null {
  let best: { feast: FindFeast; rank: number } | null = null;
  for (const { feast, fields } of index.feasts) {
    for (const item of fields) {
      const ok = main.every((query) => item.tokens.some((piece) => {
        const value = quality(piece, query);
        return value >= 0.85 || (value >= 0.5 && query.length >= 5);
      }));
      // Հարցումը պետք է լինի անվան հիմնական մասը («պահք»-ը «Առաջավորաց պահքի Բարեկենդան»-ի համար՝ ոչ)
      const content = item.tokens.filter((piece) => !piece.stop && !GENERIC.has(piece.norm));
      const covered = content.filter((piece) => main.some((query) => quality(piece, query) >= 0.5)).length;
      if (!ok || covered / Math.max(1, content.length) < 0.5) continue;
      // Ավելի կարճ անունը (ավելի ճշգրիտ) և տաղավարը՝ առաջ, հետո՝ ամենամոտ օրը
      const rank = (feast.kind === "taghavar" ? 100 : 0) - item.tokens.length * 2 - Number(feast.day.replace(/-/g, "")) / 1e9;
      if (!best || rank > best.rank) best = { feast, rank };
      break;
    }
  }
  return best?.feast ?? null;
}
