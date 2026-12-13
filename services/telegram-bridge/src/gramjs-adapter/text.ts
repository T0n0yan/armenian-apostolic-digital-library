import { Api, Rich } from "../telegram-client";
import type { BridgeFormattedText, BridgeTextEntity } from "../../../../shared/telegram-bridge-contract";
import { InvalidPaginationCursorError, type HistoryOptions } from "../adapter";

export type GramConfig = {
  apiId: number;
  apiHash: string;
  session: string;
  allowedChatIds: string[];
};

export type Cursor = { version: 1; scope: string; offsets: Record<string, number> };

function cursorScope(options: HistoryOptions) {
  return JSON.stringify({ chatId: options.chatId ?? null, topicId: options.topicId ?? null, query: normalizeSearch(options.query ?? "") });
}

export function cursorValue(value: string | null, options: HistoryOptions): Cursor {
  const scope = cursorScope(options);
  if (!value) return { version: 1, scope, offsets: {} };
  if (value.length > 2_000) throw new InvalidPaginationCursorError();
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<Cursor>;
    if (parsed.version !== 1 || parsed.scope !== scope || !parsed.offsets || typeof parsed.offsets !== "object") {
      throw new InvalidPaginationCursorError();
    }
    for (const [key, offset] of Object.entries(parsed.offsets)) {
      if (!key || !Number.isSafeInteger(offset) || offset <= 0) throw new InvalidPaginationCursorError();
    }
    return parsed as Cursor;
  } catch (error) {
    if (error instanceof InvalidPaginationCursorError) throw error;
    throw new InvalidPaginationCursorError();
  }
}

export function encodeCursor(cursor: Cursor) {
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export function isoDate(value: number | undefined) {
  return value ? new Date(value * 1_000).toISOString() : null;
}

export function fileSize(value: number | bigInt.BigInteger | undefined) {
  if (typeof value === "number") return value;
  return value ? Number(value.toString()) : null;
}

export function cleanText(value: string) {
  return value.normalize("NFC").trim();
}

export function normalizeSearch(value: string) {
  return value
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/gu, "")
    .replace(/[՚-՟։֍֎.,!?;:()[\]{}"'«»—–-]+/gu, " ")
    .replace(/\s+/gu, " ")
    .toLocaleLowerCase("hy-AM")
    .replace(/եւ/gu, "և")
    .trim();
}

export function searchableMessageText(message: Api.Message) {
  const pollQuestion = message.media instanceof Api.MessageMediaPoll
    ? message.media.poll.question.text
    : "";
  const richText = message.richMessage instanceof Api.RichMessage ? Rich.toPlainText(message.richMessage) : "";
  return normalizeSearch(`${message.message ?? ""} ${richText} ${pollQuestion}`);
}

function safeLink(value: string) {
  const candidate = value.trim();
  if (!candidate) return null;
  const withProtocol = /^[a-z][a-z0-9+.-]*:/iu.test(candidate) ? candidate : `https://${candidate}`;
  try {
    const url = new URL(withProtocol);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

export function mapFormattedText(text: string, entities: Api.TypeMessageEntity[] | undefined): BridgeFormattedText {
  // Telegram entity offsets are UTF-16 code-unit offsets into the original
  // string. Preserve that exact string here; normalization or trimming would
  // shift offsets for combining characters and leading whitespace.
  const normalized = text;
  const output: BridgeTextEntity[] = [];
  for (const entity of entities ?? []) {
    const offset = Number(entity.offset);
    const length = Number(entity.length);
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length <= 0 || offset + length > normalized.length) continue;
    let type: BridgeTextEntity["type"] | null = null;
    let url: string | null = null;
    if (entity instanceof Api.MessageEntityBold) type = "bold";
    else if (entity instanceof Api.MessageEntityItalic) type = "italic";
    else if (entity instanceof Api.MessageEntityUnderline) type = "underline";
    else if (entity instanceof Api.MessageEntityStrike) type = "strikethrough";
    else if (entity instanceof Api.MessageEntityCode) type = "code";
    else if (entity instanceof Api.MessageEntitySpoiler) type = "spoiler";
    else if (entity instanceof Api.MessageEntityPre) type = "pre";
    else if (entity instanceof Api.MessageEntityBlockquote) type = entity.collapsed ? "expandable-blockquote" : "blockquote";
    else if (entity instanceof Api.MessageEntityTextUrl) { type = "link"; url = safeLink(entity.url); }
    else if (entity instanceof Api.MessageEntityUrl) { type = "link"; url = safeLink(normalized.slice(offset, offset + length)); }
    else if (entity instanceof Api.MessageEntityEmail) { type = "link"; url = safeLink(`mailto:${normalized.slice(offset, offset + length)}`); }
    else if (entity instanceof Api.MessageEntityPhone) { type = "link"; url = safeLink(`tel:${normalized.slice(offset, offset + length)}`); }
    else if (entity instanceof Api.MessageEntityMention) { type = "link"; url = safeLink(`https://t.me/${normalized.slice(offset + 1, offset + length)}`); }
    else if (entity instanceof Api.MessageEntityMentionName || entity instanceof Api.InputMessageEntityMentionName) type = "mention";
    else if (entity instanceof Api.MessageEntityHashtag) type = "hashtag";
    else if (entity instanceof Api.MessageEntityCashtag) type = "cashtag";
    else if (entity instanceof Api.MessageEntityBotCommand) type = "bot-command";
    else if (entity instanceof Api.MessageEntityCustomEmoji) type = "custom-emoji";
    if (type && (type !== "link" || url)) output.push({
      type,
      offset,
      length,
      url,
      ...(entity instanceof Api.MessageEntityPre ? { language: entity.language || null } : {}),
      ...(entity instanceof Api.MessageEntityCustomEmoji ? { customEmojiId: entity.documentId.toString() } : {}),
    });
  }
  return { text: normalized, entities: output };
}

// Ինչ է անում այս ֆայլը. կուրսորի կոդավորում, ամսաթիվ/չափ, տեքստի մաքրում և որոնման նորմալացում, Telegram-ի ֆորմատավորված տեքստը (entities)՝ մեր ձևաչափով։ Կանչում են posts.ts-ը, media.ts-ը, message.ts-ը և թեստերը։
