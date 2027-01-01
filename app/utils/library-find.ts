// Ամբողջ գրադարանի որոնումը հեռախոսում. վերնագրեր և տեքստեր միասին, նույն բառաձևերով, ինչ «Կարգեր և
// վարքեր»-ում (church-fold.ts, church-find-core.ts)։ Ամեն տարբեր բառ համեմատվում է մեկ անգամ, ուստի
// հարյուրավոր նյութեր որոնվում են մի քանի միլիվայրկյանում։
import { quality, term, token, type Term, type TextMark, type Token } from "./church-find-core";
import { stem, words } from "./church-fold";
import { churchQuery } from "./church-query";
import { LIBRARY_STOP, relatedWords } from "./library-words";

/** Մեկ նյութ. `names`՝ ուրիշ անուններ («Սաղմոս 50»), `section`՝ բաժնի անունը, `boost`՝ բաժնի կշիռը։ */
export type LibraryDoc = { id: string; title: string; names: string[]; section: string; body: string; boost: number };
type Posting = { doc: number; field: number; at: number };
type Word = { token: Token; posts: Posting[] };
type Stored = { doc: LibraryDoc; spans: Array<Array<[number, number]>>; titleWords: number };
export type LibraryFind = { docs: Stored[]; words: Word[] };
export type LibraryHit = {
  id: string;
  /** Ուժը բացարձակ է (1՝ բոլոր բառերը վերնագրում են), որ համեմատվի Կարգերի և սրբավայրերի հետ (site-find.ts)։ */
  score: number;
  /** Գտնված բառերը վերնագրում։ */
  titleMarks: TextMark[];
  /** Որտեղ է գտնվել տեքստում և ինչ բառ (հատվածի և ընդգծման համար). null՝ միայն վերնագրում։ */
  mark: TextMark | null;
  /** exact՝ բոլոր բառերը ճիշտ, near՝ տառասխալով, part՝ բառերի մի մասը կամ հոմանիշ։ */
  kind: "title" | "exact" | "part" | "near";
};

const TITLE = 0, SECTION = 1, BODY = 2, NAMES = 3;
const WEIGHT = [3.5, 1.2, 1, 5];
const weightOf = (field: number) => WEIGHT[Math.min(field, NAMES)];

export function buildLibraryFind(docs: LibraryDoc[]): LibraryFind {
  const known = new Map<string, Word>();
  const stored = docs.map((doc, index) => {
    const spans = [doc.title, doc.section, doc.body, ...doc.names].map((text, field) => words(text).map((span, at) => {
      const key = span.word.toLowerCase();
      let word = known.get(key);
      if (!word) { word = { token: token(span.word, 0, 0), posts: [] }; known.set(key, word); }
      word.posts.push({ doc: index, field, at });
      return [span.start, span.end] as [number, number];
    }));
    return { doc, spans, titleWords: spans[TITLE].length };
  });
  return { docs: stored, words: [...known.values()] };
}

type Found = { best: number; exact: number; spots: Map<number, number[]> };
type Query = { term: Term; stop: boolean; related: Set<string>; found: Map<number, Found>; rarity: number };

const NUMBER = /^\p{N}+$/u;
const EXACT = 0.85, TYPO = 0.6, RELATED = 0.8;

/** Որքան է նյութի բառը մոտ հարցման բառին (0՝ ոչ). `quality`-ն՝ երկու ուղղումով, և հոմանիշները։ */
function closeness(word: Token, query: Query, last: boolean) {
  const { norms, stems, length } = query.term;
  if (norms.has(word.norm)) return 1;
  // «Մատթեոսի» = «Մատթեոս», «Նարեկացուն» = «Նարեկացի»
  if (norms.has(word.stem) || stems.has(word.norm)) return 0.95;
  const value = quality(word, query.term);
  // Երկուսից էլ վերջավորություն է հանվել, մնացել է երեք տառ («հույս» և «հույն»)՝ պատահական նմանություն
  if (value >= EXACT && word.norm !== word.stem && word.stem.length <= 3 && stems.has(word.stem)) return 0.5;
  if (value >= EXACT) return value;
  const root = stem(word.stem);
  if (root.length >= 5 && stems.has(root)) return EXACT;
  if (query.related.has(word.norm)) return RELATED;
  // Կարճ բառի սկիզբը («խոր» → «խորհուրդ»)՝ միայն վերջին բառի համար, որ մարդը դեռ գրում է
  return value >= TYPO && !last && length <= 3 ? 0 : value;
}

