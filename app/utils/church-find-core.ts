// «Կարգեր և վարքեր»-ի որոնման շարժիչի հիմքը (բրաուզերում)։ Ինդեքսը փոքր է (մի քանի հարյուր քարտ),
// ուստի սեփական շարժիչ է՝ առանց գրադարանի. բառերը համեմատվում են 4 ձևով (ճշգրիտ, արմատ,
// լատինատառ «կմախք», տառասխալ), դաշտերը ունեն կշիռ, իսկ մարդկային ձևակերպումները (aliases)
// ամբողջությամբ համընկնելիս քարտը բարձրանում է։
import {
  coarseArmenian, coarseCyrillic, coarseLatin, coarseStem, distance, foldWord, fromKeyboard, fuzzyLimit, stem, STOP_WORDS, words,
} from "./church-fold";
import { SYNONYMS } from "./church-query";

export type FindKind = "situation" | "topic" | "guide" | "block" | "part" | "rule" | "faq" | "question";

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
  /** Հարցման բառերը տեքստում իրար կողքի, նույն հերթով։ */
  sequence?: boolean;
  titleMarks: TextMark[];
  snippet: string;
  snippetMarks: TextMark[];
  /** Գտնված բառը՝ բացված էջում վառելու համար */
  find?: string;
};

export type FindResult = {
  /** Քանի կարևոր բառ կա հարցման մեջ (score / (TITLE * terms)՝ բացարձակ ուժ, site-find.ts)։ */
  terms: number;
  hits: FindHit[];
  /** Վերևի քարտ. տոն կամ «Ի՞նչ անել, երբ…» իրավիճակ */
  intent: { type: "feast"; feast: FindFeast } | { type: "situation"; hit: FindHit } | null;
};

export type Token = { norm: string; stem: string; coarse: string; cstem: string; start: number; end: number; stop: boolean };
export type Field = { text: string; tokens: Token[]; weight: number; phrase: boolean };
type Entry = { doc: FindDoc; fields: Field[]; boost: number };

export type FindIndex = { entries: Entry[]; feasts: Array<{ feast: FindFeast; fields: Field[] }> };

// Դաշտերի կշիռները
export const TITLE = 5, ALIAS = 4, TAGS = 3, SUMMARY = 2, BODY = 1;
// Քարտերը, որոնք պատասխանում են ընդհանուր հարցին (իրավիճակ, «Վարք»-ի թեմա), մի քիչ առաջ են,
// իսկ ամբողջ ուղեցույցի էջը՝ մի քիչ հետ (նրա բլոկներն ավելի ճշգրիտ են)։ Երկար էջի մասը՝ իր էջից մի քիչ հետ։
const BOOST: Record<FindKind, number> = { situation: 1.4, topic: 1.4, guide: 0.85, block: 1, part: 0.9, rule: 1, faq: 1, question: 1 };

const ARMENIAN = /\p{Script=Armenian}/u;
const CYRILLIC = /\p{Script=Cyrillic}/u;


export function token(word: string, start: number, end: number): Token {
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
export type Term = { raw: string; stop: boolean; norms: Set<string>; stems: Set<string>; coarses: Set<string>; cstems: Set<string>; armenian: boolean; length: number };

export function term(raw: string): Term {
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
export function quality(item: Token, query: Term): number {
  if (query.norms.has(item.norm)) return 1;
  if (item.stem.length >= 3 && query.stems.has(item.stem)) return 0.95;
  if (query.coarses.has(item.coarse)) return 0.88;
  if (item.cstem.length >= 3 && query.cstems.has(item.cstem)) return 0.85;
  if (query.stop || query.length < 3) return 0;
  for (const norm of query.norms) if (norm.length >= 3 && item.norm.startsWith(norm)) return 0.7;
  for (const coarse of query.coarses) if (coarse.length >= 3 && item.coarse.startsWith(coarse)) return 0.68;
  // Տառասխալի չափը՝ կարճ բառով. «կնքահայր»-ի հոմանիշ «քավոր»-ին 2 սխալ թույլ տալիս «կարող»-ն էլ էր գտնվում
  const near = (word: string, form: string) => {
    const limit = fuzzyLimit(Math.min(query.length, form.length));
    return limit > 0 && distance(word, form, limit) <= limit;
  };
  if (query.armenian) {
    for (const norm of query.norms) if (near(item.norm, norm)) return 0.55;
  }
  for (const coarse of query.coarses) if (coarse.length >= 4 && near(item.coarse, coarse)) return 0.5;
  return 0;
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման ինդեքսի տիպերը, բառերի ձևերը և համընկնման որակը (quality). կանչում են church-find.ts-ը,
// church-docs.ts-ը, church-index.server.ts-ը, site-find.ts-ը և որոնման պատուհանը։
