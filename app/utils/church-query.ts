// «Կարգեր և վարքեր»-ի որոնման հարցման նախապատրաստում. մարդը կարող է գրել անգլերեն, ռուսերեն,
// լատինատառ կամ ռուսատառ հայերեն։ Այստեղ հարցումը դառնում է հայերեն բառեր, որ շարժիչը (church-find.ts)
// գտնի նույնը, ինչ հայերեն գրելիս (հոմանիշներով հանդերձ)։
import { coarseArmenian, coarseCyrillic, coarseLatin, coarseStem, foldWord } from "./church-fold";
import { FOREIGN_PHRASES, foreignPlain, foreignWord } from "../../shared/search-foreign";

/** Հոմանիշներ. բովանդակության մեջ գրված է այլ բառով։ */
export const SYNONYMS: Record<string, string[]> = {
  քավոր: ["կնքահայր", "կնքամայր"],
  կնքահայր: ["քավոր"],
  տերտեր: ["քահանա"],
  հարսանիք: ["պսակ"],
  կնունք: ["մկրտություն"],
  մոմավառություն: ["մոմ"],
  դաշտան: ["ամսական"],
  ամուսնալուծվել: ["ամուսնալուծություն"],
  բաժանվել: ["ամուսնալուծություն"],
  շարական: ["շարականներ"],
  տրնդեզ: ["տյառնընդառաջ"],
};

const ARMENIAN = /\p{Script=Armenian}/u;
const CYRILLIC = /\p{Script=Cyrillic}/u;

/** Անգլերեն և ռուսերեն օժանդակ բառեր. «how to light a candle»-ից մնում է միայն «candle»-ը։ */
const FOREIGN_STOP = new Set([
  "how", "to", "a", "an", "the", "what", "is", "are", "do", "does", "can", "could", "i", "we", "my", "our", "in", "at", "of", "for", "on",
  "with", "should", "when", "where", "who", "why", "which", "it", "be", "and", "or", "me", "you", "your", "there", "this", "that",
  "need", "get", "go", "want", "about", "much", "many", "after", "before", "light", "put", "say", "tell", "allowed",
  "как", "что", "в", "во", "на", "и", "а", "ли", "можно", "нужно", "надо", "я", "мы", "мой", "моя", "для", "когда", "где", "кто",
  "почему", "зачем", "это", "с", "со", "к", "ко", "по", "о", "об", "не", "ни", "же", "бы", "если", "какой", "какая", "какие",
  "хочу", "поставить", "зажечь", "сделать", "после", "до", "сколько", "нам", "мне",
]);

/** Հոմանիշի բառերը՝ իրենց լատինատառ «կմախքով» (qavor, кавор → քավոր)։ */
const SYNONYM_BY_COARSE = new Map(Object.keys(SYNONYMS).flatMap((word) => {
  const coarse = coarseArmenian(foldWord(word));
  return [[coarse, word], [coarseStem(coarse), word]] as const;
}));

/** Լատինատառ կամ ռուսատառ բառը, եթե այն հոմանիշ ունեցող հայերեն բառ է։ */
function synonymWord(word: string) {
  const coarse = CYRILLIC.test(word) ? coarseCyrillic(word) : coarseLatin(word);
  return SYNONYM_BY_COARSE.get(coarse) ?? SYNONYM_BY_COARSE.get(coarseStem(coarse)) ?? null;
}

/**
 * Հարցումը՝ շարժիչի համար. այլ լեզվի բառերն ու արտահայտությունները՝ հայերեն, օժանդակ բառերը՝ հանված։
 * Եթե գոնե մեկ բառ թարգմանվեց, մնացած անծանոթ լատինատառ/ռուսատառ բառերը նույնպես հանվում են
 * (դրանք այլ լեզվի բառեր են, ոչ թե տառադարձված հայերեն, և պատահական արդյունքներ կտային)։
 */
export function churchQuery(query: string) {
  // «⚑» նշանը որոնվում է որպես «Ճշտել» (ստուգելիք տեղերը)
  let text = ` ${foreignPlain(query.replace(/⚑/gu, " ճշտել ")).replace(/[^\p{L}\p{N}՛՜՞\s]/gu, " ").replace(/\s+/g, " ")} `;
  let translated = false;
  for (const [phrase, armenian] of FOREIGN_PHRASES) {
    if (text.includes(` ${phrase} `)) { text = text.replace(` ${phrase} `, ` ${armenian} `); translated = true; }
  }
  const out: Array<{ word: string; armenian: boolean }> = [];
  for (const word of text.trim().split(" ").filter(Boolean)) {
    // Թիվը («псалом 50») թարգմանելիս չի կորչում
    if (ARMENIAN.test(word) || /^\p{N}+$/u.test(word)) { out.push({ word, armenian: true }); continue; }
    if (FOREIGN_STOP.has(word)) continue;
    const foreign = foreignWord(word);
    if (foreign) { out.push({ word: foreign, armenian: true }); translated = true; continue; }
    const synonym = synonymWord(word);
    out.push(synonym ? { word: synonym, armenian: true } : { word, armenian: false });
  }
  const kept = translated ? out.filter((item) => item.armenian) : out;
  return kept.length ? kept.map((item) => item.word).join(" ") : query;
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման հարցումը դարձնում է հայերեն (այլ լեզուներ, տառադարձություն, հոմանիշներ). կանչում է church-find.ts-ը։
