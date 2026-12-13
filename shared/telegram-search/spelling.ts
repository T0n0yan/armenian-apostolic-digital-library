import type { ParsedTelegramSearchQuery } from "./common";

const armenianToLatinPairs: Array<[string, string]> = [
  ["ու", "u"], ["և", "ev"], ["շ", "sh"], ["ժ", "zh"], ["խ", "kh"], ["ծ", "ts"],
  ["ճ", "ch"], ["չ", "ch"], ["ձ", "dz"], ["ա", "a"], ["բ", "b"], ["գ", "g"], ["դ", "d"],
  ["ե", "e"], ["զ", "z"], ["է", "e"], ["ը", "y"], ["թ", "t"], ["ի", "i"], ["լ", "l"],
  ["կ", "k"], ["հ", "h"], ["ղ", "x"], ["մ", "m"], ["յ", "y"], ["ն", "n"], ["ո", "o"],
  ["պ", "p"], ["ջ", "j"], ["ռ", "r"], ["ս", "s"], ["վ", "v"], ["տ", "t"], ["ր", "r"],
  ["ց", "c"], ["փ", "p"], ["ք", "q"], ["օ", "o"], ["ֆ", "f"],
];
const latinToArmenianPairs: Array<[string, string]> = [
  ["gh", "ղ"], ["ou", "ու"], ["tch", "ճ"], ["sh", "շ"], ["zh", "ժ"], ["kh", "խ"], ["ts", "ծ"], ["dz", "ձ"], ["ch", "չ"], ["ev", "և"],
  ["a", "ա"], ["b", "բ"], ["c", "ց"], ["d", "դ"], ["e", "ե"], ["f", "ֆ"], ["g", "գ"],
  ["h", "հ"], ["i", "ի"], ["j", "ջ"], ["k", "կ"], ["l", "լ"], ["m", "մ"], ["n", "ն"],
  ["o", "ո"], ["p", "պ"], ["q", "ք"], ["r", "ր"], ["s", "ս"], ["t", "տ"], ["u", "ու"],
  ["v", "վ"], ["w", "վ"], ["x", "ղ"], ["y", "յ"], ["z", "զ"],
];

function replacePairs(value: string, pairs: Array<[string, string]>) {
  let output = value;
  for (const [source, target] of pairs) output = output.replaceAll(source, target);
  return output;
}

type FoldItem = { value: string; start: number; end: number };
const FOLD_VOWELS = new Set(["ա", "ե", "է", "ի", "օ", "ո"]);

/**
 * Classical (Mashtotsian) and reformed spellings folded to one search form, on lowercase text,
 * keeping each output letter tied to the original letters it came from (for highlighting):
 * և → եվ; ու before a vowel → վ (Աստուած → աստված); թիւն → թյուն; եա → յա; ւ not after ո → վ
 * (մեղաւոր, հովիւ); է → ե; օ → ո; յ at a word's start → հ (Յիսուս), at its end dropped (վրայ).
 */
export function foldOrthographyItems(items: FoldItem[]): FoldItem[] {
  const at = (index: number) => items[index]?.value ?? "";
  const out: FoldItem[] = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const value = item.value;
    if (value === "և") { out.push({ ...item, value: "ե" }, { ...item, value: "վ" }); continue; }
    if (value === "ո" && at(index + 1) === "ւ" && FOLD_VOWELS.has(at(index + 2))) {
      out.push({ value: "վ", start: item.start, end: items[index + 1].end }); index += 1; continue;
    }
    if (value === "թ" && at(index + 1) === "ի" && at(index + 2) === "ւ" && at(index + 3) === "ն") {
      out.push(item, { ...items[index + 1], value: "յ" }, { ...items[index + 2], value: "ո" }, { ...items[index + 2], value: "ւ" }, items[index + 3]);
      index += 3; continue;
    }
    if (value === "ե" && at(index + 1) === "ա") { out.push({ ...item, value: "յ" }); continue; }
    if (value === "ւ" && at(index - 1) !== "ո") { out.push({ ...item, value: "վ" }); continue; }
    if (value === "է") { out.push({ ...item, value: "ե" }); continue; }
    if (value === "օ") { out.push({ ...item, value: "ո" }); continue; }
    out.push(item);
  }
  // Word-initial յ → հ, word-final յ dropped.
  const result: FoldItem[] = [];
  for (let index = 0; index < out.length; index += 1) {
    const item = out[index];
    if (item.value === "յ") {
      const before = out[index - 1]?.value ?? " ";
      const after = out[index + 1]?.value ?? " ";
      if (after === " ") continue;
      if (before === " ") { result.push({ ...item, value: "հ" }); continue; }
    }
    result.push(item);
  }
  return result;
}

/**
 * Որոնման բառերի տեղերը տեքստում (սկիզբ/վերջ՝ բնօրինակ տեքստի դիրքերով), հին և նոր ուղղագրությունը
 * համեմատելով՝ «անիրավ»-ը գտնում է «անիրաւ», «թյուն»-ը՝ «թիւն», «Տեր»-ը՝ «Տէր»։ Ընդգծման և հատվածի համար։
 */
