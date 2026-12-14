import bigInt from "big-integer";
import { Api } from "../telegram-client";
import type { MediaRequest } from "../adapter";
import { mapRichMessage } from "../rich-message";
import { messageGroup, type GramContext } from "./chat";
import { MAX_FLOOD_RETRIES, MAX_FLOOD_WAIT_SECONDS, TELEGRAM_DOWNLOAD_CHUNK_SIZE, floodWaitSeconds, probeUnknownMediaSize, sleep, teleprotoDownloadParameters } from "./download";
import { inputLocation, mediaFor, thumbnailFor, type MediaSource } from "./media";

async function mediaSource(ctx: GramContext, chatId: string, messageId: number, mediaIndex: number, signal: AbortSignal): Promise<MediaSource | null> {
  const messages = await messageGroup(ctx, chatId, messageId);
  if (!messages) return null;
  const lead = messages.find((message) => message.richMessage instanceof Api.RichMessage);
  if (lead?.richMessage instanceof Api.RichMessage) {
    if (lead.richMessage.part) {
      signal.throwIfAborted();
      await lead.fetchRichMessage();
      signal.throwIfAborted();
    }
    return mapRichMessage(lead.richMessage).mediaSources[mediaIndex] ?? null;
  }
  return messages[mediaIndex] ?? null;
}

async function readMediaProbeChunk(
  ctx: GramContext,
  resolved: NonNullable<ReturnType<typeof inputLocation>>,
  offset: number,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const iterator = ctx.client.iterDownload(resolved.location, {
    offset: bigInt(offset),
    requestSize: TELEGRAM_DOWNLOAD_CHUNK_SIZE,
    limit: TELEGRAM_DOWNLOAD_CHUNK_SIZE,
    ...(resolved.dcId ? { dcId: resolved.dcId } : {}),
    signal,
  });
  try {
    const chunk = await iterator.next();
    return chunk.done ? 0 : chunk.value.length;
  } finally {
    await iterator.return(undefined);
  }
}

async function mediaSize(
  ctx: GramContext,
  cacheKey: string,
  resolved: NonNullable<ReturnType<typeof inputLocation>>,
  signal: AbortSignal,
) {
  const cached = ctx.mediaSizeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.size;
  return ctx.mediaSizeOperations.run(`media-size:${cacheKey}`, signal, async (operationSignal) => {
    const size = await probeUnknownMediaSize((offset) => readMediaProbeChunk(ctx, resolved, offset, operationSignal));
    operationSignal.throwIfAborted();
    if (size && size > 0) {
      ctx.mediaSizeCache.set(cacheKey, { expiresAt: Date.now() + 5 * 60_000, size });
      while (ctx.mediaSizeCache.size > 500) {
        const oldest = ctx.mediaSizeCache.keys().next().value as string | undefined;
        if (!oldest) break;
        ctx.mediaSizeCache.delete(oldest);
      }
    }
    return size;
  });
}

export async function getMediaDescriptor(ctx: GramContext, chatId: string, messageId: number, mediaIndex: number, signal: AbortSignal, thumbnail = false) {
  signal.throwIfAborted();
  const source = await mediaSource(ctx, chatId, messageId, mediaIndex, signal);
  if (!source) return null;
  const asset = mediaFor(source, mediaIndex, source instanceof Api.Message ? source.message || `Telegram media #${messageId}` : `Telegram media #${messageId}`);
  if (!asset) return null;
  const resolved = inputLocation(source, thumbnail);
  const resolveSize = async (declaredSize: number | null) => declaredSize && declaredSize > 0
    ? declaredSize
    : resolved
      ? await mediaSize(ctx, `${chatId}:${messageId}:${mediaIndex}:${thumbnail ? "thumbnail" : "original"}`, resolved, signal)
      : null;
  if (!thumbnail) return { ...asset, sizeBytes: await resolveSize(asset.sizeBytes), chatId, messageId };
  const thumb = thumbnailFor(source);
  return thumb ? {
    ...asset,
    mimeType: "image/jpeg",
    fileName: `${asset.fileName ?? `telegram-${messageId}`}-thumbnail.jpg`,
    sizeBytes: await resolveSize(thumb.size),
    width: thumb.width,
    height: thumb.height,
    duration: null,
    title: null,
    performer: null,
    waveform: null,
    hasThumbnail: false,
    chatId,
    messageId,
    thumbnail: true,
  } : null;
}

export async function* streamMedia(ctx: GramContext, { chatId, messageId, mediaIndex, start, end, thumbnail, signal }: MediaRequest) {
  const source = await mediaSource(ctx, chatId, messageId, mediaIndex, signal);
  if (!source || (thumbnail && !thumbnailFor(source))) return;
  const resolved = inputLocation(source, Boolean(thumbnail));
  if (!resolved) return;
  let position = start;
  let floodRetries = 0;
  // Telegram-ը մեծ ֆայլի ժամանակ կարող է ասել «սպասիր N վրկ» (FLOOD_WAIT)։
  // Սպասում ենք և շարունակում նույն տեղից, ոչ թե ամբողջ sync-ը կանգնեցնում։
  while (position <= end) {
    const plan = teleprotoDownloadParameters(position, end, resolved.dcId);
    const { leadingBytesToSkip, ...downloadParameters } = plan;
    const iterator = ctx.client.iterDownload(resolved.location, {
      ...downloadParameters,
      signal,
    });
    let skip = leadingBytesToSkip;
    try {
      for await (const chunk of iterator) {
        signal.throwIfAborted();
        if (position > end) break;
        if (skip >= chunk.length) {
          skip -= chunk.length;
          continue;
        }
        const available = skip > 0 ? chunk.subarray(skip) : chunk;
        skip = 0;
        const remaining = end - position + 1;
        const output = available.length > remaining ? available.subarray(0, remaining) : available;
        position += output.length;
        yield new Uint8Array(output.buffer, output.byteOffset, output.byteLength);
      }
      if (position <= end && !signal.aborted) throw new Error("Telegram media stream ended before the requested range was complete.");
    } catch (error) {
      const wait = floodWaitSeconds(error);
      if (wait === null || signal.aborted || floodRetries >= MAX_FLOOD_RETRIES || wait > MAX_FLOOD_WAIT_SECONDS) throw error;
      floodRetries += 1;
      await sleep((wait + 1) * 1000, signal);
    } finally {
      await iterator.return(undefined);
    }
  }
}

// Ինչ է անում այս ֆայլը. մեդիայի նկարագիրը (չափ, մանրապատկեր) և ֆայլի հոսքը Telegram-ից՝ պահանջված բայթերի միջակայքով, FLOOD_WAIT-ի դեպքում սպասելով։ Կանչում է adapter.ts-ը։
