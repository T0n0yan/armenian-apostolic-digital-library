/** Կետ մոդելի դրսի վրա (մետր)՝ x՝ հարավ, y՝ արևելք, z՝ վեր (նույն առանցքներն են, ինչ scripts/church3d-ում)։ */
export type Spot = readonly [number, number, number];
export type ChurchType = {
  id: string;
  /** Նույն անունով է նշված «Եկեղեցիների տեսակները» տեքստում (feat/church-design, church-kinds.ts)։ */
  name: string;
  /** Քաղաքը, եթե նույն անունով ուրիշ եկեղեցիներ էլ կան։ */
  where?: string;
  /** Այսօր կանգուն չէ. մոդելը ենթադրական ամբողջականն է։ */
  rebuilt?: boolean;
  /** Երևում է միայն իր սրբավայրի էջում, «Եկեղեցու կառուցվածքը» էջի ցանկում՝ ոչ։ */
  placeOnly?: boolean;
  /** Դրսից երևացող մասերը (ուղեցույցի բլոկների id-ներ) և նրանց տեղը։ */
  /** Քանի աստիճան պտտել բացվող տեսքը, որ ճակատը երևա։ */
  turn?: number;
  outside: Readonly<Record<string, Spot>>;
  /** Այս եկեղեցու իր ներսը, եթե կա (փորձնական)՝ ձևանմուշը (templates.ts) կամ պատրաստի ներսը (room/narekatsi.ts) և մոդելի վրա երևացող մասերը։ */
  room?: { model: string; parts: readonly string[] };
};