/** Մեկ բառի բոլոր տեղերը։ Տառասխալը հաշվվում է միայն, եթե ճիշտ գրված ձևը ոչ մի տեղ չկա («պահք» ≠ «պահին»)։ */
function look(find: LibraryFind, query: Query, last: boolean) {
  const matches: Array<[Word, number]> = [];
  let strongest = 0;
  for (const word of find.words) {
    const value = closeness(word.token, query, last);
    if (!value) continue;
    strongest = Math.max(strongest, value);
    matches.push([word, value]);
  }
  for (const [word, raw] of matches) {
    if (raw < TYPO && strongest >= TYPO) continue;
    // Բառի սկիզբը («սեր» → «սերմնացան»)՝ թույլ, եթե հենց բառը կա. վերջին բառը մարդը կարող է դեռ գրում է։
    const value = raw < RELATED && raw >= TYPO && strongest >= EXACT ? raw * (last ? 0.45 : 0.3) : raw;
    for (const post of word.posts) {
      let found = query.found.get(post.doc);
      if (!found) { found = { best: 0, exact: 0, spots: new Map() }; query.found.set(post.doc, found); }
      found.best = Math.max(found.best, value * weightOf(post.field));
      found.exact = Math.max(found.exact, raw);
      const spots = found.spots.get(post.field);
      if (spots) spots.push(post.at); else found.spots.set(post.field, [post.at]);
    }
  }
  query.rarity = Math.log(1 + find.docs.length / Math.max(1, query.found.size));
}

/** Թիվը պետք է լինի իր բառի կողքին («սաղմոս 50», «5 նոյեմբերի»), ոչ թե տեքստի ցանկացած տեղում։ */
function numberBeside(all: Query[], doc: number) {
  return all.every((query, index) => {
    if (!NUMBER.test(query.term.raw)) return true;
    return [[index - 1, 1], [index + 1, -1]].some(([other, step]) => {
      const beside = all[other]?.found.get(doc)?.spots;
      return beside && [...query.found.get(doc)?.spots ?? []].some(([field, spots]) => spots.some((at) => beside.get(field)?.includes(at - step)));
    });
  });
}

/** Ամենաշատ քանի՞ իրար հաջորդող բառ է գտնվել նույն հերթով, և որտեղ է դա սկսվում։ */
function longestRun(queries: Query[], doc: number, field: number) {
  let best = { length: 0, at: -1, first: 0 };
  const spots = queries.map((query) => new Set(query.found.get(doc)?.spots.get(field)));
  for (let first = 0; first < queries.length; first++) {
    if (queries.length - first <= best.length) break;
    for (const at of spots[first]) {
      let length = 1;
      while (first + length < queries.length && spots[first + length].has(at + length)) length++;
      if (length > best.length) best = { length, at, first };
    }
  }
  return best;
}

