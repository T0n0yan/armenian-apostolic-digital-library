import { remember } from "../memory-cache.server";
import { blockedWords, isPlaceKind, type PlaceKind } from "../../utils/places";
import { list, toPlace, type PlaceRow, type PlaceSubmission } from "./rows.server";

/** Published places never include one whose name has a blocklist word, even if it was shown by mistake. */
export async function listPlaces(db: D1Database, { publishedOnly }: { publishedOnly: boolean }) {
  const { results } = await db.prepare(`SELECT * FROM places ${publishedOnly ? "WHERE published = 1" : ""} ORDER BY name`).all<PlaceRow>();
  const places = results.map(toPlace);
  if (!publishedOnly) return places;
  const words = await listBlocklist(db);
  return places.filter((place) => !blockedWords(place.name, words).length);
}

/** Small, shared public map/search projection. Private/admin rows never enter this cache. */
export async function listPublicPlaceSummaries(db: D1Database) {
  return remember(db, "public-places", 30_000, async () => {
    const { results } = await db.prepare(`SELECT id, name, kind, latitude, longitude, region,
      substr(description, 1, 180) AS description, icon, json_extract(photos_json, '$[0]') AS cover,
      verified, updated_at,
      (COALESCE(liturgy, '') != '' OR COALESCE(services, '') != '' OR COALESCE(clergy, '') != '') AS details
      FROM places WHERE published = 1 ORDER BY name`).all<{
        id: string; name: string; kind: string; latitude: number; longitude: number; region: string;
        description: string; icon: string | null; cover: string | null; verified: number; updated_at: string; details: number;
      }>();
    const words = await listBlocklist(db);
    return results.filter((row) => !blockedWords(row.name, words).length).map((row) => ({
      id: row.id, name: row.name, kind: isPlaceKind(row.kind) ? row.kind : "church" as PlaceKind,
      latitude: row.latitude, longitude: row.longitude, region: row.region, description: row.description,
      icon: row.icon, cover: row.cover, verified: Boolean(row.verified), updatedAt: row.updated_at, hasDetails: Boolean(row.details),
    }));
  });
}

export async function getPlace(db: D1Database, id: string, { publishedOnly = false } = {}) {
  const row = await db.prepare("SELECT * FROM places WHERE id = ?").bind(id).first<PlaceRow>();
  if (!row) return null;
  if (publishedOnly && (!row.published || blockedWords(row.name, await listBlocklist(db)).length)) return null;
  return toPlace(row);
}

/** The blocklist: words that mark a church of another denomination. */
export async function listBlocklist(db: D1Database) {
  const { results } = await db.prepare("SELECT word FROM place_blocklist ORDER BY word").all<{ word: string }>();
  return results.map((row) => row.word);
}

export function addBlocklistWord(db: D1Database, word: string) {
  return db.prepare("INSERT OR IGNORE INTO place_blocklist (word) VALUES (?)").bind(word.trim().replace(/\s+/gu, " ").toLocaleLowerCase("hy").slice(0, 60)).run();
}

export function removeBlocklistWord(db: D1Database, word: string) {
  return db.prepare("DELETE FROM place_blocklist WHERE word = ?").bind(word).run();
}

/** The admin's own «Եղել եմ» marks, hidden places included. */
export async function listVisitedIds(db: D1Database, userId: string) {
  const { results } = await db.prepare("SELECT place_id FROM place_visits WHERE user_id = ?").bind(userId).all<{ place_id: string }>();
  return results.map((row) => row.place_id);
}

export function setVisited(db: D1Database, userId: string, placeId: string, visited: boolean) {
  return visited
    ? db.prepare("INSERT OR IGNORE INTO place_visits (user_id, place_id) SELECT ?, id FROM places WHERE id = ?").bind(userId, placeId).run()
    : db.prepare("DELETE FROM place_visits WHERE user_id = ? AND place_id = ?").bind(userId, placeId).run();
}

export async function listOpenSubmissions(db: D1Database): Promise<PlaceSubmission[]> {
  const { results } = await db.prepare("SELECT * FROM place_submissions WHERE status = 'open' AND submitted_at IS NOT NULL ORDER BY submitted_at DESC LIMIT 50").all<{
    id: number; sender_name: string; place_name: string; credit: number | null; credit_name: string; latitude: number | null; longitude: number | null; notes: string;
    clergy: string; services: string; accessibility: string; kind: string; kind_note: string; region: string; active: string; liturgy: string; open_hours: string;
    photos_json: string; videos_json: string; created_at: string; source?: string; place_id?: string | null;
  }>();
  return results.map((row) => ({
    id: row.id, senderName: row.sender_name, placeName: row.place_name ?? "", fromSite: row.source === "web", credit: row.credit === null ? null : Boolean(row.credit),
    creditName: row.credit_name ?? "", clergy: row.clergy ?? "", services: row.services ?? "", accessibility: row.accessibility ?? "",
    kind: row.kind ?? "", kindNote: row.kind_note ?? "", region: row.region ?? "", active: row.active ?? "", liturgy: row.liturgy ?? "", openHours: row.open_hours ?? "", latitude: row.latitude,
    longitude: row.longitude, notes: row.notes, photos: list(row.photos_json), videos: list(row.videos_json), createdAt: row.created_at, placeId: row.place_id ?? null,
  }));
}

/** Photos sent with the site's form wait in R2 (photos_json "r2:<key>"); rejecting a place removes them. */
async function removeSubmissionFiles(bucket: R2Bucket, photos: string[]) {
  const keys = photos.filter((photo) => photo.startsWith("r2:submissions/")).map((photo) => photo.slice(3));
  if (keys.length) await bucket.delete(keys);
}

export async function dismissSubmission(db: D1Database, bucket: R2Bucket, id: number) {
  const row = await db.prepare("SELECT photos_json FROM place_submissions WHERE id = ?").bind(id).first<{ photos_json: string }>();
  if (row) await removeSubmissionFiles(bucket, list(row.photos_json));
  return db.prepare("UPDATE place_submissions SET status = 'dismissed', handled_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(id).run();
}

// Ինչ է անում այս ֆայլը. սրբավայրերի կարդալը (քարտեզ, որոնում, մեկ տեղ), արգելված բառերի ցանկը, «Եղել եմ» նշումները,
// բաց լրացումների ցանկը և մերժումը։ Կանչում են places.server.ts մուտքը և places/ թղթապանակի մյուս մասերը։
