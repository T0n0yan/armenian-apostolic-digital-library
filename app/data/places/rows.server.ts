import { isPlaceKind, type PlaceKind } from "../../utils/places";
import { normalizeRegion } from "../../utils/place-regions";
import { regionAt } from "../../utils/region-report";

/** Մարզը՝ փակ ցուցակի տեսքով. տեքստում մարզ չկա՝ կոորդինատից (migration 0080-ի trigger-ները այլ արժեք չեն ընդունի)։ */
export function placeRegion(raw: string, latitude: number, longitude: number) {
  return normalizeRegion(raw, regionAt(latitude, longitude));
}

export type Place = {
  id: string; name: string; kind: PlaceKind; latitude: number; longitude: number; region: string;
  description: string; clergy: string; services: string; accessibility: string; active: string; liturgy: string; openHours: string;
  videoUrl: string; icon: string | null;
  photos: string[]; creditName: string; verified: boolean; published: boolean; updatedAt: string;
  /** Brought in from OpenStreetMap (scripts/import-osm-places.py): its id there (n123, w45, r6) and Wikidata item. */
  fromOsm: boolean; osmId: string; wikidata: string;
};

export type PlaceSubmission = {
  id: number; senderName: string; placeName: string; fromSite: boolean; credit: boolean | null; creditName: string; latitude: number | null; longitude: number | null;
  notes: string; clergy: string; services: string; accessibility: string; kind: string; kindNote: string; region: string; active: string; liturgy: string; openHours: string; photos: string[]; videos: string[]; createdAt: string;
  /** Լրացում արդեն քարտեզում եղած տեղի համար (ոչ թե նոր տեղ)։ */
  placeId: string | null;
};

export type PlaceRow = {
  id: string; name: string; kind: string; latitude: number; longitude: number; region: string; description: string;
  clergy: string; services: string; accessibility?: string; active?: string; liturgy?: string; open_hours?: string; video_url: string; icon: string | null; photos_json: string; credit_name: string;
  verified: number; published: number; updated_at: string; osm_id?: string | null; wikidata?: string;
};

export const list = (json: string) => {
  try { const value = JSON.parse(json); return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []; } catch { return []; }
};

export function toPlace(row: PlaceRow): Place {
  return {
    id: row.id, name: row.name, kind: isPlaceKind(row.kind) ? row.kind : "church", latitude: row.latitude, longitude: row.longitude,
    region: row.region, description: row.description, clergy: row.clergy, services: row.services, accessibility: row.accessibility ?? "",
    active: row.active ?? "", liturgy: row.liturgy ?? "", openHours: row.open_hours ?? "", videoUrl: row.video_url,
    icon: row.icon, photos: list(row.photos_json), creditName: row.credit_name, verified: Boolean(row.verified),
    published: Boolean(row.published), updatedAt: row.updated_at, fromOsm: Boolean(row.osm_id), osmId: row.osm_id ?? "", wikidata: row.wikidata ?? "",
  };
}

// Ինչ է անում այս ֆայլը. սրբավայրի և ընթերցողի ուղարկած լրացման տիպերը, բազայի տողը՝ `Place`-ի վերածելը, մարզի որոշումը։
// Կանչում են places/ թղթապանակի մյուս մասերը և places.server.ts մուտքը։
