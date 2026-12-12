/**
 * Սրբավայրերի մարզերը՝ փակ ցուցակ (11)։ `places.region` և `place_submissions.region` դաշտերում
 * առաջին մասը միշտ այս անուններից մեկն է («Կոտայքի մարզ, Առինջ») կամ դաշտը դատարկ է։ Նույն ցուցակը
 * կա DB-ում (`regions` աղյուսակ, migration 0080), trigger-ները մերժում են ցանկացած այլ արժեք։
 * Կոդերը՝ ISO 3166-2:AM, նույնը, ինչ armenia-regions.ts-ում։
 */
import { AM_REGIONS, amRegionCode } from "./visitor-geo";

export const PLACE_REGIONS = [
  { code: "ER", name: "Երևան" },
  { code: "AG", name: "Արագածոտնի մարզ" },
  { code: "AR", name: "Արարատի մարզ" },
  { code: "AV", name: "Արմավիրի մարզ" },
  { code: "GR", name: "Գեղարքունիքի մարզ" },
  { code: "KT", name: "Կոտայքի մարզ" },
  { code: "LO", name: "Լոռու մարզ" },
  { code: "SH", name: "Շիրակի մարզ" },
  { code: "SU", name: "Սյունիքի մարզ" },
  { code: "TV", name: "Տավուշի մարզ" },
  { code: "VD", name: "Վայոց ձորի մարզ" },
] as const;
export type PlaceRegionCode = (typeof PLACE_REGIONS)[number]["code"];

const NAME_BY_CODE = new Map<string, string>(PLACE_REGIONS.map((region) => [region.code, region.name]));
const lower = (text: string) => text.toLocaleLowerCase("hy").replace(/\s+/gu, " ").trim();

/** Մարզի բոլոր ընդունելի գրությունները՝ «կոտայքի մարզ», «կոտայքի», «կոտայք»։ */
const CODE_BY_SPELLING = new Map<string, string>();
for (const { code, name } of PLACE_REGIONS) {
  const short = lower(AM_REGIONS[code]);
  const genitive = lower(name).replace(/ մարզ$/u, "");
  for (const spelling of [lower(name), short, genitive, `${short} մարզ`]) CODE_BY_SPELLING.set(spelling, code);
}

/** «գ. Առինջ», «ք. Աբովյան», «գյուղ Առինջ» → «Առինջ»։ */
const SETTLEMENT_PREFIX = /^(?:գյուղ|քաղաք|ավան|գ|ք)\s*\.?\s+/iu;
export function cleanSettlement(text: string) {
  return text.trim().replace(SETTLEMENT_PREFIX, "").trim();
}

export function isPlaceRegionCode(code: unknown): code is PlaceRegionCode {
  return typeof code === "string" && NAME_BY_CODE.has(code);
}

/** Տեքստի մեկ մասից մարզի կոդ՝ հայերեն, անգլերեն («Kotayk Province») կամ ISO («AM-KT»)։ */
export function regionCodeOf(part: string): PlaceRegionCode | null {
  const text = lower(part).replace(/^ք\.\s*/u, "");
  if (!text) return null;
  const code = CODE_BY_SPELLING.get(text) ?? amRegionCode(/^(?:am-)?[a-z]{2}$/iu.test(part.trim()) ? part.trim() : null, part);
  return isPlaceRegionCode(code) ? code : null;
}

/** «Մարզ, բնակավայր» տեքստը՝ մարզի կոդ և բնակավայր (մարզը կարող է լինել ցանկացած մասում)։ */
export function splitRegion(region: string): { code: PlaceRegionCode | null; settlement: string } {
  const parts = region.split(",").map((part) => part.trim()).filter(Boolean);
  const index = parts.findIndex((part) => regionCodeOf(part));
  return {
    code: index >= 0 ? regionCodeOf(parts[index]) : null,
    settlement: parts.filter((_, at) => at !== index).map(cleanSettlement).filter(Boolean).join(", "),
  };
}

export function regionName(code: string | null | undefined) {
  return (code && NAME_BY_CODE.get(code)) || "";
}

/** Պահվող տեսքը՝ «Կոտայքի մարզ, Առինջ» կամ «Երևան»։ Առանց մարզի՝ դատարկ։ */
export function composeRegion(code: string | null | undefined, settlement = "") {
  const name = regionName(code);
  if (!name) return "";
  const place = cleanSettlement(settlement);
  return (place && place !== name ? `${name}, ${place}` : name).slice(0, 120);
}

/**
 * Ցանկացած մուտքագրված կամ geocoding-ից եկած տեքստը՝ փակ ցուցակի տեսքով։ Եթե տեքստում մարզ չկա,
 * օգտագործվում է fallbackCode-ը (կոորդինատից որոշված մարզը)։
 */
export function normalizeRegion(raw: string, fallbackCode?: string | null) {
  const { code, settlement } = splitRegion(raw);
  return composeRegion(code ?? fallbackCode ?? null, settlement);
}
