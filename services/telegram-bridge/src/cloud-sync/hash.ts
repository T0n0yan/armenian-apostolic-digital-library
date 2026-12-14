/** Գրառման բովանդակության hash-ը, R2-ի ֆայլի բանալին և սխալի կարճ կոդը։ */

import type { BridgeMedia } from "../../../../shared/telegram-bridge-contract";
import type { TelegramPost } from "../adapter";
import type { SyncMaterial } from "./types";

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => [key, stable(item)]));
  }
  return value;
}

export async function telegramMaterialContentHash(post: TelegramPost, legacy = false) {
  const payload = JSON.stringify(stable({
    ...post,
    searchMatch: undefined,
    // Author fields arrived after the first import; keep them out so existing hashes (and the
    // immutable R2 keys derived from them) stay valid.
    authorId: undefined,
    authorName: undefined,
    media: post.media.map(({ hasThumbnail: _hasThumbnail, ...media }) => legacy ? { ...media, sourceFileId: undefined } : media),
  }));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function safeExtension(media: BridgeMedia) {
  const byMime: Record<string, string> = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "video/mp4": "mp4", "audio/mpeg": "mp3", "audio/ogg": "ogg",
    "application/pdf": "pdf",
  };
  const named = media.fileName?.match(/\.([a-zA-Z0-9]{1,8})$/u)?.[1]?.toLowerCase();
  return (named && /^[a-z0-9]+$/u.test(named) ? named : null) ?? byMime[media.mimeType ?? ""] ?? "bin";
}

export function cloudMediaObjectKey(
  material: Pick<SyncMaterial, "post" | "contentHash">,
  media: BridgeMedia,
  thumbnail = false,
) {
  const version = media.sourceFileId && /^(document|photo)-[0-9]+$/u.test(media.sourceFileId) ? `file-${media.sourceFileId}` : material.contentHash;
  return `v1/${material.post.chatId}/${material.post.messageId}/${version}/${media.index}/${thumbnail ? "thumbnail.jpg" : `original.${safeExtension(media)}`}`;
}

export function failureCode(error: unknown) {
  if (error instanceof DOMException && error.name === "AbortError") return "aborted";
  if (error instanceof Error) {
    const value = /^[a-z][a-z0-9_-]{0,63}$/iu.test(error.message) ? error.message : error.name;
    if (/^[a-z][a-z0-9_-]{0,63}$/iu.test(value)) {
      return value.replace(/([a-z0-9])([A-Z])/gu, "$1-$2").toLowerCase();
    }
  }
  return "sync-failed";
}

// Ինչ է անում այս ֆայլը. հաշվում է գրառման կայուն SHA-256 hash-ը, R2-ի անփոփոխ բանալին (`v1/…`) և սխալի կոդը (`media-unavailable`…)։
// Կանչում են `post.ts`-ը և `cloud-sync.ts` մուտքի միջոցով `wrangler-cloud-target.ts`-ը և թեստերը։
