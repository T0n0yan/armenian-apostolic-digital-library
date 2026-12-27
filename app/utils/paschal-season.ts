// Զատկից մինչև Հոգեգալուստ ընկած շրջանը (Հինանց 50 օրը)՝ տնօրհնեքի ժամկետի համար։
import { ARMENIAN_MONTHS } from "./armenian-date";
import { easterDay, yerevanDay } from "./liturgy";

const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const monthDay = (day: string) => `${ARMENIAN_MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;

/** Ընթացիկ տարվա Զատիկ–Հոգեգալուստը, իսկ եթե այս տարվա Հոգեգալուստն արդեն անցել է՝ հաջորդ տարվանը։ */
export function paschalSeason(today = yerevanDay()) {
  let year = Number(today.slice(0, 4));
  if (today > addDays(easterDay(year), 49)) year += 1;
  const from = easterDay(year);
  return { year, from, to: addDays(from, 49) };
}

/** «2027-ին՝ մարտի 28-ից մայիսի 16» */
export function paschalSeasonText(today?: string) {
  const { year, from, to } = paschalSeason(today);
  return `${year}-ին՝ ${monthDay(from)}-ից ${monthDay(to)}`;
}

const SEASON_IN_TEXT = /(Զատկից մինչև Հոգեգալուստ \()\d{4}-ին՝[^)]*\)/gu;

/** Տեքստերում (նաև ադմինից գրված) «Զատկից մինչև Հոգեգալուստ (ՏՏՏՏ-ին՝ …)»-ի ամսաթվերը փոխում է ճիշտ տարվանով։ */
export function fillPaschalSeason<T>(value: T, today?: string): T {
  if (typeof value === "string") return value.replace(SEASON_IN_TEXT, `$1${paschalSeasonText(today)})`) as T;
  if (Array.isArray(value)) return value.map((item) => fillPaschalSeason(item, today)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillPaschalSeason(item, today)])) as T;
  return value;
}

// Ինչ է անում այս ֆայլը. հաշվում է Զատիկ–Հոգեգալուստ շրջանը և լրացնում այն տեքստերում.
// կանչում են guides.server.ts-ը (ուղեցույցներ, օր.՝ «Ծիսակարգեր» → Տնօրհնեք) և situations-more.ts-ը (տնօրհնեքի իրավիճակ)։
