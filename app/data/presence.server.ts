import { amRegionCode, type LocationStats } from "../utils/visitor-geo";
import { botStats, realVisitorStats } from "./visitors.server";

export type Platform = "ios" | "android" | "windows" | "macos" | "linux" | "other";
const PLATFORMS: Platform[] = ["ios", "android", "windows", "macos", "linux", "other"];

export function validPlatform(value: unknown): Platform {
  return PLATFORMS.includes(value as Platform) ? value as Platform : "other";
}

/** Cloudflare-ի որոշած մոտավոր տեղը (քաղաքի ճշտությամբ)։ */
export type VisitorPlace = { country: string | null; regionCode: string | null; region: string | null; city: string | null; latitude: number | null; longitude: number | null };

export type CfPlace = { country?: unknown; regionCode?: unknown; region?: unknown; city?: unknown; latitude?: unknown; longitude?: unknown };

const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);
const coordinate = (value: unknown, limit: number) => {
  const number = typeof value === "string" ? Number.parseFloat(value) : typeof value === "number" ? value : Number.NaN;
  return Number.isFinite(number) && Math.abs(number) <= limit ? Math.round(number * 100) / 100 : null;
};

/** request.cf-ից՝ միայն երկիր, մարզ, քաղաք և քաղաքի կետը (2 նիշ, ~1 կմ)։ IP-ն չենք վերցնում։ */
export function visitorPlace(cf: CfPlace | undefined): VisitorPlace {
  const raw = text(cf?.country, 2)?.toUpperCase() ?? null;
  const country = raw && /^[A-Z]{2}$/u.test(raw) && raw !== "XX" && raw !== "T1" ? raw : null;
  const region = text(cf?.region, 80);
  const rawCode = text(cf?.regionCode, 8);
  return {
    country,
    regionCode: country === "AM" ? amRegionCode(rawCode, region) : rawCode,
    region,
    city: country ? text(cf?.city, 80) : null,
    latitude: country ? coordinate(cf?.latitude, 90) : null,
    longitude: country ? coordinate(cf?.longitude, 180) : null,
  };
}

/**
 * Notes that a device has a page open. Writes at most every four minutes per device. Anonymous:
 * a random id from the browser, the kind of system, the approximate city and the time; never the
 * reader's account or IP.
 */
export async function touchPresence(database: D1Database, entry: { visitorId: string; platform: Platform; inTelegram: boolean; place: VisitorPlace }) {
  const { place } = entry;
  await database.prepare(
    `INSERT INTO site_presence (visitor_id, platform, in_telegram, country, region_code, region, city, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (visitor_id) DO UPDATE SET platform = excluded.platform, in_telegram = excluded.in_telegram, last_seen = excluded.last_seen,
       country = COALESCE(excluded.country, site_presence.country), region_code = COALESCE(excluded.region_code, site_presence.region_code),
       region = COALESCE(excluded.region, site_presence.region), city = COALESCE(excluded.city, site_presence.city),
       latitude = COALESCE(excluded.latitude, site_presence.latitude), longitude = COALESCE(excluded.longitude, site_presence.longitude)
     WHERE site_presence.last_seen < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 minutes') OR site_presence.country IS NULL`,
  ).bind(entry.visitorId, entry.platform, entry.inTelegram ? 1 : 0, place.country, place.regionCode, place.region, place.city, place.latitude, place.longitude).run();
}

/** Ճշգրիտ մարզը՝ ընթերցողի թույլատրած տեղորոշումից (հեռախոսում որոշված կոդ, առանց կոորդինատների)։ */
export async function setPreciseRegion(database: D1Database, entry: { visitorId: string; platform: Platform; region: string }) {
  await database.prepare(
    `INSERT INTO site_presence (visitor_id, platform, precise_region) VALUES (?, ?, ?)
     ON CONFLICT (visitor_id) DO UPDATE SET precise_region = excluded.precise_region`,
  ).bind(entry.visitorId, entry.platform, entry.region).run();
}

/** Ադմինի քարտեզի թվերը. մարզեր, քաղաքներ (կետով), երկրներ։ */
export async function locationStats(database: D1Database): Promise<LocationStats> {
  const [regions, cities, countries] = await Promise.all([
    // Ճշգրիտ մարզը (տեղորոշումից) առաջնային է IP-ով որոշվածից։
    database.prepare(`SELECT COALESCE(precise_region, region_code) AS code, COUNT(*) AS count,
        SUM(CASE WHEN precise_region IS NOT NULL THEN 1 ELSE 0 END) AS precise FROM site_presence
      WHERE precise_region IS NOT NULL OR (country = 'AM' AND region_code IS NOT NULL)
      GROUP BY COALESCE(precise_region, region_code) ORDER BY count DESC`).all<{ code: string; count: number; precise: number }>(),
    database.prepare(`SELECT city, country, AVG(latitude) AS latitude, AVG(longitude) AS longitude, COUNT(*) AS count FROM site_presence
      WHERE city IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL
      GROUP BY country, city ORDER BY count DESC LIMIT 400`).all<{ city: string; country: string; latitude: number; longitude: number; count: number }>(),
    database.prepare(`SELECT country, COUNT(*) AS count FROM site_presence WHERE country IS NOT NULL
      GROUP BY country ORDER BY count DESC`).all<{ country: string; count: number }>(),
  ]);
  return {
    regions: regions.results,
    cities: cities.results,
    countries: countries.results,
    located: countries.results.reduce((sum, row) => sum + row.count, 0),
  };
}

/**
 * Numbers for the admin page: accounts, and the devices that ever visited (each device reports
 * its first visit once; see app/root.tsx).
 */
export async function siteStats(database: D1Database) {
  const [accounts, devices, visitors, places, real, bots] = await Promise.all([
    database.prepare(`SELECT COUNT(*) AS total,
        SUM(CASE WHEN telegram_id LIKE 'google:%' THEN 1 ELSE 0 END) AS google,
        SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days') THEN 1 ELSE 0 END) AS week
      FROM app_users`).first<{ total: number; google: number | null; week: number | null }>(),
    database.prepare(`SELECT platform, COUNT(*) AS count, SUM(in_telegram) AS telegram FROM site_presence
      GROUP BY platform ORDER BY count DESC`)
      .all<{ platform: Platform; count: number; telegram: number }>(),
    database.prepare(`SELECT COUNT(*) AS total,
        SUM(CASE WHEN first_seen >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days') THEN 1 ELSE 0 END) AS week
      FROM site_presence`).first<{ total: number; week: number | null }>(),
    // Migration-ից առաջ սյունակները չկան. այդ դեպքում քարտեզը պարզապես չի երևում։
    locationStats(database).catch(() => null),
    realVisitorStats(database).catch(() => null),
    botStats(database).catch(() => null),
  ]);
  const total = accounts?.total ?? 0;
  const google = accounts?.google ?? 0;
  return {
    accounts: { total, telegram: total - google, google, week: accounts?.week ?? 0 },
    devices: devices.results,
    visitors: { total: visitors?.total ?? 0, week: visitors?.week ?? 0 },
    places,
    real,
    bots,
  };
}
