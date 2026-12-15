// «Կարգեր և վարքեր»-ի 6 բաժինը (տիրոջ որոշում, 2026-12-14). ամեն բաժին՝ իր ենթաթեմաներով և հարցերի խմբերով։
// Գլխավոր էջը (/church) ցույց է տալիս միայն 6 բաժինը, բաժնի էջը (/church/section/:key)՝ ենթաթեմաները և հարցերը։
import { GUIDE_SECTIONS } from "../utils/guides";
import type { QuestionTopic } from "../utils/questions";
import { etiquetteTopic } from "./etiquette";

export type ChurchSectionKey = "sacraments" | "rites" | "liturgy" | "year" | "conduct" | "know";
export type ChurchSectionItem = { title: string; text: string; to: string };
export type ChurchSection = {
  key: ChurchSectionKey;
  title: string;
  /** Մեկ տող՝ ինչ կա բաժնում (գլխավոր էջում և բաժնի վերևում)։ */
  intro: string;
  icon: string;
  items: ChurchSectionItem[];
  /** ՀՏՀ-ի որ խմբերն են այս բաժնի հարցերը (/church/questions-ում նույն խմբավորումն է)։ */
  topics: QuestionTopic[];
};

/** Վարվելակարգի թեմա՝ նկարագրությունը վերցվում է etiquette.ts-ից (մեկ տեղում)։ */
const etiquette = (title: string, slug: string): ChurchSectionItem => ({ title, text: etiquetteTopic(slug)?.description ?? "", to: `/church/etiquette/${slug}` });

const section = (key: ChurchSectionKey, rest: Omit<ChurchSection, "key" | "title">): ChurchSection => ({ key, title: GUIDE_SECTIONS[key], ...rest });

