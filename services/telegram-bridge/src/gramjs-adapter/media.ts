import { Api } from "../telegram-client";
import type { MediaDescriptor, TelegramPost } from "../adapter";
import type { RichMediaSource } from "../rich-message";
import { cleanText, fileSize } from "./text";

export type MediaSource = Api.Message | RichMediaSource;

function sourcePhoto(source: MediaSource) {
  return source instanceof Api.Photo ? source : source instanceof Api.Message && source.photo instanceof Api.Photo ? source.photo : null;
}

function sourceDocument(source: MediaSource) {
  return source instanceof Api.Document ? source : source instanceof Api.Message && source.document instanceof Api.Document ? source.document : null;
}

function audioAttribute(source: MediaSource) {
  const document = sourceDocument(source);
  if (!(document instanceof Api.Document)) return null;
  return document.attributes.find((attribute): attribute is Api.DocumentAttributeAudio => attribute instanceof Api.DocumentAttributeAudio) ?? null;
}

function videoAttribute(source: MediaSource) {
  const document = sourceDocument(source);
  if (!(document instanceof Api.Document)) return null;
  return document.attributes.find((attribute): attribute is Api.DocumentAttributeVideo => attribute instanceof Api.DocumentAttributeVideo) ?? null;
}

function fileNameAttribute(source: MediaSource) {
  const document = sourceDocument(source);
  if (!(document instanceof Api.Document)) return null;
  return document.attributes.find((attribute): attribute is Api.DocumentAttributeFilename => attribute instanceof Api.DocumentAttributeFilename) ?? null;
}

function photoMetadata(source: MediaSource) {
  const photo = sourcePhoto(source);
  if (!(photo instanceof Api.Photo)) return null;
  const sizes = photo.sizes.flatMap((size) => {
    if (size instanceof Api.PhotoSize) return [{ width: size.w, height: size.h, size: size.size }];
    if (size instanceof Api.PhotoSizeProgressive) return [{ width: size.w, height: size.h, size: Math.max(...size.sizes) }];
    return [];
  });
  return sizes.sort((left, right) => right.width * right.height - left.width * left.height)[0] ?? null;
}

function hasThumbnail(source: MediaSource) {
  const photo = sourcePhoto(source);
  if (photo instanceof Api.Photo && photo.sizes.some((thumb) =>
    thumb instanceof Api.PhotoSize || thumb instanceof Api.PhotoSizeProgressive,
  )) return true;
  const document = sourceDocument(source);
  return document instanceof Api.Document && (document.thumbs ?? []).some((thumb) =>
    thumb instanceof Api.PhotoSize || thumb instanceof Api.PhotoSizeProgressive,
  );
}

function kindFor(source: MediaSource): MediaDescriptor["kind"] | null {
  if (sourcePhoto(source)) return "photo";
  const audio = audioAttribute(source);
  if (audio?.voice) return "voice";
  if (audio) return "audio";
  const video = videoAttribute(source);
  if (video) return "video";
  const document = sourceDocument(source);
  if (document) {
    if (document.mimeType === "image/gif") return "animation";
    return "document";
  }
  return null;
}

export function mediaFor(source: MediaSource, index: number, title: string) {
  const kind = kindFor(source);
  if (!kind) return null;
  const audio = audioAttribute(source);
  const video = videoAttribute(source);
  const document = sourceDocument(source);
  const photo = photoMetadata(source);
  return {
    index,
    kind,
    sourceFileId: document ? `document-${document.id}` : sourcePhoto(source) ? `photo-${sourcePhoto(source)!.id}` : null,
    mimeType: document?.mimeType ?? (photo ? "image/jpeg" : null),
    fileName: fileNameAttribute(source)?.fileName ?? null,
    sizeBytes: fileSize(document?.size) ?? photo?.size ?? null,
    width: video?.w ?? photo?.width ?? null,
    height: video?.h ?? photo?.height ?? null,
    duration: video?.duration ?? audio?.duration ?? null,
    title: audio?.title ?? null,
    performer: audio?.performer?.trim() || null,
    waveform: audio?.waveform ? Buffer.from(audio.waveform).toString("base64url") : null,
    hasThumbnail: hasThumbnail(source),
    altText: title,
  } satisfies TelegramPost["media"][number];
}

type TelegramThumbnail = { thumb: Api.TypePhotoSize; size: number; width: number | null; height: number | null };

export function thumbnailFor(source: MediaSource): TelegramThumbnail | null {
  const candidates: TelegramThumbnail[] = [];
  const photo = sourcePhoto(source);
  const document = sourceDocument(source);
  const thumbs = photo instanceof Api.Photo
    ? photo.sizes
    : document instanceof Api.Document
      ? document.thumbs ?? []
      : [];
  for (const thumb of thumbs) {
    if (thumb instanceof Api.PhotoSize) candidates.push({ thumb, size: thumb.size, width: thumb.w, height: thumb.h });
    else if (thumb instanceof Api.PhotoSizeProgressive) candidates.push({ thumb, size: Math.max(...thumb.sizes), width: thumb.w, height: thumb.h });
  }
  const useful = candidates.filter((candidate) =>
    Math.max(candidate.width ?? 0, candidate.height ?? 0) <= 640,
  );
  return (useful.length ? useful : candidates)
    .sort((left, right) => (right.width ?? 0) * (right.height ?? 0) - (left.width ?? 0) * (left.height ?? 0))[0] ?? null;
}

export function inputLocation(source: MediaSource, thumbnail = false) {
  const photo = sourcePhoto(source);
  const document = sourceDocument(source);
  const selected = thumbnail ? thumbnailFor(source)?.thumb : null;
  const thumbSize = selected && "type" in selected ? selected.type : "";
  if (photo) {
    const largest = photo.sizes.flatMap((size) => "type" in size ? [size.type] : []).at(-1) ?? "";
    return {
      location: new Api.InputPhotoFileLocation({
        id: photo.id,
        accessHash: photo.accessHash,
        fileReference: photo.fileReference,
        thumbSize: thumbnail ? thumbSize : largest,
      }),
      dcId: photo.dcId,
    };
  }
  if (document) return {
    location: new Api.InputDocumentFileLocation({
      id: document.id,
      accessHash: document.accessHash,
      fileReference: document.fileReference,
      thumbSize: thumbnail ? thumbSize : "",
    }),
    dcId: document.dcId,
  };
  return null;
}

// Ինչ է անում այս ֆայլը. Telegram հաղորդագրության կամ rich-message-ի մեդիան (լուսանկար, վիդեո, աուդիո, ֆայլ) նկարագրում է, գտնում է մանրապատկերը և ներբեռնման տեղը։ Կանչում են posts.ts-ը և media-stream.ts-ը։
