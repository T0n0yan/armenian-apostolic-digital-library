/**
 * Այցելուների մոտավոր տեղը՝ ադմինի քարտեզի և ցանկի համար։ Տեղը Cloudflare-ն է որոշում IP-ով
 * (քաղաքի ճշտությամբ, հաճախ սխալ բջջային ինտերնետում). IP-ն չի պահվում։
 */

/** Մարզերը ISO 3166-2:AM կոդով (Cloudflare-ի `regionCode`)։ */
export const AM_REGIONS: Record<string, string> = {
  ER: "Երևան", AG: "Արագածոտն", AR: "Արարատ", AV: "Արմավիր", GR: "Գեղարքունիք", KT: "Կոտայք",
  LO: "Լոռի", SH: "Շիրակ", SU: "Սյունիք", TV: "Տավուշ", VD: "Վայոց ձոր",
};

/** Cloudflare-ի անգլերեն մարզի անունից կոդ, եթե `regionCode` չկա։ */
const REGION_BY_NAME: Record<string, string> = {
  yerevan: "ER", aragatsotn: "AG", ararat: "AR", armavir: "AV", gegharkunik: "GR", kotayk: "KT",
  lori: "LO", shirak: "SH", syunik: "SU", tavush: "TV", "vayots dzor": "VD",
};

export function amRegionCode(code: string | null | undefined, name: string | null | undefined): string | null {
  const upper = (code ?? "").toUpperCase().replace(/^AM-/u, "");
  if (upper in AM_REGIONS) return upper;
  const key = (name ?? "").toLowerCase().replace(/\s*(province|marz|region)$/u, "").replace(/[’'-]/gu, " ").replace(/\s+/gu, " ").trim();
  return REGION_BY_NAME[key] ?? null;
}

/** Հայաստանի քաղաքների հայերեն անունները (Cloudflare-ը տալիս է լատինատառ)։ */
const AM_CITIES: Record<string, string> = {
  yerevan: "Երևան", gyumri: "Գյումրի", vanadzor: "Վանաձոր", abovyan: "Աբովյան", vagharshapat: "Վաղարշապատ",
  ejmiatsin: "Էջմիածին", etchmiadzin: "Էջմիածին", hrazdan: "Հրազդան", kapan: "Կապան", armavir: "Արմավիր",
  artashat: "Արտաշատ", goris: "Գորիս", gavar: "Գավառ", ashtarak: "Աշտարակ", sevan: "Սևան", dilijan: "Դիլիջան",
  ijevan: "Իջևան", charentsavan: "Չարենցավան", masis: "Մասիս", sisian: "Սիսիան", spitak: "Սպիտակ",
  alaverdi: "Ալավերդի", stepanavan: "Ստեփանավան", martuni: "Մարտունի", artik: "Արթիկ", yeghvard: "Եղվարդ",
  metsamor: "Մեծամոր", vardenis: "Վարդենիս", ararat: "Արարատ", vedi: "Վեդի", jermuk: "Ջերմուկ",
  yeghegnadzor: "Եղեգնաձոր", byureghavan: "Բյուրեղավան", berd: "Բերդ", noyemberyan: "Նոյեմբերյան",
  talin: "Թալին", aparan: "Ապարան", "nor hachn": "Նոր Հաճն", tashir: "Տաշիր", meghri: "Մեղրի",
  kajaran: "Քաջարան", agarak: "Ագարակ", tsaghkadzor: "Ծաղկաձոր", nairi: "Նաիրի",
};

export function cityName(city: string, country: string | null): string {
  if (country === "AM") return AM_CITIES[city.toLowerCase().trim()] ?? city;
  return city;
}

/** Հաճախ հանդիպող երկրները՝ հայերեն (ոչ բոլոր բրաուզերներն ունեն հայերեն անուններ `Intl`-ում)։ */
const COUNTRIES: Record<string, string> = {
  AM: "Հայաստան", RU: "Ռուսաստան", US: "ԱՄՆ", FR: "Ֆրանսիա", GE: "Վրաստան", IR: "Իրան", LB: "Լիբանան",
  SY: "Սիրիա", DE: "Գերմանիա", UA: "Ուկրաինա", CA: "Կանադա", AR: "Արգենտինա", GR: "Հունաստան", TR: "Թուրքիա",
  NL: "Նիդեռլանդներ", BE: "Բելգիա", ES: "Իսպանիա", IT: "Իտալիա", GB: "Մեծ Բրիտանիա", PL: "Լեհաստան",
  CZ: "Չեխիա", AT: "Ավստրիա", CH: "Շվեյցարիա", SE: "Շվեդիա", AE: "ԱՄԷ", IL: "Իսրայել", EG: "Եգիպտոս",
  KZ: "Ղազախստան", BY: "Բելառուս", AU: "Ավստրալիա", BR: "Բրազիլիա", UY: "Ուրուգվայ", CY: "Կիպրոս",
  BG: "Բուլղարիա", RO: "Ռումինիա", IQ: "Իրաք", JO: "Հորդանան", AZ: "Ադրբեջան", CN: "Չինաստան", JP: "Ճապոնիա",
  IN: "Հնդկաստան", PT: "Պորտուգալիա", DK: "Դանիա", NO: "Նորվեգիա", FI: "Ֆինլանդիա", IE: "Իռլանդիա",
  HU: "Հունգարիա", LT: "Լիտվա", LV: "Լատվիա", EE: "Էստոնիա", MD: "Մոլդովա", UZ: "Ուզբեկստան",
  TM: "Թուրքմենստան", KG: "Ղրղզստան", TJ: "Տաջիկստան", MX: "Մեքսիկա", QA: "Կատար", SA: "Սաուդյան Արաբիա",
  KW: "Քուվեյթ", ET: "Եթովպիա", SG: "Սինգապուր", KR: "Հարավային Կորեա", RS: "Սերբիա", HR: "Խորվաթիա",
};

let countryNames: Intl.DisplayNames | null | undefined;
export function countryName(code: string): string {
  if (code in COUNTRIES) return COUNTRIES[code];
  if (countryNames === undefined) {
    try { countryNames = new Intl.DisplayNames(["hy"], { type: "region" }); } catch { countryNames = null; }
  }
  try { return countryNames?.of(code) ?? code; } catch { return code; }
}

/** Իրական այցելուներ (visitor_days)՝ ադմինի համար։ */
export type RealVisitorStats = {
  total: number; month: number; week: number; today: number; returning: number;
  since: string | null;
  months: Array<{ month: string; visitors: number }>;
};

/** Ադմինի թվերը. մարզեր, Հայաստանի և աշխարհի քաղաքներ, երկրներ։ */
export type LocationStats = {
  regions: Array<{ code: string; count: number; precise: number }>;
  cities: Array<{ city: string; country: string; latitude: number; longitude: number; count: number }>;
  countries: Array<{ country: string; count: number }>;
  located: number;
};
