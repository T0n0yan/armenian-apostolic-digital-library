import { isPlaceKind, normalizePlaceName, placeSlug, type PlaceKind } from "../../utils/places";
import { placeRegion, type Place } from "./rows.server";

/** A free address for a new place: its slug, or the slug with -2, -3… */
async function freeId(db: D1Database, name: string) {
  const base = placeSlug(name);
  for (let suffix = 1; suffix < 50; suffix += 1) {
    const id = suffix === 1 ? base : `${base}-${suffix}`;
    if (!await db.prepare("SELECT 1 FROM places WHERE id = ?").bind(id).first()) return id;
  }
  return `${base}-${Date.now()}`;
}

type NewPlace = {
  name: string; latitude: number; longitude: number; kind?: string; region?: string; creditName?: string; notes?: string; clergy?: string; services?: string;
  accessibility?: string; active?: string; liturgy?: string; openHours?: string;
};

export async function createPlace(db: D1Database, fields: NewPlace) {
  const name = normalizePlaceName(fields.name, isPlaceKind(fields.kind) ? fields.kind : undefined), id = await freeId(db, name);
  await db.prepare(
    `INSERT INTO places (id, name, kind, region, latitude, longitude, credit_name, description, clergy, services, accessibility, active, liturgy, open_hours)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, name, isPlaceKind(fields.kind) ? fields.kind : "church", placeRegion(fields.region ?? "", fields.latitude, fields.longitude), fields.latitude, fields.longitude, fields.creditName ?? "", fields.notes ?? "",
    fields.clergy ?? "", fields.services ?? "", fields.accessibility ?? "", fields.active ?? "", fields.liturgy ?? "", fields.openHours ?? "").run();
  return id;
}

export type PlaceFields = Pick<Place, "name" | "kind" | "latitude" | "longitude" | "region" | "description" | "clergy" | "services" | "accessibility" | "active" | "liturgy" | "openHours" | "videoUrl" | "creditName" | "verified" | "published">;

export function updatePlace(db: D1Database, id: string, fields: PlaceFields) {
  return db.prepare(
    `UPDATE places SET name = ?, kind = ?, latitude = ?, longitude = ?, region = ?, description = ?, clergy = ?, services = ?, accessibility = ?, active = ?, liturgy = ?, open_hours = ?,
       video_url = ?, credit_name = ?, verified = ?, published = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
  ).bind(normalizePlaceName(fields.name, fields.kind), fields.kind, fields.latitude, fields.longitude, placeRegion(fields.region, fields.latitude, fields.longitude), fields.description, fields.clergy, fields.services, fields.accessibility, fields.active, fields.liturgy, fields.openHours,
    fields.videoUrl, fields.creditName, fields.verified ? 1 : 0, fields.published ? 1 : 0, id).run();
}

/** Shows or hides places on the public map: one place, or every place of a kind. Nothing else changes. */
export function setPlacesPublished(db: D1Database, published: boolean, target: { id: string } | { kind: PlaceKind }) {
  const [where, value] = "id" in target ? ["id = ?", target.id] : ["kind = ?", target.kind];
  return db.prepare(`UPDATE places SET published = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE ${where} AND published <> ?`)
    .bind(published ? 1 : 0, value, published ? 1 : 0).run();
}

export function setPlacePictures(db: D1Database, id: string, pictures: { photos?: string[]; icon?: string | null; videoUrl?: string }) {
  const sets: string[] = [];
  const values: unknown[] = [];
  if (pictures.photos) { sets.push("photos_json = ?"); values.push(JSON.stringify(pictures.photos)); }
  if (pictures.icon !== undefined) { sets.push("icon = ?"); values.push(pictures.icon); }
  if (pictures.videoUrl !== undefined) { sets.push("video_url = ?"); values.push(pictures.videoUrl); }
  if (!sets.length) return Promise.resolve();
  return db.prepare(`UPDATE places SET ${sets.join(", ")}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).bind(...values, id).run();
}

export async function deletePlace(db: D1Database, bucket: R2Bucket, id: string) {
  const objects = await bucket.list({ prefix: `places/${id}/` });
  if (objects.objects.length) await bucket.delete(objects.objects.map((object) => object.key));
  // An OpenStreetMap place is remembered, so a later import doesn't bring it back.
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO place_rejected (osm_id, name) SELECT osm_id, name FROM places WHERE id = ? AND osm_id IS NOT NULL AND osm_id <> ''").bind(id),
    db.prepare("DELETE FROM places WHERE id = ?").bind(id),
  ]);
}

// Ինչ է անում այս ֆայլը. նոր սրբավայրի ստեղծում, դաշտերի, նկարների և երևալու փոփոխություն, ջնջում։
// Կանչում են places.server.ts մուտքը (ադմինի էջերը) և places/submissions.server.ts-ը։
