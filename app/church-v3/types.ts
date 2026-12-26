import type { Situation } from "../data/situations";
import type { EtiquetteTopic } from "../data/etiquette-types";
import type { LinkedGroup } from "../data/linked-questions.server";
import type { CalendarEntry, FastPeriod, TodayAndNext } from "../utils/church-calendar";
import type { GuideMore } from "../utils/guide-more";
import type { GuideBlock, GuideFaq } from "../utils/guides";
import type { QuestionTopic } from "../utils/questions";

export type Slide = {
  id: string;
  /** Միայն բաժիններինը՝ բանալին (sacraments, rites…)։ */
  slug: string;
  title: string;
  text: string;
  /** `text`-ը թեմայի էջի առաջին տողի սկիզբն է. վերնագրի տակ չենք կրկնում։ */
  said?: true;
  /** Էջի հասցեն։ */
  to: string;
  /** Հին հասցեն (#-ով), որը պիտի բացի այս էջը։ */
  alias?: string;
  /** Էջը այս դիզայնից դուրս է (Պատարագամատույցը). սովորական հղում։ */
  out?: true;
};

/** "" = գլխավոր (6 բաժին), մնացածը՝ բաժնի բանալիով։ */
export type Decks = Record<string, Slide[]>;

/** deck՝ սլայդերը (միայն գլխավորը), list՝ բաժնի ցանկը, read՝ մեկ թեմա, when՝ «Ի՞նչ անել, երբ…», asks՝ «Հաճախ տրվող հարցեր»։ */
export type View = { kind: "deck" | "list" | "read" | "when" | "asks"; deck: string; index: number; /** when. որ տողն է բաց */ item?: string };

/** «Ի՞նչ անել, երբ…»-ի մեկ տող. `inside`՝ թեմայի էջը, եթե այս դիզայնում է։ */
export type Moment = Pick<Situation, "id" | "title" | "short" | "steps" | "prepare" | "whom" | "faq" | "related"> & { to: string; inside: View | null };

/** Մեկ հարց. `to`՝ որտեղ է ամբողջը։ */
export type Ask = { id: string; q: string; a: string; to?: string };

/** Բաժնի ցանկի տակի մասերը։ */
export type Extras = { today: TodayAndNext; asks: Record<string, Ask[]> };

/** Իրավիճակը էջի համար. ներքին նշումները (`check` և որոնման բառերը) չեն մտնում. դրանք միայն տիրոջն են (/admin/texts)։ */
export type OpenSituation = Omit<Situation, "check" | "aliases" | "questions" | "reviewed">;

/** Ընթերցման էջի պարունակությունը. ամեն տեսակ ունի իր տեսքը (topics.tsx, calendar.tsx, asks.tsx)։ */
export type GuideTopic = {
  kind: "guide"; slug: string; about: string; summary: string; draft: boolean; single: boolean;
  blocks: GuideBlock[]; faq: GuideFaq[]; videos: Record<string, string>; situations: OpenSituation[]; edits: Record<string, Record<string, string>>;
};
export type DetailTopic = { kind: "detail"; slug: string; about: string; draft: boolean; block: GuideBlock; more: GuideMore; situations: OpenSituation[] };
export type RulesTopic = { kind: "rules"; about: string; topic: Omit<EtiquetteTopic, "sources"> };
export type SituationTopic = { kind: "situation"; about: string; item: OpenSituation };
export type CalendarTopic = { kind: "calendar"; about: string; year: number; today: { day: string; fast: string | null }; feasts: CalendarEntry[]; periods: FastPeriod[]; /** Օրերը, որոնց պահքը ադմինը հանել է */ free: string[] };
export type AsksTopic = {
  kind: "asks"; about: string; videos: Record<string, string>; linked: LinkedGroup[];
  groups: { key: string; title: string; topics: QuestionTopic[] }[];
  questions: { id: number; topic: QuestionTopic; question: string; answer: string; status: string; links?: GuideBlock["links"] }[];
};
export type Topic = GuideTopic | DetailTopic | RulesTopic | SituationTopic | CalendarTopic | AsksTopic;

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի նոր դիզայնի ընդհանուր տիպերը։
