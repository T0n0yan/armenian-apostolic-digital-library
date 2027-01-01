import { editDistance } from "./search-correction";

/**
 * Այլ լեզուներով որոնում. անգլերեն, ռուսերեն, ֆրանսերեն, իսպաներեն, գերմաներեն, իտալերեն,
 * արաբերեն և պարսկերեն բառերը դառնում են գրադարանի հայերեն բառերը («psalm» → «Սաղմոս»),
 * իսկ ռուսատառ գրված հայերենը՝ լատինատառ («сагмос» → «sagmos»), որ հետո դառնա հայերեն։
 */
const FOREIGN_TERMS: Array<[string[], string]> = [
  [["prayer", "prayers", "pray", "молитва", "молитвы", "молиться", "prière", "prières", "oración", "oraciones", "gebet", "gebete", "preghiera", "preghiere", "صلاة", "دعاء", "نماز", "دعا"], "Աղոթք"],
  [["psalm", "psalms", "psalter", "псалом", "псалмы", "псалтирь", "псалтырь", "psaume", "psaumes", "salmo", "salmos", "psalmen", "salmi", "مزمور", "مزامير"], "Սաղմոս"],
  [["our father", "lord's prayer", "lords prayer", "отче наш", "хайр мер", "хаир мер", "айр мер", "аир мер", "notre père", "pater noster", "padre nuestro", "vater unser", "padre nostro", "أبانا الذي", "ای پدر ما"], "Հայր մեր"],
  [["gospel", "gospels", "evangel", "евангелие", "évangile", "evangelio", "evangelium", "vangelo", "إنجيل", "انجیل"], "Ավետարան"],
  [["bible", "holy bible", "библия", "biblia", "bibel", "bibbia", "الكتاب المقدس", "کتاب مقدس"], "Աստվածաշունչ"],
  [["question", "questions", "вопрос", "вопросы", "pregunta", "preguntas", "frage", "fragen", "domanda", "domande", "سؤال", "پرسش"], "Հարց"],
  [["lives of saints", "lives of the saints", "жития святых", "житие", "vies des saints", "vidas de santos", "heiligenleben", "vite dei santi"], "Սրբերի վարք"],
  [["saint", "saints", "святой", "святая", "святые", "sainte", "santo", "santa", "santos", "heilige", "heiliger", "قديس", "قديسين", "قدیس"], "Սուրբ"],
  [["jesus", "christ", "jesus christ", "иисус", "христос", "иисус христос", "jésus", "jésus christ", "jesús", "jesucristo", "cristo", "christus", "jesus christus", "gesù", "gesù cristo", "يسوع", "المسيح", "عیسی", "مسیح"], "Հիսուս Քրիստոս"],
  [["god", "бог", "dieu", "dios", "gott", "dio", "الله", "خدا"], "Աստված"],
  [["lord", "господь", "seigneur", "señor", "herr", "signore", "الرب", "خداوند"], "Տեր"],
  [["mary", "virgin mary", "мария", "богородица", "дева мария", "marie", "vierge marie", "maría", "virgen maría", "madonna", "مريم", "العذراء"], "Սուրբ Մարիամ Աստվածածին"],
  [["holy spirit", "святой дух", "saint esprit", "saint-esprit", "espíritu santo", "heiliger geist", "spirito santo", "الروح القدس", "روح القدس"], "Սուրբ Հոգի"],
  [["cross", "holy cross", "крест", "croix", "cruz", "kreuz", "croce", "صليب"], "Սուրբ Խաչ"],
  [["christmas", "nativity", "рождество", "noël", "navidad", "weihnachten", "natale", "الميلاد"], "Սուրբ Ծնունդ"],
  [["easter", "resurrection", "пасха", "воскресение", "pâques", "pascua", "ostern", "pasqua", "الفصح", "القيامة"], "Սուրբ Զատիկ"],
  [["ascension", "вознесение", "ascensión", "himmelfahrt", "ascensione"], "Համբարձում"],
  [["transfiguration", "преображение", "transfiguración", "verklärung", "trasfigurazione"], "Վարդավառ"],
  [["parable", "parables", "притча", "притчи", "parabole", "parábola", "gleichnis", "parabola"], "Առակ"],
  [["daily reading", "daily readings", "readings", "чтение", "чтения", "lectures", "lecturas", "lesungen", "letture"], "Օրվա ընթերցումներ"],
  [["liturgy", "divine liturgy", "mass", "литургия", "обедня", "liturgie", "messe", "misa", "liturgia", "messa", "قداس"], "Պատարագ"],
  [["fast", "fasting", "lent", "пост", "великий пост", "jeûne", "carême", "ayuno", "cuaresma", "fasten", "fastenzeit", "digiuno", "quaresima", "صوم"], "Պահք"],
  [["communion", "eucharist", "причастие", "евхаристия", "comunión", "kommunion", "comunione"], "Հաղորդություն"],
  [["confession", "исповедь", "confesión", "beichte", "confessione"], "Խոստովանություն"],
  [["baptism", "крещение", "baptême", "bautismo", "taufe", "battesimo", "معمودية"], "Մկրտություն"],
  [["church", "церковь", "храм", "église", "iglesia", "kirche", "chiesa", "كنيسة", "کلیسا"], "Եկեղեցի"],
  [["angel", "angels", "ангел", "ангелы", "ange", "anges", "ángel", "engel", "angelo", "ملاك", "فرشته"], "Հրեշտակ"],
  [["apostle", "apostles", "апостол", "апостолы", "apôtre", "apóstol", "apostel", "apostolo"], "Առաքյալ"],
  [["commandment", "commandments", "заповедь", "заповеди", "commandement", "mandamiento", "gebot", "gebote", "comandamento"], "Պատվիրան"],
  [["repentance", "покаяние", "repentance", "arrepentimiento", "buße", "busse", "pentimento", "توبة"], "Ապաշխարություն"],
  [["faith", "вера", "foi", "fe", "glaube", "fede", "إيمان", "ایمان"], "Հավատք"],
  [["love", "любовь", "amour", "amor", "liebe", "amore", "محبة", "عشق"], "Սեր"],
  [["hope", "надежда", "espoir", "esperanza", "hoffnung", "speranza", "رجاء", "امید"], "Հույս"],
  [["forgiveness", "прощение", "pardon", "perdón", "vergebung", "perdono", "مغفرة"], "Ներում"],
  [["gregory the illuminator", "григорий просветитель", "grégoire l'illuminateur", "gregorio el iluminador"], "Սուրբ Գրիգոր Լուսավորիչ"],
  [["narekatsi", "narek", "нарекаци", "нарек"], "Սուրբ Գրիգոր Նարեկացի"],
  [["shnorhali", "шнорали"], "Սուրբ Ներսես Շնորհալի"],
  // «Կարգեր և վարքեր»-ի բառեր (2026-12-15)
  [["godfather", "godmother", "godparent", "godparents", "крестный", "крестная", "крестные", "кум", "кума"], "Կնքահայր"],
  [["wedding", "marriage", "marry", "married", "matrimony", "венчание", "венчаться", "свадьба", "брак", "жениться"], "Պսակ"],
  [["baptize", "baptise", "christening", "крестить", "окрестить", "крестины"], "Մկրտություն"],
  [["chrismation", "миропомазание"], "Դրոշմ"],
  [["candle", "candles", "свеча", "свечи", "свечка"], "Մոմ"],
  [["priest", "father", "clergy", "священник", "батюшка", "поп"], "Քահանա"],
  [["deacon", "дьякон", "диакон"], "Սարկավագ"],
  [["bishop", "епископ"], "Եպիսկոպոս"],
  [["catholicos", "католикос"], "Կաթողիկոս"],
  [["funeral", "burial", "bury", "похороны", "отпевание", "хоронить"], "Թաղում"],
  [["memorial", "requiem", "memorial service", "панихида", "поминки", "поминовение"], "Հոգեհանգիստ"],
  [["forty days", "40 days", "сорок дней", "сороковины"], "Քառասունք"],
  [["death", "died", "dead", "смерть", "умер", "умерла", "покойник"], "Մահացել"],
  [["grave", "cemetery", "могила", "кладбище"], "Գերեզման"],
  [["icon", "icons", "икона", "иконы"], "Սրբապատկեր"],
  [["blessing", "bless", "благословение", "освящение", "освятить"], "Օրհնություն"],
  [["house blessing", "bless the house", "освящение дома", "освятить дом"], "Տնօրհնեք"],
  [["holy water", "blessing of water", "святая вода", "водосвятие"], "Ջրօրհնեք"],
  [["sacrifice", "matagh", "жертвоприношение", "курбан"], "Մատաղ"],
  [["incense", "ладан"], "Խունկ"],
  [["sin", "sins", "грех", "грехи"], "Մեղք"],
  [["sacrament", "sacraments", "таинство", "таинства"], "Խորհուրդ"],
  [["feast", "holiday", "праздник", "праздники"], "Տոն"],
  [["calendar", "календарь"], "Տոնացույց"],
  [["wear", "clothes", "dress", "clothing", "надеть", "одеться", "одежда"], "Հագուստ"],
  [["child", "baby", "newborn", "ребенок", "ребёнок", "младенец"], "Երեխա"],
  [["sign of the cross", "cross myself", "креститься", "перекреститься"], "Խաչակնքվել"],
  [["kiss", "целовать"], "Համբուրել"],
  [["phone", "телефон"], "Հեռախոս"],
  // «Կարգեր և վարքեր»-ի բառեր (2026-12-20)
  [["divorce", "divorced", "развод", "развестись", "разведенный"], "Ամուսնալուծություն"],
  [["hymn", "hymns", "chant", "chants", "гимн", "гимны", "песнопение", "песнопения"], "Շարական"],
  [["anointing", "unction", "соборование", "елеосвящение"], "Կարգ հիվանդաց"],
  [["ordination", "рукоположение"], "Ձեռնադրություն"],
  [["creed", "символ веры"], "Հավատո հանգանակ"],
  [["trinity", "троица"], "Երրորդություն"],
  [["chalice", "чаша", "потир"], "Սկիհ"],
  [["censer", "thurible", "кадило"], "Բուրվառ"],
  [["altar", "алтарь"], "Խորան"],
  [["menstruation", "period", "месячные", "менструация"], "Ամսական"],
  [["hours", "prayer hours", "часы", "богослужение"], "Ժամերգություն"],
  [["grapes", "виноград"], "Խաղողօրհնեք"],
  [["pomegranate", "гранат"], "Նռնօրհնեք"],
  [["new year", "новый год"], "Կաղանդ"],
  [["presentation", "candlemas", "сретение"], "Տյառնընդառաջ"],
];

