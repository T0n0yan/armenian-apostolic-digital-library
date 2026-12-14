import { parseCoordinates } from "../../utils/places";
import { composeRegion, normalizeRegion, PLACE_REGIONS, splitRegion } from "../../utils/place-regions";
import { regionAt } from "../../utils/region-report";
import { type Point } from "./model.server";

/**
 * Coordinates from a pasted link or numbers. Short share links (maps.app.goo.gl, goo.gl/maps) carry
 * none until followed: up to three redirects are read for the full Google Maps address.
 */
/** Վստահելի maps-domain դեպի. ցանկացած այլ hostname, ոչ-https, կամ ներքին IP՝ մերժվում է (A-10)։ */
const MAPS_HOSTS = /(^|\.)(google\.[a-z.]+|goo\.gl|g\.co|apple\.com|icloud\.com|yandex\.(ru|com|am))$/u;
function safeRedirectTarget(value: string): boolean {
  let url: URL;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  if (/^(\d{1,3}\.){3}\d{1,3}$/u.test(host) || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
  return MAPS_HOSTS.test(host);
}

export async function pointFromText(text: string, fetcher: typeof fetch = fetch): Promise<Point | null> {
  const direct = parseCoordinates(text);
  if (direct) return direct;
  let url = /https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs|maps\.apple(?:\.com)?\/p|yandex\.(?:ru|com|am)\/maps\/-)\/[^\s]+/u.exec(text)?.[0];
  for (let hop = 0; url && hop < 3; hop += 1) {
    if (!safeRedirectTarget(url)) return null;                 // ամեն hop-ում ստուգում ենք hostname/protocol (A-10)
    const response = await fetcher(url, { redirect: "manual" }).catch(() => null);
    const next = response?.headers.get("location");
    if (!next) return null;
    let decoded: string;
    try { decoded = decodeURIComponent(next); } catch { decoded = next; } // malformed %-ից չփլվի
    const point = parseCoordinates(decoded);
    if (point) return point;
    try { url = new URL(next, url).toString(); } catch { return null; }
  }
  return null;
}

/**
 * «Արմավիրի մարզ, Վաղարշապատ» for a point, from OpenStreetMap's Nominatim (one request per place sent,
 * well within its policy); empty when it can't be found, and the reader is asked instead.
 */
export async function regionFor(point: Point, fetcher: typeof fetch = fetch) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=hy&lat=${point.latitude}&lon=${point.longitude}`;
  const answer = await fetcher(url, { headers: { "user-agent": "apostolic.am places map (info@apostolic.am)" } })
    .then((response) => (response.ok ? response.json() as Promise<{ address?: Record<string, string> }> : null)).catch(() => null);
  const address = answer?.address ?? {};
  const province = address.state ?? address.province ?? "";
  const settlement = address.city ?? address.town ?? address.village ?? address.hamlet ?? address.suburb ?? "";
  // Nominatim-ի մարզի անունը փակ ցուցակից մեկին. չճանաչվեց՝ կոորդինատից (մարզերի սահմաններով)։
  return normalizeRegion([province, settlement].filter(Boolean).join(", "), regionAt(point.latitude, point.longitude));
}

/** Մարզերի կոճակները՝ երկուական տողով։ */
export const REGION_ROWS = Array.from({ length: Math.ceil(PLACE_REGIONS.length / 2) }, (_, index) => PLACE_REGIONS.slice(index * 2, index * 2 + 2).map((region) => region.name));

/**
 * Բնակավայրը արդեն կա քարտեզում, և բոլոր գրառումները նույն մարզում են՝ այդ մարզը։ Geocoding-ից առաջ,
 * որովհետև սահմանի մոտ այն սխալվում է (Առինջի Ս. Հովհաննեսի կետը Nominatim-ը «Երևան, Ավան» է տալիս)։
 */
export async function knownSettlementRegion(db: D1Database, settlement: string) {
  if (!settlement) return null;
  const { results } = await db.prepare("SELECT region FROM places WHERE instr(region, ?) > 0 LIMIT 50").bind(settlement).all<{ region: string }>();
  const codes = new Set(results.map((row) => splitRegion(row.region)).filter((row) => row.settlement === settlement).map((row) => row.code));
  const [code] = codes;
  return codes.size === 1 && code ? code : null;
}

/**
 * Կայքի ձևի մարզը. 1) ընտրվածը, 2) լրացման դեպքում՝ տեղի արդեն եղած մարզը (որ հաստատելիս geocoding-ը
 * չվերագրի), 3) քարտեզում արդեն եղած նույն բնակավայրի մարզը, 4) geocoding, 5) մարզերի սահմանները։
 */
export async function resolvePlaceRegion(db: D1Database, choice: { regionCode: string; settlement: string }, point: Point, placeId: string | null, fetcher: typeof fetch = fetch) {
  const existing = splitRegion(placeId ? (await db.prepare("SELECT region FROM places WHERE id = ?").bind(placeId).first<{ region: string }>())?.region ?? "" : "");
  const settlement = choice.settlement || existing.settlement;
  const code = choice.regionCode || existing.code || await knownSettlementRegion(db, settlement);
  const region = composeRegion(code, settlement);
  if (region && settlement) return region;
  const found = splitRegion(await regionFor(point, fetcher));
  return composeRegion(code || found.code, settlement || found.settlement);
}

// Ինչ է անում այս ֆայլը. տեղի կոորդինատները հղումից կամ թվերից, մարզը (Nominatim, նույն բնակավայր, սահմաններ) և մարզերի կոճակները։
// Կանչում են place-intake/ թղթապանակի մյուս մասերը, place-intake.server.ts մուտքը (կայքի ձևը, թեստերը)։
