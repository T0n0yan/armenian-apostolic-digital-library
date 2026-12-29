import { isPlaceKind } from "../../utils/places";
import { getPlace, listOpenSubmissions } from "./store.server";
import { createPlace, setPlacePictures, updatePlace } from "./edit.server";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov" };

/** Stores one picture or video of a place in R2 and returns its key. */
export async function storePlaceFile(bucket: R2Bucket, id: string, name: string, body: ArrayBuffer | ArrayBufferView | ReadableStream, type: string) {
  // Unique even for files stored in the same millisecond (several photos in one upload).
  const key = `places/${id}/${name}-${Date.now().toString(36)}${crypto.randomUUID().slice(0, 6)}.${TYPES[type] ?? "bin"}`;
  await bucket.put(key, body, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
  return key;
}

/** A file a reader sent to the bot, fetched from Telegram (bots may download files up to 20 MB). */
export async function fetchTelegramFile(token: string, fileId: string) {
  const info = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`)
    .then((response) => response.json() as Promise<{ ok?: boolean; result?: { file_path?: string } }>).catch(() => null);
  const path = info?.ok ? info.result?.file_path : null;
  if (!path) return null;
  const response = await fetch(`https://api.telegram.org/file/bot${token}/${path}`).catch(() => null);
  if (!response?.ok) return null;
  const type = /\.png$/iu.test(path) ? "image/png" : /\.(mp4|mov)$/iu.test(path) ? "video/mp4" : "image/jpeg";
  return { body: await response.arrayBuffer(), type };
}

/** Կայքից եկած բնօրինակները ջնջվում են վերջում, երբ ամեն ինչ պահված է. կես ճանապարհի սխալը նկար չի կորցնում։ */
async function removeOriginals(bucket: R2Bucket, photos: string[]) {
  const keys = photos.slice(0, 12).filter((key) => key.startsWith("r2:submissions/")).map((key) => key.slice(3));
  if (keys.length) await bucket.delete(keys).catch(() => undefined);
}

/**
 * Turns a reader's /place submission into an unpublished place: its location and words, their
 * name if they agreed, and their photos and video copied from Telegram into R2.
 */
export async function placeFromSubmission(db: D1Database, bucket: R2Bucket, token: string, submissionId: number, name: string) {
  const submission = (await listOpenSubmissions(db)).find((item) => item.id === submissionId);
  if (!submission || submission.latitude === null || submission.longitude === null) return null;
  const id = await createPlace(db, {
    name, latitude: submission.latitude, longitude: submission.longitude,
    creditName: submission.credit ? submission.creditName || submission.senderName : "",
    notes: [submission.kindNote ? `Տեսակը (ուղարկողի խոսքով)՝ ${submission.kindNote}` : "", submission.notes].filter(Boolean).join("\n\n"),
    clergy: submission.clergy, services: submission.services, accessibility: submission.accessibility, kind: submission.kind, region: submission.region,
    active: submission.active, liturgy: submission.liturgy, openHours: submission.openHours,
  });
  const photos: string[] = [];
  for (const fileId of submission.photos.slice(0, 12)) {
    // From the site's form: already in R2, moved under the place.
    if (fileId.startsWith("r2:submissions/")) {
      const object = await bucket.get(fileId.slice(3));
      if (!object) continue;
      const type = object.httpMetadata?.contentType ?? "image/jpeg";
      photos.push(await storePlaceFile(bucket, id, "photo", await object.arrayBuffer(), type));
      continue;
    }
    const file = await fetchTelegramFile(token, fileId);
    if (file) photos.push(await storePlaceFile(bucket, id, "photo", file.body, file.type));
  }
  let video = "";
  const firstVideo = submission.videos[0];
  if (firstVideo) {
    const file = await fetchTelegramFile(token, firstVideo);
    if (file) video = await storePlaceFile(bucket, id, "video", file.body, "video/mp4");
  }
  await setPlacePictures(db, id, { photos, ...(video ? { videoUrl: video } : {}) });
  await db.prepare("UPDATE place_submissions SET status = 'used', place_id = ?, handled_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(id, submissionId).run();
  await removeOriginals(bucket, submission.photos);
  return id;
}

/**
 * Ընթերցողի լրացումը արդեն քարտեզում եղած տեղի համար. լրացված դաշտերը փոխարինում են տեղի դաշտերին,
 * պատմությունը ավելանում է եղածին, նկարները ավելանում են տեղի նկարներին։ Ստուգված նշանը մնում է անջատված։
 */
export async function applySubmissionToPlace(db: D1Database, bucket: R2Bucket, token: string, submissionId: number) {
  const submission = (await listOpenSubmissions(db)).find((item) => item.id === submissionId);
  if (!submission?.placeId) return null;
  const place = await getPlace(db, submission.placeId);
  if (!place) return null;
  const pick = (fresh: string, old: string) => fresh.trim() ? fresh : old;
  const notes = submission.notes.trim();
  await updatePlace(db, place.id, {
    ...place,
    kind: isPlaceKind(submission.kind) ? submission.kind : place.kind,
    region: pick(submission.region, place.region),
    description: notes && !place.description.includes(notes) ? [place.description, notes].filter(Boolean).join("\n\n") : place.description,
    clergy: pick(submission.clergy, place.clergy), services: pick(submission.services, place.services), accessibility: pick(submission.accessibility, place.accessibility),
    active: pick(submission.active, place.active), liturgy: pick(submission.liturgy, place.liturgy), openHours: pick(submission.openHours, place.openHours),
    creditName: place.creditName || (submission.credit ? submission.creditName || submission.senderName : ""),
    verified: false,
  });
  const photos = [...place.photos];
  for (const fileId of submission.photos.slice(0, 12)) {
    if (fileId.startsWith("r2:submissions/")) {
      const object = await bucket.get(fileId.slice(3));
      if (!object) continue;
      photos.push(await storePlaceFile(bucket, place.id, "photo", await object.arrayBuffer(), object.httpMetadata?.contentType ?? "image/jpeg"));
      continue;
    }
    const file = await fetchTelegramFile(token, fileId);
    if (file) photos.push(await storePlaceFile(bucket, place.id, "photo", file.body, file.type));
  }
  if (photos.length !== place.photos.length) await setPlacePictures(db, place.id, { photos });
  await db.prepare("UPDATE place_submissions SET status = 'used', handled_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(submissionId).run();
  await removeOriginals(bucket, submission.photos);
  return place.id;
}

// Ինչ է անում այս ֆայլը. նկարը/տեսանյութը R2-ում պահելը, Telegram-ից ֆայլ բերելը, ընթերցողի լրացումից նոր տեղ
// ստեղծելը կամ եղած տեղը լրացնելը։ Կանչում է places.server.ts մուտքը (ադմինի էջերը)։