/** Դրսի տեսքերը։ Նոր եկեղեցի ավելացնելը՝ մեկ տող այստեղ և մեկ GLB (scripts/church3d)։ */
export const CHURCH_TYPES: readonly ChurchType[] = [
  { id: "etchmiadzin", name: "Մայր Տաճար", outside: { dome: [0, 0, 20], belfry: [0, -17.3, 15] }, room: { model: "etchmiadzin", parts: ["altar", "bema", "curtain", "dask", "atyan", "nave", "dome"] } },
  { id: "narekatsi", name: "Սուրբ Գրիգոր Նարեկացի", where: "Արմավիր", outside: { belfry: [10.1, 0, 9.5] }, room: { model: "narekatsi", parts: ["altar", "bema", "curtain", "nave"] } },
  // Ժամանակավոր թաքցված է (տիրոջ որոշում, 2026-12-26)՝ միանա՞վ է, թե՞ եռանավ, պետք է ճշտել։ Վերադարձնելու համար բացել այս տողը. մոդելը, լամպերը և քարտերը տեղում են։
  // { id: "surb-khach", name: "Սուրբ Խաչ", where: "Ապարան", outside: {} },
  { id: "tsitsernavank", name: "Ծիծեռնավանք", where: "Քաշաթաղ", outside: { belfry: [0, 9.5, 13] } },
  { id: "gayane", name: "Սուրբ Գայանե", outside: { dome: [0, 0, 18], narthex: [0, -14.6, 3.5] } },
  { id: "hripsime", name: "Սուրբ Հռիփսիմե", outside: { dome: [0, 0, 18.5], belfry: [0, -14.2, 8] } },
  { id: "mastara", name: "Մաստարայի Սուրբ Հովհաննես", outside: { dome: [0, 0, 14], belfry: [0, -8.35, 11] } },
  { id: "zvartnots", name: "Զվարթնոց", rebuilt: true, outside: { dome: [0, 0, 32] } },
  { id: "lusavorich", name: "Սուրբ Գրիգոր Լուսավորիչ", where: "Երևան", outside: { dome: [0, 0, 36], belfry: [0, -51, 17] } },
  { id: "tegher", name: "Տեղերի վանք", outside: { dome: [0, 0, 18], narthex: [0, -20.6, 4.5] } },
  { id: "hreshtakapetats", name: "Սրբոց Հրեշտակապետաց", where: "Վաղարշապատ", placeOnly: true, outside: { dome: [0, 0, 22], belfry: [0, 9.6, 16.6] } },
  { id: "noravank", name: "Նորավանքի Սուրբ Աստվածածին", placeOnly: true, outside: { dome: [0, 0, 17] } },
  { id: "khor-virap", name: "Խոր Վիրապի Սուրբ Աստվածածին", placeOnly: true, outside: { dome: [0, 0, 14.5], belfry: [0, -12.4, 10.5] } },
  { id: "shoghakat", name: "Շողակաթ", where: "Վաղարշապատ", placeOnly: true, outside: { dome: [0, 3, 11.5], belfry: [0, -11.15, 8.5] } },
  { id: "sevanavank", name: "Սևանավանք", placeOnly: true, outside: { dome: [7.2, -5.4, 9], belfry: [-7.6, 6.2, 7.5] } },
  { id: "tatevi", name: "Տաթևի Սուրբ Պողոս-Պետրոս", placeOnly: true, outside: { dome: [0, 0, 19] } },
  { id: "geghard", name: "Գեղարդի Կաթողիկե", placeOnly: true, turn: 50, outside: { dome: [0, 0, 16], belfry: [0, -12.4, 9.8] } },
  { id: "haghpat", name: "Հաղպատավանք", placeOnly: true, outside: { dome: [0, 0, 21] } },
  { id: "haghartsin", name: "Հաղարծին", placeOnly: true, outside: { dome: [0, 0, 19] } },
  { id: "goshavank", name: "Գոշավանք", placeOnly: true, outside: { dome: [0, 0, 15] } },
  { id: "saghmosavank", name: "Սաղմոսավանք", placeOnly: true, outside: { dome: [0, 0, 20] } },
  { id: "hovhannavank", name: "Հովհաննավանք", placeOnly: true, outside: { dome: [0, 0, 26], belfry: [0, -19.9, 12.5] } },
  { id: "sanahin", name: "Սանահինի վանք", placeOnly: true, outside: { dome: [0, 0, 17], belfry: [-29.5, -27.6, 18] } },
  { id: "odzun", name: "Օձունի բազիլիկ եկեղեցի", placeOnly: true, outside: { dome: [0, 1.2, 19], belfry: [0, 14, 12] } },
  { id: "kecharis", name: "Կեչառիսի վանք", placeOnly: true, outside: { dome: [0, 8.2, 19] } },
  { id: "marmashen", name: "Մարմաշենի վանք", placeOnly: true, outside: { dome: [0, 0, 21] } },
  { id: "harich", name: "Հառիճավանք", placeOnly: true, outside: { dome: [-5.35, 17, 21], belfry: [-5.35, -2.5, 12] } },
  { id: "makaravank", name: "Մակարավանք", placeOnly: true, outside: { dome: [8.45, -1.8, 17] } },
  { id: "vahramashen", name: "Վահրամաշեն", where: "Ամբերդ", placeOnly: true, outside: { dome: [0, 0, 15] } },
  { id: "karmravor", name: "Կարմրավոր", where: "Աշտարակ", placeOnly: true, outside: { dome: [0, 0, 8] } },
  { id: "akhtala", name: "Ախթալայի վանք", placeOnly: true, outside: { dome: [1.8, 3.8, 17] } },
  { id: "kobayr", name: "Քոբայր", placeOnly: true, turn: 90, outside: { belfry: [-32.15, 1.7, 9] } },
  // Մատուռ-մկրտարանն անջատված է, մինչև տերը լավ լուսանկարներ տա մոդելի համար (2027-01-01). միացնելը՝ այս տողը և app/data/place-models.ts-ի տողը
  // { id: "mkrtaran", name: "Սուրբ Վարդան և Սուրբ Հովհաննես Մկրտիչ", where: "Մայր Աթոռ Սուրբ Էջմիածին", placeOnly: true, turn: 50, outside: { dome: [0, 0, 12], belfry: [0, 0, 17] } },
];

/**
 * Ընդհանուր ներսը՝ ծանոթության համար, ոչ մի իրական եկեղեցու չի պատկանում (տիրոջ որոշում, 2026-12-25)։
 * Իր ներսն ունեցող եկեղեցիները՝ `room`, «Փորձնական մոդել» նշումով (տիրոջ որոշում, 2026-12-31)։
 * `INSIDE_MODEL`՝ ձևանմուշը (templates.ts), `INSIDE_PARTS`՝ որ մասերն են երևում։
 */
export const INSIDE_MODEL = "cross-domed";
export const INSIDE_PARTS: readonly string[] = ["altar", "bema", "curtain", "dask", "atyan", "nave", "dome", "sacristy", "font", "narthex"];

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջի եկեղեցիները (դրսից, ոմանք՝ նաև իրենց ներսով) և ընդհանուր ներսը. կարդում են guide-stage.tsx-ը և app/church-v3/structure.tsx-ը։
