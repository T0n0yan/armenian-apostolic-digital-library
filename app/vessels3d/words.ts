// Սպասքի անունները կայքի տեքստերում → բառարանի բացատրություն՝ նկարով և հղումով (տիրոջ խնդրանք, 2026-12-26)։
// Բացատրությունը նոր տեքստ չէ. առարկայի հաստատված նկարագրության առաջին նախադասությունն է (items.ts)։
import { applyTextEdits, type TextEdits } from "../utils/content-edits";
import { normalizeWord, type GlossaryTerm } from "../utils/glossary";
import { VESSEL_GROUPS, type VesselId } from "./items";

/** Միայն եկեղեցական էջերում. ուրիշ տեղ նույն բառը սովորական իմաստ ունի (ճրագի աշտանակ, ջրի փարչ)։ */
const CHURCH = ["/church", "/liturgy"];
const singular = (word: string) => ["", "ը", "ն", "ի", "ին", "ից", "ով", "ում"].map((ending) => word + ending);

/**
 * `forms`՝ ինչ բառերով է հիշատակվում։ Երկիմաստները չկան. «տապանակ» (Նոյյան), «գեղարդ» (վանք), «խաչ», «աղավնի», «ճաճանչ» (շող)։
 * `exact`՝ միայն այս ձևերը. «նշխարներ»-ը և «նշխարք»-ը սրբերի մասունքներն են, ոչ թե Պատարագի նշխարը։
 */
const WORDS: Partial<Record<VesselId, { forms: string[]; exact?: true; only?: string[] }>> = {
  nshkhar: { forms: singular("նշխար"), exact: true, only: CHURCH },
  aghavni: { forms: ["մյուռոնաթափ"] },
  geghard: { forms: ["աստվածամուխ"] },
  skih2: { forms: ["սկիհ"] },
  maghzma: { forms: ["մաղզմա"] },
  masnatup2: { forms: ["մասնատուփ"] },
  khach: { forms: ["ձեռախաչ"] },
  burvar: { forms: ["բուրվառ"] },
  tapanak: { forms: ["խնկաման"] },
  khnkaman: { forms: ["խնկանոց"] },
  kshots: { forms: ["քշոց"] },
  ashtanak: { forms: ["աշտանակ"], only: CHURCH },
  sapor: { forms: ["փարչ"], only: CHURCH },
  "khachvar-khachelutyun": { forms: ["խաչվառ"] },
  grakal: { forms: ["գրակալ"] },
};

const firstSentence = (text: string) => `${text.split("։")[0].trim()}։`;

/** Բառարանը՝ սպասքի նկարներով. բազայում եղած բառը մնում է իր բացատրությամբ և ստանում նկար, մյուսներն ավելանում են։ */
export function withVessels(terms: GlossaryTerm[], edits: TextEdits): GlossaryTerm[] {
  const groups = applyTextEdits(VESSEL_GROUPS, edits, "vessel:", (item) => item.key);
  const known = new Map(terms.map((term) => [normalizeWord(term.word), term.id]));
  const pictures = new Map<number, GlossaryTerm["picture"]>(), added: GlossaryTerm[] = [];
  groups.forEach((group, index) => {
    const words = WORDS[group.key];
    if (!words) return;
    const picture = { src: group.variants[0].thumb, to: `/church/symbols?item=${group.variants[0].id}` };
    const id = known.get(normalizeWord(words.forms[0]));
    if (id !== undefined) pictures.set(id, picture);
    // Բազայի id-ները դրական են, մերը՝ բացասական, որ երբեք չհամընկնեն
    else added.push({ id: -1 - index, word: group.title, forms: words.forms, exact: words.exact, only: words.only, meaning: firstSentence(group.text), note: "", verified: true, kind: "word", picture });
  });
  return [...terms.map((term) => pictures.has(term.id) ? { ...term, picture: pictures.get(term.id) } : term), ...added];
}

// Ինչ է անում այս ֆայլը. սպասքի անունները դարձնում է բառարանի բառեր՝ նկարով և հղումով. կանչում է routes/glossary-api.ts-ը։
