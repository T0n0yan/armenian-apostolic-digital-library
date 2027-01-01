/** Գլխավոր էջի տոնական քարտը. image՝ public/feasts-ում, from և until՝ Երևանի ժամով (until-ը չի մտնում)։ */
export type HomeFeast = {
  id: string;
  when: string;
  title: string;
  /** Վերնագրի տակի կարճ տողը (ոչ պարտադիր)։ */
  note?: string;
  /** Այդ օրը Պատարագ է. քարտի ներքևում՝ «Հետևել Սուրբ Պատարագին», մինչև FEAST_LITURGY_TO։ */
  liturgy?: boolean;
  to: string;
  image: { src: string; width: number; height: number };
  /** [ամիս, օր, ժամ] */
  from: [number, number, number];
  until: [number, number, number];
};

/** Նոր տոն՝ մեկ գրառում այստեղ, մեկ պայման boot-script.ts-ում և մեկ տող feast-card.css-ում։ */
export const HOME_FEASTS: HomeFeast[] = [
  {
    id: "nrnorhneq",
    when: "Այս գիշեր",
    title: "Նռնօրհնեք",
    to: "/church/rites/blessing-of-pomegranates",
    image: { src: "/feasts/nur-card.webp", width: 336, height: 251 },
    from: [12, 31, 0],
    until: [1, 1, 0],
  },
  {
    id: "kaghand",
    when: "Այսօր",
    title: "Կաղանդ, Տարեմուտ",
    note: "Բոլոր եկեղեցիներում Սուրբ Պատարագ է մատուցվում",
    liturgy: true,
    to: "/church/rites/new-year",
    image: { src: "/feasts/skih-card.webp", width: 167, height: 300 },
    from: [1, 1, 0],
    until: [1, 2, 0],
  },
];

const YEREVAN_MS = 4 * 3_600_000;
const order = ([month, day, hour]: [number, number, number]) => month * 10_000 + day * 100 + hour;

/** Հիմա որ տոնի քարտն է երևում (ամեն տարի նույն օրերին), կամ null։ */
export function homeFeastNow(now = Date.now()): HomeFeast | null {
  const local = new Date(now + YEREVAN_MS);
  const at = order([local.getUTCMonth() + 1, local.getUTCDate(), local.getUTCHours()]);
  return HOME_FEASTS.find((feast) => {
    const from = order(feast.from), until = order(feast.until);
    // Նոր տարվա վրայով անցնող ժամանակահատվածում վերջը սկզբից փոքր է։
    return from < until ? at >= from && at < until : at >= from || at < until;
  }) ?? null;
}

/** Քանիսին է քարտից հանվում Պատարագամատույցի տողը (տիրոջ որոշում, 2027-01-01)։ Նույնը կա boot-script.ts-ում։ */
export const FEAST_LITURGY_TO = 14;
/** Մարդու սարքի ժամով, ինչպես Պատարագի քարտը (liturgy-now.ts), որ արտասահմանում էլ ճիշտ լինի։ */
export const feastLiturgyOn = (now = new Date()) => now.getHours() < FEAST_LITURGY_TO;

// Ինչ է անում այս ֆայլը. գլխավոր էջի տոնական քարտերի ցանկը (նկար, վերնագիր, հղում, ժամեր). կանչում է components/feast-card.tsx-ը։
