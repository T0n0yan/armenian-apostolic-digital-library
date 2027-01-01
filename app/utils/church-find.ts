// «Կարգեր և վարքեր»-ի որոնումը. հարցումը համեմատվում է ինդեքսի հետ (church-find-core.ts), արդյունքները
// դասավորվում են ըստ կշռի, իսկ վերևում հայտնվում է տոն կամ «Ի՞նչ անել, երբ…» իրավիճակ։
import { ALIAS, quality, term, TITLE, type Field, type FindFeast, type FindHit, type FindIndex, type FindResult, type Term, type TextMark, type Token } from "./church-find-core";
import { words } from "./church-fold";
import { churchQuery } from "./church-query";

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
  const terms = words(churchQuery(query)).map((span) => term(span.word)).filter((item) => {
    const key = [...item.norms, ...item.coarses].join("|") || item.raw;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  let main = terms.filter((item) => !item.stop);
  // Միայն ընդհանուր բառեր («Ի՞նչ անել»)՝ դրանք էլ դառնում են հիմնական, որ արդյունք լինի։
  if (!main.length) { for (const item of terms) item.stop = false; main = terms; }
  if (!main.length) return { terms: 0, hits: [], intent: null };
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
    // Բառերը տեքստում հենց այդ հերթով, իրար կողքի («Հայր մեր»)՝ այդպիսի արդյունքները առաջ են։
    let sequence = false;
    const titleMarks: TextMark[] = [];
    const textMarks = new Map<Field, TextMark[]>();
    for (const item of entry.fields) {
      const matched = terms.map(() => false);
      let content = 0, covered = 0, run = 0, plain = 0;
      for (const piece of item.tokens) {
        const values = qualities(piece);
        if (terms.length > 1 && !sequence) {
          run = values[run] ? run + 1 : values[0] ? 1 : 0;
          if (run === terms.length) sequence = true;
        }
        let hit = false;
        // Ընդգծվում են միայն կարևոր բառերը, ոչ թե «է», «մեր», «որ»
        let telling = false;
        values.forEach((value, position) => {
          if (!value) return;
          hit = true;
          if (!terms[position].stop) telling = true;
          matched[position] = true;
          const weighted = value * item.weight * (terms[position].stop ? 0.15 : 1);
          if (weighted > best[position]) best[position] = weighted;
        });
        if (!piece.stop) { content++; if (hit) covered++; } else if (hit) plain++;
        if (telling) {
          if (item.weight === TITLE) titleMarks.push([piece.start, piece.end]);
          else if (item.weight !== ALIAS) textMarks.set(item, [...(textMarks.get(item) ?? []), [piece.start, piece.end]]);
        }
      }
      if (item.weight === TITLE && matched.some((value, position) => value && !terms[position].stop)) titleBonus = 0.3;
      // Ամբողջ ձևակերպումը (վերնագիր կամ alias) համընկավ՝ մեծ բոնուս
      // Վերնագիր միայն ընդհանուր բառերից («Ի՞նչ անել, երբ…»)՝ հաշվում ենք դրանք։
      if (item.phrase) phraseBonus = Math.max(phraseBonus, content ? covered / content : plain / Math.max(1, item.tokens.length));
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
    hits.push({ doc: entry.doc, score, sequence, titleMarks, snippet: piece.text, snippetMarks: piece.marks, find: findText });
  }
  hits.sort((left, right) => Number(right.sequence) - Number(left.sequence) || right.score - left.score);
  // Մեծ մասը տառասխալով է, բայց կան ճշգրիտներ. թույլերը (երեք անգամ թույլ) դուրս
  const top = Math.max(0, ...hits.map((hit) => hit.score));
  const list = hits.filter((hit) => hit.score >= top * 0.12);

  let intent: FindResult["intent"] = null;
  const feast = matchFeast(index, main);
  if (feast) intent = { type: "feast", feast };
  else if (list[0]?.doc.kind === "situation") intent = { type: "situation", hit: list.shift()! };
  return { terms: main.length, hits: list, intent };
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

// Ինչ է անում այս ֆայլը. Կարգերի որոնումը (findInChurch). կանչում են որոնման պատուհանի հուկերը (church/search-hooks.ts),
// components/search/use-site-find.ts-ը և church-suggest.ts-ը։