export function foldedMatches(text: string, query: string): Array<{ start: number; end: number }> {
  const words = [...new Set(normalizeTelegramSearchText(query).split(" ").map(foldSpelling).filter((word) => Array.from(word).length >= 2))]
    .sort((left, right) => right.length - left.length);
  if (!words.length || !text) return [];
  const items: FoldItem[] = [];
  let offset = 0;
  for (const character of text) {
    items.push({ value: character.toLocaleLowerCase("hy-AM"), start: offset, end: offset + character.length });
    offset += character.length;
  }
  // Բաժանում ենք բազմատառ արժեքները, որ ամեն տառ իր բնօրինակ դիրքն ունենա։
  const letters: FoldItem[] = items.flatMap((item) => Array.from(item.value, (value) => ({ ...item, value })));
  const folded = foldOrthographyItems(letters).flatMap((item) => Array.from(foldSpelling(item.value), (value) => ({ ...item, value })));
  const haystack = folded.map((item) => item.value).join("");
  // Ամեն դիրքի համար՝ haystack-ի ինդեքսից դեպի folded տարր (մեկ տառ = մեկ UTF-16 միավոր հայերենում)։
  const at: FoldItem[] = [];
  for (const item of folded) for (let unit = 0; unit < item.value.length; unit += 1) at.push(item);
  const taken: Array<{ start: number; end: number }> = [];
  for (const word of words) {
    for (let index = haystack.indexOf(word); index >= 0; index = haystack.indexOf(word, index + word.length)) {
      const start = at[index]?.start;
      const end = at[index + word.length - 1]?.end;
      if (start === undefined || end === undefined) continue;
      if (taken.some((range) => start < range.end && end > range.start)) continue;
      taken.push({ start, end });
    }
  }
  return taken.sort((left, right) => left.start - right.start);
}

/** foldOrthographyItems for a plain lowercase string. */
export function foldOrthography(value: string) {
  return foldOrthographyItems(Array.from(value, (character, index) => ({ value: character, start: index, end: index + 1 }))).map((item) => item.value).join("");
}

/**
 * The search form of a text: punctuation and invisible marks removed, lowercase, and classical
 * and reformed spellings folded together ("ՏԷՐՆ ԻՄ ՀՈՎԻՒՆ Է" = "Տերն իմ հովիվն է").
 * Used for the index and for queries alike; the shown text never changes.
 */
export function normalizeTelegramSearchText(value: string) {
  return foldOrthography(rawNormalize(value));
}

function rawNormalize(value: string) {
  return value.normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/gu, "")
    .replace(/[\u0300-\u036f]/gu, "")
    .replace(/[՚-՟]/gu, "")
    .replace(/[։֍֎.,!?;:()[\]{}"'`´‘’‚‛“”„‟«»‹›—–-]+/gu, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/gu, " ")
    .toLocaleLowerCase("hy-AM")
    .replace(/եւ/gu, "և")
    .trim();
}

/**
 * Classical and reformed Armenian spellings compared as one: է/ե and օ/ո ("սէր" = "սեր",
 * "Օրհնեալ" ≈ "որհնեալ"). One letter for one letter, so match positions stay the same.
 */
export function foldSpelling(value: string) {
  return value.replaceAll("է", "ե").replaceAll("օ", "ո");
}

export function armenianToLatin(value: string) {
  return replacePairs(normalizeTelegramSearchText(value), armenianToLatinPairs).replace(/\s+/gu, " ").trim();
}

export function latinToArmenian(value: string) {
  return replacePairs(normalizeTelegramSearchText(value), latinToArmenianPairs).replace(/\s+/gu, " ").trim();
}

// Common informal Latin spellings mapped to the canonical forms that armenianToLatin indexes.
const latinSpellingPairs: Array<[string, string]> = [["gh", "x"], ["ou", "u"], ["tch", "ch"]];

export function searchAliases(value: string) {
  const normalized = normalizeTelegramSearchText(value);
  if (!normalized) return [];
  const aliases = new Set<string>();
  if (/\p{Script=Armenian}/u.test(normalized)) aliases.add(armenianToLatin(normalized));
  if (/\p{Script=Latin}/u.test(normalized)) {
    // A Latin query's Armenian reading, folded like the index ("astvats" → "աստված").
    aliases.add(foldOrthography(latinToArmenian(normalized)));
    aliases.add(replacePairs(normalized, latinSpellingPairs));
    // A word's first Ո and Ե are said "vo" and "ye", and people type them so ("voromneri" → որոմների,
    // "yekeghetsi" → եկեղեցի): read them as the letters they stand for.
    const spoken = normalized.replace(/(^|\s)vo/gu, "$1o").replace(/(^|\s)ye/gu, "$1e");
    if (spoken !== normalized) {
      aliases.add(foldOrthography(latinToArmenian(spoken)));
      aliases.add(spoken);
    }
  }
  aliases.delete(""); aliases.delete(normalized);
  return [...aliases];
}

export function parseTelegramSearchQuery(value: string): ParsedTelegramSearchQuery {
  const original = Array.from(value.trim()).slice(0, 120).join("");
  const idMatch = /^(?:(#|id\s*:|tg\s*:)?\s*)(\d{1,10})$/iu.exec(original);
  const parsedId = idMatch ? Number(idMatch[2]) : 0;
  const messageIdIntent = idMatch && Number.isSafeInteger(parsedId) && parsedId > 0
    ? { kind: "message-id" as const, messageId: parsedId, explicit: Boolean(idMatch[1]) }
    : null;
  const normalized = normalizeTelegramSearchText(original);
  // Someone typing in Armenian letters means those words: transliterated spellings only help
  // queries typed in Latin letters ("saghmos"), so an Armenian query gets no aliases.
  const aliases = /\p{Script=Latin}/u.test(normalized) ? searchAliases(normalized) : [];
  return { original, normalized, tokens: normalized.split(" ").filter(Boolean).slice(0, 12), aliases, messageIdIntent };
}

// Ինչ է անում այս ֆայլը. որոնման տեքստի նորմալացումը՝ հին և նոր ուղղագրություն, լատինատառ գրություն, հարցման վերլուծություն։
// Կանչում են shared/telegram-search/ մյուս ֆայլերը (և դրսից՝ shared/telegram-search.ts-ի միջոցով)։
