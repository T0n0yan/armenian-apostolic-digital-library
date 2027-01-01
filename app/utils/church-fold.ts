// Որոնման բառերի ձևափոխումներ («Կարգեր և վարքեր»-ի որոնում). նույն ֆունկցիաներն են
// աշխատում և՛ ինդեքսի, և՛ հարցման վրա, որ համեմատվեն նույն ձևերը։

/** Բառի միջի շեշտ/հարց/բացականչություն նշանները. հանվում են առանց բացատի (կարելի՞ → կարելի) */
const INNER_MARKS = /[՛՜՞]/g;

/** Բառերը՝ իրենց դիրքով բնօրինակ տեքստում (ընդգծման համար)։ */
export type WordSpan = { word: string; start: number; end: number };

/** Տեքստը բառերի. կետադրությունը (՝ ։ « » , . ? ! — և այլն) բաժանարար է։ */
export function words(text: string): WordSpan[] {
  const list: WordSpan[] = [];
  for (const match of text.matchAll(/[\p{L}\p{N}՛՜՞]+/gu)) {
    const word = match[0].replace(INNER_MARKS, "");
    if (word) list.push({ word, start: match.index, end: match.index + match[0].length });
  }
  return list;
}

/** Փոքրատառ, բացատները մեկ, կետադրությունը՝ բացատ։ */
export function normalizeText(text: string) {
  return words(text.toLowerCase()).map((span) => span.word).join(" ");
}

/**
 * Հայերեն բառի համեմատման ձևը. դասական ուղղագրությունը՝ նորի (իւ→յու, եա→յա, աւ→ավ, Յ→Հ բառասկզբում),
 * և→եվ, է→ե, օ→ո (ձայնով նույնն են, մարդիկ խառնում են)։ Մուտքը՝ փոքրատառ մեկ բառ։
 */
export function foldWord(word: string) {
  let value = word.toLowerCase().replace(INNER_MARKS, "")
    .replace(/և/g, "եվ")
    // իւ՝ ձայնավորից առաջ և բառի վերջում՝ իվ (հիւանդ, թիւ), մնացածում՝ յու (արիւն, ութիւն)
    .replace(/(հով|պատ|հաշ)իւ(?=ն)|իւ(?=$|[աեէըիոօ])/g, "$1իվ")
    .replace(/իւ/g, "յու")
    .replace(/եա/g, "յա")
    .replace(/ուա/g, "վա");
  // ւ առանց ո-ի՝ վ (աւ→ավ, եւ→եվ)
  value = value.replace(/(^|[^ո])ւ/g, "$1վ");
  value = value.replace(/^յ(?=[աեէիոօու])/, "հ").replace(/([աո])յ$/, "$1");
  return value.replace(/է/g, "ե").replace(/օ/g, "ո");
}

const ARM_TO_COARSE: Record<string, string> = {
  ա: "a", բ: "b", գ: "g", դ: "d", ե: "e", զ: "z", ը: "y", թ: "t", ժ: "j", ի: "i", լ: "l", խ: "x", ծ: "c", կ: "k", հ: "h",
  ձ: "D", ղ: "x", ճ: "C", մ: "m", յ: "y", ն: "n", շ: "S", ո: "o", չ: "C", պ: "p", ջ: "j", ռ: "r", ս: "s", վ: "v", տ: "t",
  ր: "r", ց: "c", փ: "p", ք: "k", ֆ: "f",
};

// Կրկնվող տառերը՝ մեկ (թվերը՝ ոչ, այլապես «22»-ը կդառնար «2»)
const collapse = (value: string) => value.replace(/(\D)\1+/g, "$1");

/**
 * Հնչյունային «կմախք»՝ լատինատառ, մոտավոր. մարդիկ տարբեր կերպ են գրում (q/k→ք, ts/c→ց/ծ, gh/x→ղ/խ),
 * ուստի նման հնչյունները դառնում են մեկ նշան (տ/թ→t, պ/փ→p, կ/ք→k, ր/ռ→r, չ/ճ→C, ց/ծ→c, ղ/խ→x, ժ/ջ→j)։
 */
export function coarseArmenian(folded: string) {
  let out = "";
  for (let index = 0; index < folded.length; index++) {
    const char = folded[index];
    if (char === "ո" && folded[index + 1] === "ւ") { out += "u"; index++; continue; }
    out += ARM_TO_COARSE[char] ?? (/[a-z0-9]/.test(char) ? char : "");
  }
  return collapse(out);
}

/** Լատինատառ բառը՝ նույն կմախքին (qarasunq, karasunk, mard e mahacel)։ */
export function coarseLatin(word: string) {
  const value = word.toLowerCase()
    .replace(/^ye/, "e").replace(/^vo/, "o")
    .replace(/tch/g, "C").replace(/ch/g, "C").replace(/sh/g, "S").replace(/zh/g, "j").replace(/gh/g, "x").replace(/kh/g, "x")
    .replace(/dz/g, "D").replace(/ts|tz/g, "c").replace(/th/g, "t").replace(/ph/g, "p")
    .replace(/ou|oo/g, "u").replace(/w/g, "v").replace(/q/g, "k");
  return collapse(value.replace(/[^a-zA-Z0-9]/g, ""));
}

const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "o", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "c", ч: "C", ш: "S", щ: "S", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya",
};

