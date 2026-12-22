import type { Situation } from "../data/situations";
import type { GuideMore } from "../utils/guide-more";

export type Slide = {
  id: string;
  slug: string;
  title: string;
  text: string;
  /** Այս թեմայի իսկական էջը կայքում։ */
  to: string;
  paint: string;
  letter: string;
  note: string;
};

/** "" = գլխավոր (6 բաժին), մնացածը՝ բաժնի բանալիով։ */
export type Decks = Record<string, Slide[]>;

/** deck՝ սլայդերը (միայն գլխավորը), list՝ բաժնի ցանկը, read՝ մեկ թեմա, when՝ «Ի՞նչ անել, երբ…»։ */
export type View = { kind: "deck" | "list" | "read" | "when"; deck: string; index: number };

/** «Ի՞նչ անել, երբ…»-ի մեկ տող. `inside`՝ v3-ի էջը, եթե թեման արդեն այստեղ է։ */
export type Moment = { id: string; title: string; short: string; steps: string[]; to: string; inside: View | null };

/** Թեմայի իսկական տեքստը (guides աղյուսակից)։ */
export type Topic = { when: string | null; text: string; more: GuideMore; situations: Situation[] };

// Ինչ է անում այս ֆայլը. v3-ի ընդհանուր տիպերը։
