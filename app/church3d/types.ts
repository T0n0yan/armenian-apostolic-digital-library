/** Կետ մոդելի դրսի վրա (մետր)՝ x՝ հարավ, y՝ արևելք, z՝ վեր (նույն առանցքներն են, ինչ scripts/church3d-ում)։ */
export type Spot = readonly [number, number, number];
export type ChurchType = {
  id: string;
  name: string;
  /** Ինչ բառով է նշված «Եկեղեցիների տեսակները» տեքստում (տեսակի տողը գտնելու համար)։ */
  word: string;
  /** Ներսի մոդելը (templates.ts-ի id-ն). `own`՝ հենց այս եկեղեցունն է, այլապես՝ ընդհանուր օրինակ։ */
  inside: string;
  own?: boolean;
  /** Այսօր կանգուն չէ. մոդելը ենթադրական ամբողջականն է։ */
  rebuilt?: boolean;
  /** Որ մասերն են ցույց տրվում այս եկեղեցու տակ (ուղեցույցի բլոկների id-ներ)։ */
  parts: readonly string[];
  /** Դրսից երևացող մասերի տեղը։ */
  outside: Readonly<Record<string, Spot>>;
};

/** Ընդհանուր ներսի մոդելի մասերը։ */
const USUAL = ["altar", "bema", "curtain", "dask", "atyan", "nave", "sacristy", "font", "dome"];

/** Նոր եկեղեցի ավելացնելը՝ մեկ տող այստեղ, մեկ GLB (scripts/church3d) և, եթե կա, իր ներսը (templates.ts)։ */
export const CHURCH_TYPES: readonly ChurchType[] = [
  { id: "etchmiadzin", name: "Մայր Տաճար", word: "Մայր Տաճար", inside: "etchmiadzin", own: true, parts: ["altar", "bema", "curtain", "dask", "atyan", "nave", "dome", "belfry"], outside: { dome: [0, 0, 23], belfry: [0, -18.1, 15] } },
  { id: "narekatsi", name: "Սուրբ Գրիգոր Նարեկացի", word: "Բազիլիկ՝", inside: "surb-grigor", own: true, parts: ["altar", "bema", "curtain", "nave", "sacristy", "belfry"], outside: { belfry: [8, -1.4, 9] } },
  { id: "gayane", name: "Սուրբ Գայանե", word: "Գայանե", inside: "cross-domed", parts: [...USUAL, "narthex"], outside: { dome: [0, 0, 19], narthex: [0, -15, 4] } },
  { id: "hripsime", name: "Սուրբ Հռիփսիմե", word: "Հռիփսիմե", inside: "cross-domed", parts: [...USUAL, "belfry"], outside: { dome: [0, 0, 19], belfry: [0, -14, 9] } },
  { id: "mastara", name: "Մաստարա", word: "Մաստարա", inside: "cross-domed", parts: USUAL, outside: { dome: [0, 0, 17] } },
  { id: "zvartnots", name: "Զվարթնոց", word: "Զվարթնոց", inside: "cross-domed", rebuilt: true, parts: USUAL, outside: { dome: [0, 0, 32] } },
];

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջի եկեղեցիների ցանկը. կարդում են guide-stage.tsx-ը և app/church-v3/structure.tsx-ը։
