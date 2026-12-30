// Աստվածաշնչի գրքերը. կոդ (USFM, ինչպես bible.com-ում), հասցե, անուն, կարճ անուն
type Row = readonly [id: string, slug: string, name: string, short: string];

/** Անուններն ու հերթականությունը՝ «Նոր Էջմիածին» թարգմանությունից։ */
const OLD: readonly Row[] = [
  ["GEN", "genesis", "Ծնունդ", "Ծնն."],
  ["EXO", "exodus", "Ելք", "Ելք"],
  ["LEV", "leviticus", "Ղևտական", "Ղևտ."],
  ["NUM", "numbers", "Թվեր", "Թվ."],
  ["DEU", "deuteronomy", "Բ Օրենք", "Բ Օր."],
  ["JOS", "joshua", "Հեսու", "Հես."],
  ["JDG", "judges", "Դատավորներ", "Դատ."],
  ["RUT", "ruth", "Հռութ", "Հռթ."],
  ["1SA", "1-kings", "Ա Թագավորների", "Ա Թագ."],
  ["2SA", "2-kings", "Բ Թագավորների", "Բ Թագ."],
  ["1KI", "3-kings", "Գ Թագավորների", "Գ Թագ."],
  ["2KI", "4-kings", "Դ Թագավորների", "Դ Թագ."],
  ["1CH", "1-chronicles", "Ա Մնացորդաց", "Ա Մն."],
  ["2CH", "2-chronicles", "Բ Մնացորդաց", "Բ Մն."],
  ["ESG", "esther", "Եսթեր", "Եսթ."],
  ["EZR", "2-ezra", "Բ Եզրաս", "Բ Եզր."],
  ["NEH", "nehemiah", "Նեեմիա", "Նեմ."],
  ["JOB", "job", "Հոբ", "Հոբ"],
  ["PSA", "psalms", "Սաղմոսներ", "Սաղ."],
  ["PRO", "proverbs", "Առակներ", "Առկ."],
  ["ECC", "ecclesiastes", "Ժողովող", "Ժող."],
  ["SNG", "song-of-songs", "Երգ Երգոց", "Երգ"],
  ["ISA", "isaiah", "Եսայի", "Ես."],
  ["JER", "jeremiah", "Երեմիա", "Երմ."],
  ["LAM", "lamentations", "Ողբ Երեմիայի", "Ողբ"],
  ["EZK", "ezekiel", "Եզեկիել", "Եզկ."],
  ["DAG", "daniel", "Դանիել", "Դան."],
  ["HOS", "hosea", "Ովսեե", "Ովս."],
  ["JOL", "joel", "Հովել", "Հվլ."],
  ["AMO", "amos", "Ամովս", "Ամս."],
  ["OBA", "obadiah", "Աբդիու", "Աբդ."],
  ["JON", "jonah", "Հովնան", "Հվն."],
  ["MIC", "micah", "Միքիա", "Միք."],
  ["NAM", "nahum", "Նավում", "Նվմ."],
  ["HAB", "habakkuk", "Ամբակում", "Ամբ."],
  ["ZEP", "zephaniah", "Սոփոնիա", "Սոփ."],
  ["HAG", "haggai", "Անգեոս", "Անգ."],
  ["ZEC", "zechariah", "Զաքարիա", "Զաք."],
  ["MAL", "malachi", "Մաղաքիա", "Մղք."],
  ["TOB", "tobit", "Տովբիթ", "Տոբ."],
  ["JDT", "judith", "Հուդիթ", "Հդթ."],
  ["1ES", "1-ezra", "Ա Եզրաս", "Ա Եզր."],
  ["WIS", "wisdom", "Իմաստություն Սողոմոնի", "Իմս."],
  ["SIR", "sirach", "Իմաստություն Սիրաքի", "Սրք."],
  ["BAR", "baruch", "Բարուք", "Բրք."],
  ["1MA", "1-maccabees", "Ա Մակաբայեցիներ", "Ա Մկբ."],
  ["2MA", "2-maccabees", "Բ Մակաբայեցիներ", "Բ Մկբ."],
  ["3MA", "3-maccabees", "Գ Մակաբայեցիներ", "Գ Մկբ."],
];

const NEW: readonly Row[] = [
  ["MAT", "matthew", "Մատթեոս", "Մտթ."],
  ["MRK", "mark", "Մարկոս", "Մրկ."],
  ["LUK", "luke", "Ղուկաս", "Ղուկ."],
  ["JHN", "john", "Հովհաննես", "Հովհ."],
  ["ACT", "acts", "Գործք Առաքելոց", "Գրծ."],
  ["ROM", "romans", "Հռոմեացիներին", "Հռմ."],
  ["1CO", "1-corinthians", "Ա Կորնթացիներին", "Ա Կրնթ."],
  ["2CO", "2-corinthians", "Բ Կորնթացիներին", "Բ Կրնթ."],
  ["GAL", "galatians", "Գաղատացիներին", "Գղտ."],
  ["EPH", "ephesians", "Եփեսացիներին", "Եփս."],
  ["PHP", "philippians", "Փիլիպպեցիներին", "Փլպ."],
  ["COL", "colossians", "Կողոսացիներին", "Կղս."],
  ["1TH", "1-thessalonians", "Ա Թեսաղոնիկեցիներին", "Ա Թսղ."],
  ["2TH", "2-thessalonians", "Բ Թեսաղոնիկեցիներին", "Բ Թսղ."],
  ["1TI", "1-timothy", "Ա Տիմոթեոսին", "Ա Տմթ."],
  ["2TI", "2-timothy", "Բ Տիմոթեոսին", "Բ Տմթ."],
  ["TIT", "titus", "Տիտոսին", "Տիտ."],
  ["PHM", "philemon", "Փիլիմոնին", "Փլմ."],
  ["HEB", "hebrews", "Եբրայեցիներին", "Եբր."],
  ["JAS", "james", "Հակոբոս", "Հկբ."],
  ["1PE", "1-peter", "Ա Պետրոս", "Ա Պտ."],
  ["2PE", "2-peter", "Բ Պետրոս", "Բ Պտ."],
  ["1JN", "1-john", "Ա Հովհաննես", "Ա Հովհ."],
  ["2JN", "2-john", "Բ Հովհաննես", "Բ Հովհ."],
  ["3JN", "3-john", "Գ Հովհաննես", "Գ Հովհ."],
  ["JUD", "jude", "Հուդա", "Հուդ."],
  ["REV", "revelation", "Հայտնություն", "Հտն."],
];

export type Testament = "old" | "new";
export type BibleBook = { id: string; slug: string; name: string; short: string; testament: Testament };

const toBook = (testament: Testament) => ([id, slug, name, short]: Row): BibleBook => ({ id, slug, name, short, testament });
export const BIBLE_BOOKS: BibleBook[] = [...OLD.map(toBook("old")), ...NEW.map(toBook("new"))];
export const TESTAMENTS: Record<Testament, string> = { new: "Նոր Կտակարան", old: "Հին Կտակարան" };

export const booksOf = (testament: Testament) => BIBLE_BOOKS.filter((book) => book.testament === testament);
export const bookById = (id: string) => BIBLE_BOOKS.find((book) => book.id === id);
export const bookBySlug = (slug: string) => BIBLE_BOOKS.find((book) => book.slug === slug);

// Ինչ է անում այս ֆայլը. Աստվածաշնչի 75 գրքերի ցանկը։ Կանչում են app/bible/-ի ֆայլերը և routes/bible.tsx-ը։