/** Ռուսատառ հայերենը («карасунк», «сагмос»)՝ նույն կմախքին։ */
export function coarseCyrillic(word: string) {
  const value = word.toLowerCase().replace(/дз/g, "D").replace(/гх/g, "x").replace(/кх/g, "x");
  return collapse([...value].map((char) => CYR[char] ?? char).join("").replace(/[^a-zA-Z0-9]/g, ""));
}

/**
 * Հայերեն հնչյունային ստեղնաշարը (Armenian Phonetic). մարդը մտադրվել է հայերեն գրել, բայց
 * անգլերեն դասավորությամբ է գրել («mwm» → «մոմ»)։
 */
const KEYBOARD: Record<string, string> = {
  q: "ք", w: "ո", e: "ե", r: "ր", t: "տ", y: "ը", u: "ւ", i: "ի", o: "օ", p: "պ", "[": "խ", "]": "ծ", "\\": "շ",
  a: "ա", s: "ս", d: "դ", f: "ֆ", g: "գ", h: "հ", j: "յ", k: "կ", l: "լ", z: "զ", x: "ղ", c: "ց", v: "վ", b: "բ",
  n: "ն", m: "մ", "1": "է", "2": "թ", "3": "փ", "4": "ձ", "5": "ջ", "7": "և", "8": "ռ", "9": "չ", "0": "ճ", "=": "ժ",
};

export function fromKeyboard(word: string) {
  return [...word.toLowerCase()].map((char) => KEYBOARD[char] ?? char).join("");
}

/** Վերջավորություններ՝ ամենաերկարից կարճ (հոլովներ, հոգնակի, բայի ձևեր, ստացական «ս»՝ հայրս)։ */
const SUFFIXES = [
  "ություններից", "ությունների", "ությունները", "ություններ", "ությունից", "ությունով", "ությունը", "ության", "ություն",
  "ներից", "ներով", "ներում", "ներին", "ները", "ների", "երից", "երով", "երում", "երին", "ական", "ացավ", "եցավ", "եցին",
  "երը", "երի", "երն", "ներ", "եր", "վել", "վեց", "ում", "ից", "ով", "ին", "ել", "ալ", "ավ", "եց", "եմ", "ենք", "ես",
  "ը", "ն", "ի", "ս", "ու",
].sort((left, right) => right.length - left.length);

/** Պարզ արմատ. մեկ վերջավորություն, արմատը՝ առնվազն 3 տառ (մոմից → մոմ, քառասունքը → քառասունք)։ */
export function stem(folded: string) {
  const length = [...folded].length;
  for (const suffix of SUFFIXES) {
    if (folded.endsWith(suffix) && length - suffix.length >= 3) return folded.slice(0, -suffix.length);
  }
  return folded;
}

/** Լատինատառ կմախքի վերջավորություններ (pahqi → pahk, qarasunqy → karasunk)։ */
const COARSE_SUFFIXES = ["neric", "nerov", "nerum", "nery", "neri", "eric", "erov", "erum", "ery", "eri", "ner", "er", "um", "ic", "ov", "in", "el", "al", "av", "y", "n", "i", "u"]
  .sort((left, right) => right.length - left.length);

export function coarseStem(coarse: string) {
  for (const suffix of COARSE_SUFFIXES) {
    if (coarse.endsWith(suffix) && coarse.length - suffix.length >= 3) return coarse.slice(0, -suffix.length);
  }
  return coarse;
}

/** Լևենշտեյնի հեռավորություն՝ սահմանով (max-ից մեծը՝ max + 1)։ */
export function distance(left: string, right: string, max: number) {
  if (Math.abs(left.length - right.length) > max) return max + 1;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row++) {
    const current = [row];
    let best = row;
    for (let column = 1; column <= right.length; column++) {
      const cost = left[row - 1] === right[column - 1] ? 0 : 1;
      current[column] = Math.min(previous[column] + 1, current[column - 1] + 1, previous[column - 1] + cost);
      best = Math.min(best, current[column]);
    }
    if (best > max) return max + 1;
    previous = current;
  }
  return previous[right.length];
}

/** Թույլատրելի տառասխալ. 1՝ 4–7 տառ, 2՝ 8+ տառ, կարճ բառերում՝ 0։ */
export const fuzzyLimit = (length: number) => (length >= 8 ? 2 : length >= 4 ? 1 : 0);

/** Բառեր, որոնք դասավորության ժամանակ գրեթե կշիռ չունեն (բայց չեն հանվում)։ */
export const STOP_WORDS = new Set([
  "ինչ", "ինչի", "ոնց", "ինչպես", "կարելի", "ե", "որ", "եմ", "ենք", "ես", "եք", "են", "պետք", "ու", "եվ", "ի", "մի", "թե", "կա",
  "չի", "ել", "ով", "որտեղ", "երբ", "իմ", "մեր", "մեզ", "ա", "անել", "անեմ", "անենք", "համար", "հետ", "մասին", "կամ", "այդ", "այս", "առաջ",
  "inch", "vonc", "onc", "inchpes", "e", "u", "ev", "em", "enq", "erb", "vor", "or", "petq", "kareli", "anel", "anem",
]);

// Ինչ է անում այս ֆայլը. բառերի համեմատման ձևերը (ուղղագրություն, վերջավորություն, լատինատառ, տառասխալ). կանչում են Կարգերի և գրադարանի որոնման շարժիչները։