/** Փոքրատառ, առանց շեշտերի (é → e, ñ → n, й → и), որ «priere»-ն և «prière»-ն նույնը լինեն։ */
function plain(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ё/gu, "е").replace(/\s+/gu, " ");
}

const ENTRIES = FOREIGN_TERMS.map(([words, armenian]) => [words.map(plain), armenian] as const);
const FOREIGN = new Map(ENTRIES.flatMap(([words, armenian]) => words.map((word) => [word, armenian] as const)));

/** Այլ լեզվի բառերը, որոնք սկսվում են գրածով, որպես հայերեն բառեր։ */
export function foreignSuggestions(typed: string) {
  const value = plain(typed);
  if (Array.from(value).length < 2 || /\p{Script=Armenian}/u.test(value)) return [];
  return [...new Set(ENTRIES.filter(([words]) => words.some((word) => word.startsWith(value))).map(([, armenian]) => armenian))];
}

const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "sh",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

/** Ռուսատառ գրված հայերեն բառը՝ լատինատառ («сагмос» → «sagmos»)։ Այլ տառերը մնում են։ */
export function cyrillicToLatin(value: string) {
  return Array.from(plain(value), (character) => CYRILLIC_TO_LATIN[character] ?? character).join("");
}

/**
 * Մեկ բառ կամ արտահայտություն այլ լեզվով՝ հայերեն, կամ null։ Ճշգրիտ, իսկ 5+ տառից՝ նաև նույն արմատով
 * (ռուսերենի հոլովներ, անգլերենի հոգնակի. «свечу» → «свеча», «церкви» → «церковь»)։
 */
