import bigInt from "big-integer";

export const TELEGRAM_DOWNLOAD_CHUNK_SIZE = 512 * 1024;
const UNKNOWN_MEDIA_SIZE_PROBE_LIMIT = 64 * 1024 * 1024;

export const MAX_FLOOD_RETRIES = 20;
export const MAX_FLOOD_WAIT_SECONDS = 120;

/** Telegram-ի FLOOD_WAIT_N սխալից վերադարձնում է N-ը, այլապես՝ null։ */
export function floodWaitSeconds(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const value = error as { errorMessage?: unknown; seconds?: unknown; code?: unknown };
  const message = typeof value.errorMessage === "string" ? value.errorMessage : "";
  if (!message.startsWith("FLOOD_WAIT") && !message.startsWith("FLOOD_PREMIUM_WAIT")) return null;
  const seconds = typeof value.seconds === "number" ? value.seconds : Number(message.match(/(\d+)$/u)?.[1]);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

export function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = setTimeout(() => { signal.removeEventListener("abort", stop); resolve(); }, ms);
    const stop = () => { clearTimeout(timer); reject(signal.reason); };
    signal.addEventListener("abort", stop, { once: true });
  });
}

export function teleprotoDownloadParameters(start: number, end: number, dcId?: number) {
  const alignedOffset = Math.floor(start / TELEGRAM_DOWNLOAD_CHUNK_SIZE) * TELEGRAM_DOWNLOAD_CHUNK_SIZE;
  return {
    offset: bigInt(alignedOffset),
    requestSize: TELEGRAM_DOWNLOAD_CHUNK_SIZE,
    // Teleproto's iterator limit is bytes, not the archived GramJS chunk count.
    limit: end - alignedOffset + 1,
    leadingBytesToSkip: start - alignedOffset,
    ...(dcId ? { dcId } : {}),
  };
}

export async function probeUnknownMediaSize(
  readChunk: (offset: number) => Promise<number>,
  chunkSize = TELEGRAM_DOWNLOAD_CHUNK_SIZE,
  maximumSize = UNKNOWN_MEDIA_SIZE_PROBE_LIMIT,
) {
  const maximumChunk = Math.ceil(maximumSize / chunkSize);
  const first = await readChunk(0);
  if (first < chunkSize) return first;

  let lowerFullChunk = 0;
  let upperTerminalChunk = 1;
  while (upperTerminalChunk <= maximumChunk) {
    const bytes = await readChunk(upperTerminalChunk * chunkSize);
    if (bytes < chunkSize) {
      if (bytes > 0) return upperTerminalChunk * chunkSize + bytes;
      break;
    }
    lowerFullChunk = upperTerminalChunk;
    upperTerminalChunk *= 2;
  }
  if (upperTerminalChunk > maximumChunk) return null;

  while (upperTerminalChunk - lowerFullChunk > 1) {
    const candidate = Math.floor((lowerFullChunk + upperTerminalChunk) / 2);
    const bytes = await readChunk(candidate * chunkSize);
    if (bytes === chunkSize) lowerFullChunk = candidate;
    else upperTerminalChunk = candidate;
  }
  const tail = await readChunk(upperTerminalChunk * chunkSize);
  return tail > 0 ? upperTerminalChunk * chunkSize + tail : (lowerFullChunk + 1) * chunkSize;
}

// Ինչ է անում այս ֆայլը. Telegram-ից ներբեռնման կանոնները՝ կտորի չափ, FLOOD_WAIT-ի սպասում, անհայտ ֆայլի չափի որոշում։ Կանչում է media-stream.ts-ը և թեստերը։
