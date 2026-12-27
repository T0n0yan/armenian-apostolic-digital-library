// Պատարագամատույցի որոնում՝ ամբողջությամբ բրաուզերում (առանց սերվերի, ակնթարթային)։
// Հասկանում է հայատառ (գրաբար և աշխարհաբար ուղղագրությամբ), լատինատառ (voghjuyn, qahana, xaxaxutyun),
// ռուսատառ (аветаран), բառի սկիզբը և փոքր տառասխալները։
import { type BookRow, type Landmark, type Para, SIGNS, WHO_LABEL } from "./patarag-book";

/** Որ դաշտում է գտնվել. g՝ ցույց տրվող գրաբարը, full՝ աղոթքի ամբողջը (կայքում միայն սկիզբն է), a՝ աշխարհաբարը։ */
export type SearchField = "g" | "full" | "a" | "title";
export type SearchHit = { row: number; field: SearchField; score: number; words: Array<{ t: string; hit: boolean }>; cutStart: boolean; cutEnd: boolean; kind: Kind };
type Kind = "moment" | "say" | "note";
type Entry = { row: number; field: SearchField; kind: Kind; words: string[]; keys: string[]; joined: string; plain: string };

const LIGATURES: Record<string, string> = { "ﬓ": "մն", "ﬔ": "մե", "ﬕ": "մի", "ﬖ": "վն", "ﬗ": "մխ", "և": "եւ" };
const VOWEL = "աեէըիոօ";

/**
 * Գրաբարն ու աշխարհաբարը՝ մեկ ուղղագրության. «Ողջոյն = ողջույն», «Աստուած = Աստված», «Աւետարան = Ավետարան»,
 * «եւ = և», «Տէր = Տեր», «մօր = մոր»։ Շեշտ, պարույր, հարցական նշանները հանվում են։
 */