export function foreignWord(value: string) {
  const word = plain(value);
  const exact = FOREIGN.get(word);
  if (exact) return exact;
  if (word.length < 5 || word.includes(" ")) return null;
  let best: string | null = null, bestCommon = 0;
  for (const [key, armenian] of FOREIGN) {
    if (key.length < 5 || key.includes(" ")) continue;
    let common = 0;
    while (common < key.length && key[common] === word[common]) common++;
    if (common >= Math.max(4, Math.min(key.length, word.length) - 2) && common > bestCommon) { best = armenian; bestCommon = common; }
  }
  if (best) return best;
  // Ռուսերենը լատինատառ («svecha») կամ մեկ տառասխալով («weding», «kandle»)
  for (const [key, armenian] of FOREIGN) {
    if (key.length < 5 || key.includes(" ")) continue;
    if (cyrillicToLatin(key) === word || editDistance(word, key, 1) <= 1) return armenian;
  }
  return null;
}

/** Մի քանի բառից արտահայտությունները («holy water»), ամենաերկարից. հարցման մեջ փոխարինելու համար։ */
export const FOREIGN_PHRASES = [...FOREIGN].filter(([key]) => key.includes(" ")).sort(([left], [right]) => right.length - left.length);

export { plain as foreignPlain };

/**
 * Այլ լեզվով որոնումը՝ հայերեն («Prayer» → «Աղոթք», «молит» → «Աղոթք»)։ Ծանոթ բառ չէ, բայց
 * ռուսատառ է՝ դառնում է լատինատառ, որ կարդացվի որպես հայերեն։ Մնացածը մնում է նույնը։
 */
export function translateQuery(query: string) {
  const value = plain(query);
  const exact = FOREIGN.get(value);
  if (exact) return exact;
  // Ծանոթ բառի սկիզբը («молит», «praye»)՝ այդ բառը։
  const started = Array.from(value).length >= 4 ? foreignSuggestions(value) : [];
  if (started.length === 1) return started[0];
  if (/\p{Script=Cyrillic}/u.test(value)) return cyrillicToLatin(value);
  return query;
}

// Ինչ է անում այս ֆայլը. այլ լեզուներով (անգլերեն, ռուսերեն…) բառերը դարձնում է հայերեն. կանչում են local-search.ts-ը (գրադարանի որոնում) և church-query.ts-ը (Կարգերի որոնում)։