export const CHURCH_SECTIONS: ChurchSection[] = [
  section("sacraments", {
    intro: "Մկրտություն, Խոստովանություն, Հաղորդություն, Պսակ և մյուսները. ինչ է ամեն մեկը և ինչպես պատրաստվել։",
    icon: "sparkles",
    topics: ["sacraments", "baptism", "liturgy", "family"],
    items: [
      { title: "Ի՞նչ է խորհուրդը", text: "Ինչու են յոթը և ինչով են տարբեր այլ արարողություններից", to: "/church/sacraments/intro" },
      { title: "Մկրտություն", text: "Երեխայի և չափահասի մկրտությունը, կնքահայրը", to: "/church/sacraments/baptism" },
      { title: "Դրոշմ", text: "Կատարվում է մկրտությունից անմիջապես հետո", to: "/church/sacraments/chrismation" },
      { title: "Ապաշխարություն (Խոստովանություն)", text: "Ինչպես խոստովանվել", to: "/church/sacraments/penance" },
      { title: "Հաղորդություն", text: "Ինչպես պատրաստվել և հաղորդվել", to: "/church/sacraments/communion" },
      { title: "Պսակ", text: "Ամուսնությունը եկեղեցում", to: "/church/sacraments/matrimony" },
      { title: "Կարգ հիվանդաց", text: "Աղոթք և օրհնություն ծանր հիվանդի համար", to: "/church/sacraments/anointing-of-the-sick" },
      { title: "Ձեռնադրություն", text: "Ինչպես է մարդը դառնում հոգևորական", to: "/church/sacraments/ordination" },
    ],
  }),
  section("rites", {
    intro: "Թաղում և հոգեհանգիստ, հիշատակության օրեր, տան, ջրի և խաղողի օրհնություն, մատաղ։",
    icon: "cross", // ոչ «hand». այն խոստովանության պատկերակն է
    topics: ["departed"],
    items: [
      { title: "Թաղում և հիշատակության օրեր", text: "Թաղման կարգ, Այգուց, Յոթնօրեք, Քառասունք, Տարելից", to: "/church/remembrance" },
      { title: "Հոգեհանգիստ", text: "Աղոթք ննջեցյալի հոգու համար", to: "/church/remembrance#requiem" },
      { title: "Տնօրհնեք", text: "Տան օրհնությունը", to: "/church/when/house-blessing" },
      { title: "Ջրօրհնեք", text: "Սուրբ Ծննդյան և Աստվածահայտնության տոնին", to: "/church/rites#blessing-of-water" },
      { title: "Խաղողօրհնեք", text: "Աստվածածնի Վերափոխման տոնին", to: "/church/rites#blessing-of-grapes" },
      { title: "Մատաղ", text: "Գոհության և ողորմության ընծա", to: "/church/rites#matagh" },
    ],
  }),
  section("liturgy", {
    intro: "Եկեղեցում կատարվող արարողությունները. ինչ է կատարվում Պատարագին և ժամերգություններին, և ինչպես մասնակցել։",
    icon: "church",
    topics: [],
    items: [
      { title: "Սուրբ Պատարագ", text: "Պատարագի մասերը և դրանց իմաստը՝ Պատարագամատույցից", to: "/church/liturgy" },
      { title: "Պատարագամատույց", text: "Պատարագի ամբողջական տեքստը՝ գրաբար և աշխարհաբար", to: "/liturgy" },
      { title: "Վարքը Պատարագի ընթացքում", text: "Երբ կանգնել և խոնարհվել, ինչպես հաղորդվել", to: "/church/etiquette/liturgy" },
      { title: "Ժամերգություններ", text: "Օրվա ինը ժամերգությունները՝ գիշերից մինչև քնելը", to: "/church/hours" },
      { title: "Շարականներ", text: "Եկեղեցու երգերը", to: "/church/hymnal" },
    ],
  }),
  section("year", {
    intro: "Տարվա տոներն ու պահքի օրերը, այսօրվա տոնը, ինչ չենք ուտում պահքին։",
    icon: "calendar",
    topics: ["fasting"],
    items: [
      { title: "Տոնացույց", text: "Տարվա բոլոր տոներն ու պահքի օրերը՝ ըստ ամսաթվի", to: "/church/calendar" },
      { title: "Տոներ", text: "Հինգ տաղավար տոները, անշարժ և շարժական տոներ, սրբերի հիշատակ", to: "/church/feasts" },
      { title: "Պահքեր", text: "Ինչ է պահքը, երբ է, ինչ չենք ուտում, ով կարող է չպահել", to: "/church/fasting" },
    ],
  }),
  section("conduct", {
    intro: "Ինչպես մտնել, ինչ հագնել, ինչպես մոմ վառել և դիմել քահանային։",
    icon: "compass",
    topics: ["church"],
    items: [
      { title: "Առաջին անգամ եկեղեցում", text: "Քայլ առ քայլ՝ մուտքից մինչև դուրս գալը", to: "/church/when/first-visit" },
      etiquette("Մտնել և դուրս գալ", "entrance"),
      etiquette("Հագուստ և գլխաշոր", "appearance"),
      etiquette("Մոմ վառել", "candles"),
      etiquette("Սրբությունների հետ", "holy"),
      etiquette("Հոգևորականի հետ", "clergy"),
    ],
  }),
  section("know", {
    intro: "Ինչին ենք հավատում, ինչ կա եկեղեցու ներսում, ովքեր են հոգևորականները։",
    icon: "book-open",
    topics: ["faith"],
    items: [
      { title: "Ինչին ենք հավատում", text: "Հավատո հանգանակը և մեր դավանանքը", to: "/church/creed" },
      { title: "Եկեղեցու շենքը", text: "Սեղան, բեմ, ատյան, գավիթ", to: "/church/structure" },
      { title: "Եկեղեցական սպասք", text: "Խաչ, սկիհ, բուրվառ, քշոց, մյուռոն", to: "/church/symbols" },
      { title: "Հոգևորականներ", text: "Դպիրից մինչև Կաթողիկոս", to: "/church/clergy" },
    ],
  }),
];

export const churchSection = (key: string | undefined) => CHURCH_SECTIONS.find((item) => item.key === key);
export const churchSectionPath = (key: ChurchSectionKey) => `/church/section/${key}`;

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի 6 բաժինը, նրանց ենթաթեմաները և հարցերի խմբերը.
// կարդում են /church (church.tsx), բաժնի էջը (church-section.tsx) և /church/questions։
