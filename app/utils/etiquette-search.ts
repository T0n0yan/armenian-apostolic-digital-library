// «Կարգեր և վարքեր»-ի որոնման արդյունքը կայքի ընդհանուր որոնման էջում (/search, /api/church-search)։
// Շարժիչը՝ app/utils/church-find.ts (նույնը բրաուզերում և սերվերում)։

/** [սկիզբ, վերջ]՝ ընդգծվող մասը տեքստում (UTF-16 դիրքեր)։ */
export type TextMark = [number, number];

export type EtiquetteHit = {
  href: string; title: string; text: string; topic: string; rank: number;
  /** Գտնված բառը վերնագրում / տեքստի հատվածում՝ ընդգծելու համար */
  titleMark?: TextMark; textMark?: TextMark;
  /** Ինչ վառել բացված էջում (find-flash) */
  find?: string;
};
