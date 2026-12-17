// «Վարք եկեղեցում»՝ բաժիններով։ Ամեն պնդում վերցված է հոգևորականների գրքույկներից (`docs/content/sources.md`),
// պիտակը՝ աղբյուրի բառերից («պետք է», «արգելվում է» → Կանոն, «խրախուսվում է» → Ավանդույթ,
// «սխալ պատկերացում» → Սնահավատություն)։ Աղբյուր չունեցող պնդում չենք գրում։

/** Կանոն՝ այդպես է սահմանված, ավանդույթ՝ բարի սովորություն, սնահավատություն՝ սխալ պատկերացում։ */
export type RuleKind = "canon" | "tradition" | "advice" | "superstition";

export type EtiquetteRule = {
  id: string;
  kind: RuleKind;
  title: string;
  /** Ինչ անել (սնահավատության համար՝ ինչպես է իրականում)։ */
  what: string;
  /** prayer՝ ցույց տալ աղոթքի ձևով (թռչնատառ, գրքի տառատեսակ)։ */
  style?: "prayer";
  /** Ինչու է այդպես։ */
  why?: string;
  /** «Ավելին»՝ բացվող խորը բացատրություն (ծագումը, խորհուրդը, առարկություններ)։ Ամեն մաս՝ վերնագիր և տեքստ։ */
  more?: Array<{ title: string; text: string }>;
  /** Այս կանոնի հատուկ աղբյուրները (բաժնի ընդհանուր աղբյուրներից բացի)։ */
  sources?: string[];
};

export type EtiquetteTopic = {
  slug: string;
  letter: string;
  title: string;
  /** Մեկ տող՝ բաժնի քարտի և էջի նկարագրության համար։ */
  description: string;
  /** Ամփոփումը էջի վերևում։ */
  summary?: string;
  rules: EtiquetteRule[];
  faq?: Array<{ q: string; a: string }>;
  /** soon՝ դեռ գրված չէ, review՝ գրված է, սպասում է ստուգման, ready՝ ստուգված է։ */
  status: "soon" | "review" | "ready";
  /** Որտեղից է վերցված (էջի ներքևում)։ */
  sources?: string[];
};

export const RULE_KINDS: Record<RuleKind, { label: string; hint: string; className: string }> = {
  canon: { label: "Եկեղեցու կարգ", hint: "հաստատված է Եկեղեցու կողմից", className: "bg-[rgb(61_118_80/16%)] text-success" },
  tradition: { label: "Ավանդույթ", hint: "ընդունված սովորություն", className: "bg-[rgb(217_181_111/20%)] text-gold-bright" },
  advice: { label: "Վարքի խորհուրդ", hint: "հարգանքի և կարգի համար", className: "bg-[rgb(120_110_95/14%)] text-muted" },
  superstition: { label: "Սնահավատություն", hint: "սխալ պատկերացում", className: "bg-[rgb(178_72_63/14%)] text-danger" },
};

export const CONDUCT = "Գևորգ սրկ. Գևորգյան, «Եկեղեցի հաճախելու վարվելակարգը», Հյուսիսային Ամերիկայի Արևմտյան թեմ, 2022";
export const CANDLES = "Գևորգ սրկ. Գևորգյան, «Ինչո՞ւ ենք եկեղեցում մոմ վառում», Երևան, 2023";
export const COMMUNION = "Տ. Զավեն քհն. Արզումանյան, «Սբ. Հաղորդության խորհուրդը», Հյուսիսային Ամերիկայի Արևմտյան թեմ, 2009";
export const COMMUNION_GE = "Վրաստանի հայոց թեմ, «Հաղորդություն» (armenianchurch.ge)";
export const COMMUNION_ARAK = "ARAK-29, «Communion», Հաղորդության վարվելակարգ (arak29.org)";

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում»-ի տիպերը (կանոն, թեմա), պիտակները և աղբյուրների անունները։
