/**
 * Սրբավայրի անվան միասնական ձևը (տիրոջ որոշում, 2026-12-12).
 * 1. «Սուրբ [անուն] [տեսակ]». տեսակը (եկեղեցի, մատուռ, վանք…) վերջում և փոքրատառ։
 * 2. «Սուրբ»՝ միշտ լրիվ և մեծատառ (ոչ «Ս.», «Սբ.», «սուրբ»)։
 * 3. Ժամանակակից ուղղագրություն. «և» (ոչ «եւ»), բառի ներսում «ե», «ո» (ոչ «է», «օ»), առանց հոդի («եկեղեցի»)։
 * 4. Ոչ լատինատառ, ոչ ռուսատառ։ Գրաբար պատմական անունները (Զվարթնոց, Սրբոց Հրեշտակապետաց) մնում են։
 * Այստեղ միայն մեխանիկական մասն է. փակագծերում հայերեն երկրորդ անունը և գյուղի անունը ձեռքով են ուղղվում։
 */
import type { PlaceKind } from "./places";

const KIND_WORD: Partial<Record<PlaceKind, string>> = { church: "եկեղեցի", chapel: "մատուռ", monastery: "վանք" };
const KIND_WORDS = new Set(["եկեղեցի", "մատուռ", "վանք", "տաճար", "անապատ", "համալիր", "մատուռ-մկրտարան"]);
// Հոդով կամ տառասխալով գրված տեսակը՝ ճիշտ ձևով։
const ARTICLE = new Map([["եկեղեցին", "եկեղեցի"], ["եկեցեղի", "եկեղեցի"], ["վանքը", "վանք"], ["մատուռը", "մատուռ"], ["տաճարը", "տաճար"]]);
const FOREIGN = /[A-Za-zА-Яа-яЁё]/u;

const lower = (word: string) => word.toLocaleLowerCase("hy");
const kindOf = (word: string) => ARTICLE.get(lower(word)) ?? (KIND_WORDS.has(lower(word)) ? lower(word) : null);
const endsWithKind = (words: string[]) => {
  const last = lower(words[words.length - 1] ?? "").replace(/\)$/u, "");
  return last.split("-").some((part) => KIND_WORDS.has(part)) || last.endsWith("վանք") || last.endsWith("տաճար");
};

/** Բերում է անունը միասնական ձևի։ `kind`-ը տալու դեպքում «Սուրբ Հակոբ»-ին ավելանում է տեսակը։ */
export function normalizePlaceName(raw: string, kind?: PlaceKind) {
  const original = raw.normalize("NFC").replace(/\s+/gu, " ").trim();
  let text = original
    .replace(/\s*\([^)]*[A-Za-zА-Яа-яЁё][^)]*\)/gu, "")
    .replace(/[A-Za-zА-Яа-яЁё]+/gu, "")
    .replace(/(^|[\s«(])(?:Ս\.|Սբ\.?|սբ\.?|սուրբ|Սռւրբ|սռւրբ)(?=\s)/gu, "$1Սուրբ")
    .replace(/Եւ/gu, "Եվ")
    .replace(/եւ/gu, "և")
    .replace(/(?<=[Ա-Ֆա-և])է/gu, "ե")
    .replace(/(?<=[Ա-Ֆա-և])օ/gu, "ո")
    .replace(/\(\s+/gu, "(").replace(/\s+\)/gu, ")").replace(/\s+/gu, " ").trim();
  if (!text || FOREIGN.test(text)) return original;

  // «…, Լեռնապատ». գյուղը երևում է առանձին, անվան մեջ պետք չէ։
  text = text.replace(/,\s*[^,()]+$/u, "");
  // Փակագծի մասը («(Անապատ)») առանձին է, տեսակը դրվում է նրանից առաջ։
  const bracket = text.indexOf(" (");
  const tail = bracket > 0 ? text.slice(bracket) : "";
  let words = (bracket > 0 ? text.slice(0, bracket) : text).split(" ").map((word, index) => (index > 0 ? kindOf(word) ?? word : word));
  const first = kindOf(words[0]);
  if ((first === "եկեղեցի" || first === "մատուռ") && words.length > 1 && !endsWithKind(words.slice(1))) words = [...words.slice(1), first];
  const kindWord = kind ? KIND_WORD[kind] : undefined;
  if (/^(Սուրբ|Սրբոց)$/u.test(words[0]) && words[1]) words[1] = words[1].charAt(0).toLocaleUpperCase("hy") + words[1].slice(1);
  const hasKind = endsWithKind(words) || endsWithKind(tail.split(" "));
  if (kindWord && /^(Սուրբ|Սրբոց)$/u.test(words[0]) && words.length > 1 && !hasKind) words.push(kindWord);
  text = words.join(" ") + tail;
  return text.charAt(0).toLocaleUpperCase("hy") + text.slice(1);
}

// ── Ինչ է անում այս ֆայլը ──
// Սրբավայրի անունը բերում է միասնական ձևի (կանոնը՝ վերևում)։ Կանչում են places.server.ts-ի
// createPlace/updatePlace-ը (ադմին, բոտ, կայքի ձև) և migration 0083-ի պատրաստման script-ը։
