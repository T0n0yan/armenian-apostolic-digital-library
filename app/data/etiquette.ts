// «Վարք եկեղեցում»՝ բաժիններով։ Ամեն պնդում վերցված է հոգևորականների գրքույկներից (`docs/content/sources.md`),
// պիտակը՝ աղբյուրի բառերից («պետք է», «արգելվում է» → Կանոն, «խրախուսվում է» → Ավանդույթ,
// «սխալ պատկերացում» → Սնահավատություն)։ Աղբյուր չունեցող պնդում չենք գրում։
import { ETIQUETTE_TOPICS_A } from "./etiquette-topics-a";
import { ETIQUETTE_TOPICS_B } from "./etiquette-topics-b";
import { ETIQUETTE_TOPICS_C } from "./etiquette-topics-c";
import { ETIQUETTE_TOPICS_D } from "./etiquette-topics-d";
import type { EtiquetteTopic } from "./etiquette-types";

export { RULE_KINDS, type EtiquetteRule, type EtiquetteTopic, type RuleKind } from "./etiquette-types";

/** «Վարք եկեղեցում» էջի ներածությունը (վերնագրի տակ)։ */
export const ETIQUETTE_INTRO =
  "Եկեղեցին Աստծո տունն է՝ աղոթքի և հանդիպման սրբավայրը։ Ինչպես Տերն Ինքն է ասել. «Իմ տունը աղոթքի տուն պիտի կոչվի» (Մատթ. 21.13)։ Գալով Թագավորների Թագավորի առջև՝ մեր հագուկապը, խոսքն ու վարքը պետք է արտահայտեն մեր ներքին ակնածանքն ու հարգանքը։";

export const ETIQUETTE_TOPICS: EtiquetteTopic[] = [
  ...ETIQUETTE_TOPICS_A,
  ...ETIQUETTE_TOPICS_B,
  ...ETIQUETTE_TOPICS_C,
  ...ETIQUETTE_TOPICS_D,
];


export function etiquetteTopic(slug: string) {
  return ETIQUETTE_TOPICS.find((topic) => topic.slug === slug) ?? null;
}

/** Միայն արդեն գրված թեմաները (մնացածը «Շուտով» են և էջ չունեն)։ */
export function readyEtiquetteTopics() {
  return ETIQUETTE_TOPICS.filter((topic) => topic.status !== "soon");
}

/** Ամենահաճախ տրվող հարցերը՝ բաժնի գլխավոր էջում (հարց, բաժին, կանոն)։ */
export const POPULAR_QUESTIONS: Array<[string, string, string]> = [
  ["Պարտադի՞ր է գլխաշորը", "appearance", "headscarf"],
  ["Ինչպե՞ս ճիշտ խաչակնքվել", "entrance", "sign-of-cross"],
  ["Ի՞նչ հագնել եկեղեցի գնալիս", "appearance", "clothes"],
  ["Ե՞րբ կանգնել Պատարագի ժամանակ", "liturgy", "stand"],
  ["Ինչպե՞ս վառել մոմը", "candles", "prayer"],
  ["Ինչպե՞ս դիմել քահանային", "clergy", "titles"],
  ["Ինչպե՞ս պատրաստվել Հաղորդությանը", "liturgy", "confession"],
];

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում»-ի թեմաների ցանկը (մասերը՝ etiquette-topics-*.ts), որոնում ըստ slug-ի, հաճախ տրվող հարցեր.
// կարդում են /church/etiquette, /church/etiquette/:topic, sitemap-ը և church-sections.ts-ը։
