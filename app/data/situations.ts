// «Ի՞նչ անել, երբ…» (`/church/when`)՝ կյանքի իրավիճակներ մեկ ձևանմուշով։
// Տեքստերը վերցված են միայն կայքում արդեն եղածից (Յոթ խորհուրդներ, թաղում և հիշատակություն,
// Հարց ու պատասխան, Վարք եկեղեցում, ուղեցույցի «when» բլոկները)՝ պարզեցված լեզվով, առանց նոր փաստի։
// `check`-ը ներքին է (քահանայի համար), էջում չի երևում։

import { SITUATIONS_LIFE } from "./situations-life";
import { SITUATIONS_MORE } from "./situations-more";

export type Situation = {
  /** Իրավիճակի id-ն. /church/when/<id>-ը տանում է `home` էջին */
  id: string;
  title: string;
  /** Պատկերակ (SITUATION_ICONS) */
  icon: "baby" | "droplets" | "rings" | "candle" | "heart" | "home" | "door";
  /** Կարճ պատասխան՝ 1–2 նախադասություն */
  short: string;
  steps: string[];
  prepare: string[];
  whom: string;
  /** Թեմայի էջը, որտեղ ցույց են տրվում քայլերը (/church/when/<id>-ը տանում է այստեղ). չկա՝ իր էջն ունի */
  home?: string;
  /** Լրացուցիչ հարցեր՝ միայն որոնման համար (էջում հարցերը guide_questions-ից են) */
  faq?: Array<{ q: string; a: string }>;
  /** Իր էջ ունեցողի ներքևի «Կապված էջեր» հղումները */
  related?: Array<{ title: string; url: string }>;
  /** Որոնման բառապաշար. ինչպես են մարդիկ գրում (բովանդակություն չէ) */
  aliases: string[];
  questions: string[];
  /** Քահանան ստուգե՞լ է */
  reviewed: boolean;
  /** Ինչ պետք է ստուգի կամ լրացնի քահանան (ներքին) */
  check: string[];
};

export const SITUATIONS: Situation[] = [...SITUATIONS_LIFE, ...SITUATIONS_MORE];

export const situation = (id: string) => SITUATIONS.find((item) => item.id === id);

/** Իրավիճակի հասցեն՝ թեմայի էջը կամ իր էջը */
export const situationHref = (item: Pick<Situation, "id" | "home">) => item.home ?? `/church/when/${item.id}`;

/** /church-ի և /church/when-ի ցուցակներում չեն երևում (դրանց տանում են այլ քարտեր) */
export const inSituationList = (item: Situation) => item.id !== "confession" && item.id !== "child-baptism";

// Ինչ է անում այս ֆայլը. «Ի՞նչ անել, երբ…» իրավիճակները. քայլերը ցույց են տրվում թեմայի էջում (`home`) կամ իրենց էջում (/church/when/:id).
// Տվյալները՝ situations-life.ts և situations-more.ts. կարդում են /church, /church/when, խորհրդի և ուղեցույցի էջերը, որոնումը (church-docs.ts) և sitemap-ը։