/** `allowed`՝ միայն այդ նյութերում (ընտրված բաժին, ամսաթիվ)։ */
export function findInLibrary(find: LibraryFind, text: string, allowed?: (id: string) => boolean): LibraryHit[] {
  const all: Query[] = words(churchQuery(text)).slice(0, 12).map(({ word }) => {
    const item = term(word);
    return { term: item, stop: item.stop || [...item.norms].some((norm) => LIBRARY_STOP.has(norm)), related: new Set(relatedWords(word)), found: new Map(), rarity: 0 };
  });
  if (!all.length) return [];
  // Միայն ընդհանուր բառեր («սուրբ»)՝ դրանք էլ դառնում են հիմնական։
  if (all.every((query) => query.stop)) for (const query of all) query.stop = false;
  all.forEach((query, index) => look(find, query, index === all.length - 1));
  const main = all.filter((query) => !query.stop);
  const weight = main.reduce((sum, query) => sum + query.rarity, 0) || 1;
  let candidates = [...new Set(main.flatMap((query) => [...query.found.keys()]))].filter((doc) => !allowed || allowed(find.docs[doc].doc.id));
  if (all.length > 1 && all.some((query) => NUMBER.test(query.term.raw))) {
    const beside = candidates.filter((doc) => numberBeside(all, doc));
    // «Սաղմոս 90», որը դեռ չունենք՝ ոչինչ, ոչ թե մնացած բոլոր սաղմոսները
    if (beside.length || all.some((query) => [...query.term.norms].some((norm) => norm.startsWith("սաղմոս")))) candidates = beside;
  }

  const hits: LibraryHit[] = [];
  for (const index of candidates) {
    const entry = find.docs[index];
    let score = 0, covered = 0, exact = true, near = false;
    for (const query of all) {
      const found = query.found.get(index);
      if (!found) { if (!query.stop) exact = false; continue; }
      score += found.best * query.rarity * (query.stop ? 0.15 : 1);
      if (query.stop) continue;
      covered += query.rarity;
      if (found.exact < EXACT) exact = false;
      if (found.exact < TYPO) near = true;
    }
    const coverage = covered / weight;
    score *= 0.25 + 0.75 * coverage * coverage;
    // Բառերը հենց այդ հերթով, իրար կողքի («հայր մեր որ երկնքում ես»)՝ մեծ առավելություն։
    let title = false;
    let run = { length: 0, at: -1 };
    entry.spans.forEach((spans, field) => {
      if (field === SECTION) return;
      const here = longestRun(all, index, field);
      const telling = all.slice(here.first, here.first + here.length).filter((query) => !query.stop).length;
      // «ինչու է», «որ երկնքից»՝ արտահայտություն չէ. պետք է երկու կարևոր բառ կամ ամբողջ հարցումը
      if (here.length < 2 || (telling < 2 && here.length < all.length)) here.length = Math.min(here.length, 1);
      if (field === BODY) run = here;
      if (here.length > 1) score += (here.length / all.length) ** 2 * weight * (field === BODY ? 4 : 6);
      // Ամբողջ վերնագիրը հենց հարցումն է
      if (field !== BODY && here.length === all.length && here.length === spans.length) { score += weight * 6; title = true; }
    });
    // Կարճ վերնագիրը, որտեղ բառը գլխավորն է, երկարից առաջ է
    if (main.some((query) => query.found.get(index)?.spots.has(TITLE))) score += weight / Math.max(2, entry.titleWords);
    const titleMarks = [...new Set(main.flatMap((query) => query.found.get(index)?.spots.get(TITLE) ?? []))].sort((left, right) => left - right).map((at) => entry.spans[TITLE][at]);
    hits.push({ id: entry.doc.id, score: (score * entry.doc.boost) / (weight * WEIGHT[TITLE]), titleMarks, mark: bodyMark(entry, main, index, run), kind: title ? "title" : exact ? "exact" : near ? "near" : "part" });
  }
  hits.sort((left, right) => right.score - left.score);
  const top = hits[0]?.score ?? 0;
  // Բոլոր բառերը ունեցողները մնում են, մասամբ համընկածները՝ միայն եթե մոտ են լավագույնին
  return hits.filter((hit) => hit.kind === "title" || hit.kind === "exact" || hit.score >= top * 0.3);
}

/** Տեքստի տեղը, որ ցույց տանք. ամենաերկար արտահայտությունը, այլապես ամենահազվադեպ բառը։ */
function bodyMark(entry: Stored, main: Query[], index: number, run: { length: number; at: number }): TextMark | null {
  const spans = entry.spans[BODY];
  if (run.length > 1) return [spans[run.at][0], spans[run.at + run.length - 1][1]];
  const rarest = main.filter((query) => query.found.get(index)?.spots.has(BODY)).sort((left, right) => right.rarity - left.rarity)[0];
  const at = rarest?.found.get(index)!.spots.get(BODY)![0];
  return at === undefined ? null : spans[at];
}

// Ինչ է անում այս ֆայլը. գրադարանի որոնման շարժիչը՝ ինդեքսը (buildLibraryFind) և դասավորված արդյունքները (findInLibrary)։
// Կանչում է local-search.ts-ը (/search էջը հեռախոսում). թեստերը՝ tests/library-find.test.ts։