export function unifyArmenian(text: string) {
  return text
    .replace(/[ﬓﬔﬕﬖﬗև]/gu, (char) => LIGATURES[char] ?? char)
    .toLocaleLowerCase("hy")
    .replace(/[՛՜՞՚՟´`'’‘]/gu, "")
    .replace(/եա/gu, "յա")
    .replace(/իւ/gu, "յու")
    .replace(new RegExp(`ու(?=[${VOWEL}])`, "gu"), "վ")
    .replace(/(?<!ո)ւ/gu, "վ")
    .replace(/(?<=[\p{L}])ոյ/gu, "ույ")
    .replace(/օ/gu, "ո")
    .replace(/է/gu, "ե");
}

// Հնչյունային «կմախք». հայերենը, լատինատառը և ռուսատառը՝ նույն տառերով (h, յ, ը՝ չեն հաշվվում,
// կ/ք՝ k, տ/թ՝ t, ծ/ց/ձ՝ c, ճ/չ՝ C, ջ/ժ՝ j, խ/ղ՝ x, ռ/ր՝ r, պ/փ՝ p)։
const ARMENIAN_KEY: Record<string, string> = {
  ա: "a", բ: "b", գ: "g", դ: "d", ե: "e", զ: "z", է: "e", ը: "", թ: "t", ժ: "j", ի: "i", լ: "l", խ: "x", ծ: "c", կ: "k",
  հ: "", ձ: "c", ղ: "x", ճ: "C", մ: "m", յ: "", ն: "n", շ: "S", ո: "o", չ: "C", պ: "p", ջ: "j", ռ: "r", ս: "s", վ: "v",
  տ: "t", ր: "r", ց: "c", ւ: "v", փ: "p", ք: "k", օ: "o", ֆ: "f", U: "u",
};
const CYRILLIC_KEY: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "o", ж: "j", з: "z", и: "i", й: "", к: "k", л: "l", м: "m", н: "n", о: "o",
  п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "c", ч: "C", ш: "S", щ: "S", ъ: "", ы: "i", ь: "", э: "e", ю: "u", я: "a",
};
const LATIN_PAIRS: Array<[RegExp, string]> = [
  [/tch/g, "C"], [/ch/g, "C"], [/sh/g, "S"], [/zh/g, "j"], [/dj/g, "j"], [/kh/g, "x"], [/gh/g, "x"],
  [/ts/g, "c"], [/tz/g, "c"], [/dz/g, "c"], [/th/g, "t"], [/ph/g, "p"], [/ou/g, "u"],
];
const LATIN_KEY: Record<string, string> = { q: "k", w: "S", y: "", h: "" };

/** Մեկ բառի կմախքը (ցանկացած այբուբենով)։ «Ողջույն», «voghjuyn», «oxjuyn»՝ նույնը. «oxjun»։ */
export function wordKey(word: string) {
  let value = unifyArmenian(word).replace(/ու/gu, "U");
  // Բառասկզբի «ո»-ն արտասանվում է «վո» (Որդի = vordi)
  value = value.replace(/^vo/u, "o").replace(/^во/u, "о");
  for (const [pattern, replacement] of LATIN_PAIRS) value = value.replace(pattern, replacement);
  let key = "";
  for (const char of value) {
    if (char in ARMENIAN_KEY) key += ARMENIAN_KEY[char];
    else if (char in CYRILLIC_KEY) key += CYRILLIC_KEY[char];
    else if (char in LATIN_KEY) key += LATIN_KEY[char];
    else if (/[a-zCSU0-9]/u.test(char)) key += char;
  }
  return key.replace(/(.)\1+/gu, "$1");
}

/** Տեքստի բառերը (կետադրությունը՝ բառից դուրս)։ */
const splitWords = (text: string) => text.split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word));
const clean = (text: string) => text.replace(/[\\[\]✣*]/gu, " ");

/** Տառասխալներ. Դամերաու–Լևենշտեյն, max-ից մեծը՝ max + 1 (արագ ելք)։ */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows: number[][] = [];
  for (let i = 0; i <= a.length; i++) rows.push([i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let best = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, rows[i - 2][j - 2] + 1);
      rows[i][j] = value;
      best = Math.min(best, value);
    }
    if (best > max) return max + 1;
  }
  return rows[a.length][b.length];
}

/** Որքան լավ է բառը համապատասխանում հարցման բառին (0՝ ոչ)։ last՝ հարցման վերջին բառն է (դեռ գրվում է)։ */
function wordScore(token: string, key: string, last: boolean) {
  if (!token || !key) return 0;
  if (key === token) return 10;
  if (key.startsWith(token)) return token.length >= 2 || last ? 8 : 0;
  if (token.length >= 3 && key.includes(token)) return 5;
  if (token.length < 4) return 0;
  const allowed = token.length >= 7 ? 2 : 1;
  if (key.length > token.length && distance(token, key.slice(0, token.length), allowed) <= allowed) return 4;
  if (distance(token, key, allowed) <= allowed) return 4;
  return 0;
}

const paraText = (paras: Para[] | undefined) => (paras ?? []).map((para) => ("t" in para ? para.t : "")).filter(Boolean).join(" ");

/** Որոնման ինդեքսը (մեկ անգամ, որոնումը բացելիս)։ Միայն կայքում ցույց տրվող տողերը։ */
export function buildSearchIndex(rows: BookRow[], landmarks: Landmark[]): Entry[] {
  const entries: Entry[] = [];
  const add = (row: number, field: SearchField, kind: Kind, text: string | undefined) => {
    const words = splitWords(clean(text ?? ""));
    if (!words.length) return;
    const keys = words.map(wordKey);
    entries.push({ row, field, kind, words, keys, joined: ` ${keys.join(" ")} `, plain: ` ${unifyArmenian(words.join(" ")).replace(/[^\p{L}\p{N}\s]/gu, "")} ` });
  };
  rows.forEach((row, index) => {
    if (row.only === "full") return;
    if (row.k === "h") { add(index, "title", "moment", row.g); add(index, "title", "moment", row.a); }
    else if (row.k === "say") {
      const shown = row.bk?.t ?? paraText(row.g?.paras);
      add(index, "g", "say", shown);
      // Պատարագչի աղոթքից կայքում միայն սկիզբն է. ամբողջը՝ առանձին (գտնելիս բացվում է «Ամբողջ աղոթքը»)
      if (row.inc && !row.bk?.v) {
        const full = paraText(row.g?.paras);
        if (full && unifyArmenian(full) !== unifyArmenian(shown)) add(index, "full", "say", full);
      }
      add(index, "a", "say", paraText(row.a?.paras));
    } else if (row.k === "rubric") { add(index, "g", "note", row.g?.join(" ")); add(index, "a", "note", row.a?.join(" ")); }
    else if (row.k === "explain" || row.k === "sign") add(index, row.k === "sign" ? "title" : "a", row.k === "sign" ? "moment" : "note", row.k === "sign" ? SIGNS[row.sign] : row.a);
    else if (row.k === "vary") add(index, "title", "note", `${row.title} ${row.a}`);
    else if (row.k === "image") add(index, "title", "note", row.caption);
  });
  for (const mark of landmarks) add(mark.row, "title", "moment", mark.title);
  return entries;
}

/** Հարցման բառերը (կմախքներով)։ Ամեն բառի տարբերակները. «х/kh»-ով սկսվողը կարող է լինել «Հ» (Хайр = Հայր)։ */
export function queryTokens(query: string) {
  return splitWords(clean(query)).map(wordKey).filter(Boolean);
}
const variants = (token: string) => token.startsWith("x") && token.length > 2 ? [token, token.slice(1)] : [token];

const KIND_BONUS: Record<Kind, number> = { moment: 8, say: 0, note: -2 };
const FIELD_BONUS: Record<SearchField, number> = { title: 0, g: 2, a: 1, full: -3 };

/**
 * Որոնում. բոլոր բառերը պետք է գտնվեն (եթե ոչինչ չկա՝ բավական է բառերի մեծ մասը)։ Ամեն տողից՝ լավագույն դաշտը։
 * Առաջինը՝ ամբողջական արտահայտությունը, պահերը (վերնագրերը), հետո՝ բառասկիզբը, տառասխալով գտնվածը՝ վերջում։
 */
export function searchBook(entries: Entry[], query: string, limit = 40): SearchHit[] {
  const tokens = queryTokens(query);
  if (!tokens.length) return [];
  const phrase = ` ${tokens.join(" ")}`;
  const plainQuery = unifyArmenian(splitWords(clean(query)).join(" ")).replace(/[^\p{L}\p{N}\s]/gu, "").trim();
  const run = (needed: number) => {
    const best = new Map<number, SearchHit>();
    for (const entry of entries) {
      let total = 0;
      let found = 0;
      const hits = new Set<number>();
      tokens.forEach((token, at) => {
        const scores = entry.keys.map((key) => Math.max(...variants(token).map((form, alt) => Math.max(0, wordScore(form, key, at === tokens.length - 1) - alt))));
        const top = Math.max(...scores);
        if (!top) return;
        found++;
        total += top;
        // Նշվում են միայն լավագույն համընկնումները (ոչ թե ամեն պատահական բառասկիզբ)
        scores.forEach((score, place) => { if (score >= top - 1) hits.add(place); });
      });
      if (found < needed) continue;
      if (tokens.length > 1 && entry.joined.includes(phrase)) total += 15;
      if (plainQuery.length >= 3 && entry.plain.includes(plainQuery)) total += 12;
      total += KIND_BONUS[entry.kind] + FIELD_BONUS[entry.field] - (tokens.length - found) * 6;
      // Կարճ տողում գտնվածը ավելի ճշգրիտ է (օր.՝ «Ամէն»-ը ինքնուրույն)
      total -= Math.min(4, entry.keys.length / 25);
      const previous = best.get(entry.row);
      if (previous && previous.score >= total) continue;
      best.set(entry.row, { row: entry.row, field: entry.field, kind: entry.kind, score: total, ...snippet(entry.words, hits) });
    }
    return [...best.values()];
  };
  let hits = run(tokens.length);
  if (!hits.length && tokens.length > 2) hits = run(Math.ceil(tokens.length * 0.6));
  return hits.sort((a, b) => b.score - a.score || a.row - b.row).slice(0, limit);
}

/** Գտնված տեղի շուրջը՝ մոտ 16 բառ, գտնված բառերը նշված։ */
function snippet(words: string[], hits: Set<number>) {
  const first = Math.min(...hits);
  const start = Number.isFinite(first) ? Math.max(0, first - 5) : 0;
  const end = Math.min(words.length, start + 16);
  return {
    words: words.slice(start, end).map((t, at) => ({ t, hit: hits.has(start + at) })),
    cutStart: start > 0,
    cutEnd: end < words.length,
  };
}

/** Խոսողի անունը արդյունքում (գրքույկի անունը, եթե կա)։ */
export function speakerOf(row: BookRow) {
  if (row.k !== "say" || row.who === "cont") return "";
  return row.bk?.l ?? (row.bk?.w ? WHO_LABEL.grabar[row.bk.w] : undefined) ?? row.g?.label ?? WHO_LABEL.grabar[row.who] ?? "";
}

// Ինչ է անում այս ֆայլը. Պատարագամատույցի որոնումը բրաուզերում (տեքստ, վերնագրեր, կանգնել/նստել/ծնկել նշանները). կանչում է components/patarag-search.tsx-ը։
