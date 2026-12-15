// «Վարք եկեղեցում»՝ բաժիններով։ Ամեն պնդում վերցված է հոգևորականների գրքույկներից (`docs/content/sources.md`),
// պիտակը՝ աղբյուրի բառերից («պետք է», «արգելվում է» → Կանոն, «խրախուսվում է» → Ավանդույթ,
// «սխալ պատկերացում» → Սնահավատություն)։ Աղբյուր չունեցող պնդում չենք գրում։
import { ETIQUETTE_TOPICS_A } from "./etiquette-topics-a";
import { ETIQUETTE_TOPICS_B } from "./etiquette-topics-b";
import { ETIQUETTE_TOPICS_C } from "./etiquette-topics-c";
import type { EtiquetteTopic } from "./etiquette-types";

export { RULE_KINDS, type EtiquetteRule, type EtiquetteTopic, type RuleKind } from "./etiquette-types";

/** «Վարք եկեղեցում» էջի ներածությունը (վերնագրի տակ)։ */
export const ETIQUETTE_INTRO = "Եկեղեցին Աստծու տունն է, իսկ Տերն Ինքն է ասել. «Իմ տունը աղոթքի տուն պիտի կոչվի» (Մատթ. 21.13)։ Եթե մեզ հրավիրեին բարձրաստիճան մարդու մոտ, որքա՜ն ուշադիր կլինեինք մեր հագուկապին ու պահվածքին։ Իսկ այստեղ մենք գալիս ենք Թագավորների Թագավորի տուն. ուստի և մեր տեսքն ու վարքը պետք է վայել լինեն Նրա տանը։";

export const ETIQUETTE_TOPICS: EtiquetteTopic[] = [
  ...ETIQUETTE_TOPICS_A,
  ...ETIQUETTE_TOPICS_B,
  ...ETIQUETTE_TOPICS_C,
  { slug: "offering", letter: "Է", title: "Նվիրատվություն", description: "Գանձանակ, անուն տալ հոգեհանգստի, մատաղ", status: "soon", rules: [] },
  { slug: "special", letter: "Ը", title: "Հատուկ իրավիճակներ", description: "Սուգ, հղիություն, կանայք եկեղեցում", status: "soon", rules: [] },
  { slug: "home", letter: "Թ", title: "Տանը", description: "Աղոթքի անկյուն, խաչ կրել, սուրբ գրքեր", status: "soon", rules: [] },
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
  ["Ինչ հագնել եկեղեցի գնալիս", "appearance", "clothes"],
  ["Ե՞րբ կանգնել Պատարագի ժամանակ", "liturgy", "stand"],
  ["Ինչպե՞ս վառել մոմը", "candles", "prayer"],
  ["Ինչպե՞ս դիմել քահանային", "clergy", "titles"],
  ["Ինչպե՞ս պատրաստվել Հաղորդության", "liturgy", "confession"],
];

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում»-ի թեմաների ցանկը (մասերը՝ etiquette-topics-*.ts), որոնում ըստ slug-ի, հաճախ տրվող հարցեր.
// կարդում են /church/etiquette, /church/etiquette/:topic, sitemap-ը և church-sections.ts-ը։
