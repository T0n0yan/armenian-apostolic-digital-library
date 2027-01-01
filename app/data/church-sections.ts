// «Կարգեր և վարքեր»-ի 6 բաժինը (տիրոջ որոշում, 2026-12-14, հերթականությունը՝ 2026-12-27). ամեն բաժին՝ իր ենթաթեմաներով և հարցերի խմբերով։
// Գլխավոր էջը (/church) ցույց է տալիս միայն 6 բաժինը, բաժնի էջը (/church/section/:key)՝ ենթաթեմաները և հարցերը։
import { GUIDE_SECTIONS } from "../utils/guides";
import type { QuestionTopic } from "../utils/questions";
import { etiquetteTopic } from "./etiquette";

export type ChurchSectionKey = "sacraments" | "rites" | "liturgy" | "year" | "conduct" | "know";
export type ChurchSectionItem = { title: string; text: string; to: string; icon?: string };
export type ChurchSection = {
  key: ChurchSectionKey;
  title: string;
  /** Մեկ տող՝ ինչ կա բաժնում (գլխավոր էջում և բաժնի վերևում)։ */
  intro: string;
  /** Բաժնի գլխավոր էջը, եթե այն արդեն կա որպես ուղեցույց (տիրոջ որոշում, 2026-12-15). /church/section/:key-ը տանում է այստեղ։ */
  home?: string;
  icon: string;
  items: ChurchSectionItem[];
  /** ՀՏՀ-ի որ խմբերն են այս բաժնի հարցերը (/church/questions-ում նույն խմբավորումն է)։ */
  topics: QuestionTopic[];
};

/** Վարվելակարգի թեմա՝ նկարագրությունը վերցվում է etiquette.ts-ից (մեկ տեղում)։ */
const etiquette = (title: string, slug: string): ChurchSectionItem => ({ title, text: etiquetteTopic(slug)?.description ?? "", to: `/church/etiquette/${slug}` });

const section = (key: ChurchSectionKey, rest: Omit<ChurchSection, "key" | "title">): ChurchSection => ({ key, title: GUIDE_SECTIONS[key], ...rest });

