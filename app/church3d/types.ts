/** Կետ մոդելի դրսի վրա (մետր)՝ x՝ հարավ, y՝ արևելք, z՝ վեր (նույն առանցքներն են, ինչ scripts/church3d-ում)։ */
export type Spot = readonly [number, number, number];
export type ChurchType = {
  id: string;
  name: string;
  /** Քաղաքը, եթե նույն անունով ուրիշ եկեղեցիներ էլ կան։ */
  where?: string;
  /** Ինչ բառով է նշված «Եկեղեցիների տեսակները» տեքստում (տեսակի տողը գտնելու համար)։ */
  word: string;
  /** Այսօր կանգուն չէ. մոդելը ենթադրական ամբողջականն է։ */
  rebuilt?: boolean;
  /** Դրսից երևացող մասերը (ուղեցույցի բլոկների id-ներ) և նրանց տեղը։ */
  outside: Readonly<Record<string, Spot>>;
};

/** Դրսի տեսքերը։ Նոր եկեղեցի ավելացնելը՝ մեկ տող այստեղ և մեկ GLB (scripts/church3d)։ */
export const CHURCH_TYPES: readonly ChurchType[] = [
  { id: "etchmiadzin", name: "Մայր Տաճար", word: "Մայր Տաճար", outside: { dome: [0, 0, 20], belfry: [0, -17.3, 15] } },
  { id: "narekatsi", name: "Սուրբ Գրիգոր Նարեկացի", where: "Արմավիր", word: "Բազիլիկ՝", outside: { belfry: [10.1, 0, 9.5] } },
  { id: "surb-khach", name: "Սուրբ Խաչ", where: "Ապարան", word: "Բազիլիկ՝", outside: {} },
  { id: "tsitsernavank", name: "Ծիծեռնավանք", where: "Քաշաթաղ", word: "Եռաստիճան տանիքով", outside: { belfry: [0, 9.5, 13] } },
  { id: "gayane", name: "Սուրբ Գայանե", word: "Գայանե", outside: { dome: [0, 0, 18], narthex: [0, -14.6, 3.5] } },
  { id: "hripsime", name: "Սուրբ Հռիփսիմե", word: "Հռիփսիմե", outside: { dome: [0, 0, 18.5], belfry: [0, -14.2, 8] } },
  { id: "mastara", name: "Մաստարայի Սուրբ Հովհաննես", word: "Մաստարա", outside: { dome: [0, 0, 14], belfry: [0, -8.35, 11] } },
  { id: "zvartnots", name: "Զվարթնոց", word: "Զվարթնոց", rebuilt: true, outside: { dome: [0, 0, 32] } },
];

/**
 * Ներսը մեկ ընդհանուր օրինակ է՝ ծանոթության համար, ոչ մի իրական եկեղեցու չի պատկանում (տիրոջ որոշում, 2026-12-25)։
 * `INSIDE_MODEL`՝ ձևանմուշը (templates.ts), `INSIDE_PARTS`՝ որ մասերն են երևում։
 */
export const INSIDE_MODEL = "cross-domed";
export const INSIDE_PARTS: readonly string[] = ["altar", "bema", "curtain", "dask", "atyan", "nave", "dome", "sacristy", "font", "narthex"];

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջի եկեղեցիները (դրսից) և ընդհանուր ներսը. կարդում են guide-stage.tsx-ը և app/church-v3/structure.tsx-ը։
