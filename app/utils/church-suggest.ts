// «Գուցե նկատի ունեիք…». երբ Կարգերի որոնումը ոչինչ չի գտնում, առաջարկում է ամենամոտ բառը
// ինդեքսի բառերից (տառասխալ, սխալ տառադարձություն)։ Առաջարկը տրվում է միայն եթե այն արդյունք ունի։
import { coarseArmenian, coarseCyrillic, coarseLatin, distance, foldWord, STOP_WORDS, words } from "./church-fold";
import type { FindIndex } from "./church-find-core";
import { findInChurch } from "./church-find";
import { churchQuery } from "./church-query";

type Word = { norm: string; coarse: string; text: string; count: number };

const ARMENIAN = /\p{Script=Armenian}/u;
const CYRILLIC = /\p{Script=Cyrillic}/u;
const vocabularies = new WeakMap<FindIndex, Word[]>();

/** Ինդեքսի բոլոր բառերը (3+ տառ)՝ քանի անգամ են հանդիպում և ինչպես են գրված տեքստում։ */
function vocabulary(index: FindIndex) {
  const cached = vocabularies.get(index);
  if (cached) return cached;
  const map = new Map<string, Word>();
  for (const entry of index.entries) {
    for (const field of entry.fields) {
      for (const token of field.tokens) {
        if (token.stop || token.norm.length < 3) continue;
        const word = map.get(token.norm);
        if (word) word.count += 1;
        else map.set(token.norm, { norm: token.norm, coarse: token.coarse, text: field.text.slice(token.start, token.end).toLowerCase(), count: 1 });
      }
    }
  }
  const list = [...map.values()];
  vocabularies.set(index, list);
  return list;
}

/** Մեկ բառի ամենամոտ ձևը (2 տառասխալ՝ 6+ տառից, 1՝ 4–5 տառից), կամ null։ */
function closest(list: Word[], raw: string) {
  const armenian = ARMENIAN.test(raw);
  const key = armenian ? foldWord(raw) : CYRILLIC.test(raw) ? coarseCyrillic(raw) : coarseLatin(raw);
  const length = [...key].length;
  if (length < 4) return null;
  const limit = length >= 6 ? 2 : 1;
  let best: Word | null = null, bestDistance = limit + 1;
  for (const word of list) {
    const value = distance(armenian ? word.norm : word.coarse, key, limit);
    if (value < bestDistance || (value === bestDistance && best && word.count > best.count)) { best = word; bestDistance = value; }
  }
  return best && bestDistance <= limit ? best.text : null;
}

/** Ուղղված հարցումը, եթե այն ավելին է գտնում, քան `found`-ը (ներկա արդյունքների քանակը), այլապես null։ */
export function suggestQuery(index: FindIndex, query: string, found = 0) {
  const list = vocabulary(index);
  let changed = false;
  const fixed = words(churchQuery(query)).map(({ word }) => {
    if (STOP_WORDS.has(foldWord(word))) return word;
    const better = closest(list, word);
    if (better && better !== word.toLowerCase()) { changed = true; return better; }
    return word;
  }).join(" ");
  if (!changed) return null;
  const result = findInChurch(index, fixed);
  return result.hits.length > found || (result.intent && !found) ? fixed : null;
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման «Գուցե նկատի ունեիք…» առաջարկը. կանչում է church-search.tsx-ը։