export const CHURCH_SECTIONS: ChurchSection[] = [
  section("liturgy", {
    intro: "Ինչ է կատարվում եկեղեցում այդ պահին և ինչպես մասնակցել։",
    icon: "church",
    topics: [],
    items: [
      { title: "Սուրբ Պատարագ", icon: "wine", text: "Պատարագի մասերը և դրանց իմաստը՝ Պատարագամատույցից", to: "/church/liturgy" },
      { title: "Պատարագամատույց", icon: "book-open", text: "Պատարագի ամբողջական տեքստը՝ գրաբար և աշխարհաբար", to: "/liturgy" },
      { title: "Վարքը Պատարագի ընթացքում", icon: "compass", text: "Երբ կանգնել և խոնարհվել, ինչպես հաղորդվել", to: "/church/etiquette/liturgy" },
      { title: "Ժամերգություններ", icon: "clock", text: "Օրվա ինը ժամերգությունները՝ գիշերից մինչև քնելը", to: "/church/hours" },
    ],
  }),
  section("sacraments", {
    intro: "Մկրտություն, Դրոշմ, Պսակ և մյուսները. ինչպես պատրաստվել։",
    home: "/church/sacraments",
    icon: "sparkles",
    topics: ["sacraments", "baptism", "liturgy", "family"],
    items: [
      { title: "Ի՞նչ է խորհուրդը", text: "Ինչո՞ւ են յոթը և ինչո՞վ են տարբեր այլ արարողություններից", to: "/church/sacraments/intro" },
      { title: "Մկրտություն", text: "Երեխայի և չափահասի մկրտությունը, կնքահայրը", to: "/church/sacraments/baptism" },
      { title: "Դրոշմ", text: "Կատարվում է մկրտությունից անմիջապես հետո", to: "/church/sacraments/chrismation" },
      { title: "Ապաշխարություն (Խոստովանություն)", text: "Ինչպե՞ս խոստովանվել", to: "/church/sacraments/penance" },
      { title: "Հաղորդություն", text: "Ինչպե՞ս պատրաստվել և հաղորդվել", to: "/church/sacraments/communion" },
      { title: "Պսակ", text: "Ամուսնությունը եկեղեցում", to: "/church/sacraments/matrimony" },
      { title: "Կարգ հիվանդաց", text: "Աղոթք և օրհնություն հիվանդի համար", to: "/church/sacraments/anointing-of-the-sick" },
      { title: "Ձեռնադրություն", text: "Ինչպե՞ս է մարդը դառնում հոգևորական", to: "/church/sacraments/ordination" },
    ],
  }),
  section("rites", {
    intro: "Թաղում և հոգեհանգիստ, տան, ջրի և խաղողի օրհնություն, մատաղ։",
    home: "/church/rites",
    icon: "cross", // ոչ «hand». այն խոստովանության պատկերակն է
    topics: ["departed"],
    items: [
      { title: "Թաղում և հիշատակության օրեր", text: "Թաղման կարգ, Այգուց, Յոթնօրեք, Քառասունք, Տարելից", to: "/church/remembrance" },
      { title: "Հոգեհանգիստ", text: "Աղոթք ննջեցյալի հոգու համար", to: "/church/remembrance#requiem" },
      { title: "Տնօրհնեք", text: "Տան օրհնությունը", to: "/church/rites#house-blessing" },
      { title: "Ջրօրհնեք", text: "Սուրբ Ծննդյան և Աստվածահայտնության տոնին", to: "/church/rites#blessing-of-water" },
      { title: "Խաղողօրհնեք", text: "Աստվածածնի Վերափոխման տոնին", to: "/church/rites#blessing-of-grapes" },
      { title: "Նռնօրհնեք", text: "Ամանորի գիշերը", to: "/church/rites#blessing-of-pomegranates" },
      { title: "Կաղանդ, Տարեմուտ", text: "Հունվարի 1-ին", to: "/church/rites#new-year" },
      { title: "Մատաղ", text: "Գոհության և ողորմության ընծա", to: "/church/rites#matagh" },
    ],
  }),
  section("year", {
    intro: "Տարվա տոները, պահքի օրերը և այն, ինչ չենք ուտում պահքին։",
    icon: "calendar",
    topics: ["fasting"],
    items: [
      { title: "Տոնացույց", icon: "calendar", text: "Տարվա բոլոր տոներն ու պահքի օրերը՝ ըստ ամսաթվի", to: "/church/calendar" },
      { title: "Տոներ և հիշատակություններ", icon: "flower", text: "Հինգ տաղավար տոները, անշարժ և շարժական տոներ, սրբերի հիշատակ", to: "/church/feasts" },
      { title: "Պահք և ծոմապահություն", icon: "leaf", text: "Ինչ է պահքը, երբ է, ինչ չենք ուտում, ով կարող է չպահել", to: "/church/fasting" },
    ],
  }),
  section("know", {
    intro: "Ինչին ենք հավատում, ինչ կա եկեղեցում, ովքեր են սպասավորում։",
    icon: "book-open",
    topics: ["faith"],
    items: [
      { title: "Ինչի՞ն ենք հավատում", icon: "scroll", text: "Հավատո հանգանակը և մեր դավանանքը", to: "/church/creed" },
      { title: "Եկեղեցու կառուցվածքը", icon: "church", text: "Ինչ տեսակի եկեղեցիներ ունենք, ինչու են այդպես կառուցվել, և ինչ կա ներսում", to: "/church/structure" },
      { title: "Սրբություններ և սպասք", icon: "cross", text: "Սուրբ Գեղարդ, խաչ, սկիհ, բուրվառ, տապանակ", to: "/church/symbols" },
      { title: "Հոգևորականների աստիճաններ", icon: "people", text: "Ինը աստիճանը՝ Կաթողիկոսից մինչև դռնապան", to: "/church/clergy" },
    ],
  }),
  section("conduct", {
    intro: "Ինչպես մտնել, ինչ հագնել, ինչպես մոմ վառել և դիմել քահանային։",
    home: "/church/etiquette",
    icon: "compass",
    topics: ["church"],
    items: [
      { title: "Առաջին անգամ եկեղեցում", text: "Քայլ առ քայլ՝ մուտքից մինչև դուրս գալը", to: "/church/etiquette#when-first-visit" },
      etiquette("Մուտք և ելք", "entrance"),
      etiquette("Արտաքին տեսք", "appearance"),
      etiquette("Մոմավառություն", "candles"),
      etiquette("Սրբությունների հետ", "holy"),
      etiquette("Հոգևորականի հետ", "clergy"),
    ],
  }),
];

export const churchSection = (key: string | undefined) => CHURCH_SECTIONS.find((item) => item.key === key);
export const churchSectionPath = (key: ChurchSectionKey) => churchSection(key)?.home ?? `/church/section/${key}`;

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի 6 բաժինը, նրանց ենթաթեմաները և հարցերի խմբերը.
// կարդում են /church-ի բոլոր էջերը (app/church-v3)։
