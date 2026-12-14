import { Api, Logger, LogLevel, StringSession, TelegramClient } from "../telegram-client";
import { SharedOperationRegistry } from "../../../../shared/async-lifecycle";
import { groupedId, isMessage } from "./message";
import type { GramConfig } from "./text";

/** Ադապտերի ընդհանուր վիճակը՝ Telegram կապը և քեշերը, որ բոլոր մասերը կիսում են։ */
export type GramContext = ReturnType<typeof createGramContext>;

export function createGramContext(config: GramConfig) {
  const client = new TelegramClient(new StringSession(config.session), config.apiId, config.apiHash, {
    connectionRetries: 5,
    autoReconnect: true,
    baseLogger: new Logger(LogLevel.NONE),
  });
  client.setLogLevel(LogLevel.NONE);
  return {
    config,
    client,
    deleted: new Set<string>(),
    usernames: new Map<string, string | null>(),
    messageGroupCache: new Map<string, { expiresAt: number; messages: Api.Message[] }>(),
    messageGroupInflight: new Map<string, Promise<Api.Message[] | null>>(),
    searchHistoryCache: new Map<string, { expiresAt: number; messages: Api.Message[] }>(),
    searchHistoryOperations: new SharedOperationRegistry<string, Api.Message[]>(30_000),
    mediaSizeCache: new Map<string, { expiresAt: number; size: number }>(),
    mediaSizeOperations: new SharedOperationRegistry<string, number | null>(60_000),
  };
}

async function chatUsername(ctx: GramContext, chatId: string) {
  if (ctx.usernames.has(chatId)) return ctx.usernames.get(chatId) ?? null;
  const entity = await ctx.client.getEntity(chatId);
  const username = "username" in entity && typeof entity.username === "string" ? entity.username : null;
  ctx.usernames.set(chatId, username);
  return username;
}

export async function telegramUrl(ctx: GramContext, chatId: string, messageId: number) {
  const username = await chatUsername(ctx, chatId);
  return username
    ? `https://t.me/${username}/${messageId}`
    : `https://t.me/c/${chatId.replace(/^-100/u, "").replace(/^-/, "")}/${messageId}`;
}

async function uncachedAlbumMessages(ctx: GramContext, chatId: string, message: Api.Message) {
  const group = groupedId(message);
  if (!group) return [message];
  const ids = Array.from({ length: 41 }, (_, index) => message.id - 20 + index).filter((id) => id > 0);
  const nearby = await ctx.client.getMessages(chatId, { ids });
  return nearby.filter(isMessage).filter((candidate) => groupedId(candidate) === group).sort((left, right) => left.id - right.id);
}

function rememberMessageGroup(ctx: GramContext, chatId: string, messages: Api.Message[]) {
  const entry = { expiresAt: Date.now() + 15_000, messages };
  for (const message of messages) ctx.messageGroupCache.set(`${chatId}:${message.id}`, entry);
  while (ctx.messageGroupCache.size > 300) {
    const oldest = ctx.messageGroupCache.keys().next().value as string | undefined;
    if (!oldest) break;
    ctx.messageGroupCache.delete(oldest);
  }
}

export async function messageGroup(ctx: GramContext, chatId: string, messageId: number, seed?: Api.Message) {
  const key = `${chatId}:${messageId}`;
  const cached = ctx.messageGroupCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.messages;
  const existing = ctx.messageGroupInflight.get(key);
  if (existing) return existing;
  const pending = (async () => {
    const message = seed ?? (await ctx.client.getMessages(chatId, { ids: messageId })).find(isMessage);
    if (!message) return null;
    const messages = await uncachedAlbumMessages(ctx, chatId, message);
    rememberMessageGroup(ctx, chatId, messages);
    return messages;
  })().finally(() => ctx.messageGroupInflight.delete(key));
  ctx.messageGroupInflight.set(key, pending);
  return pending;
}

export async function recentSearchMessages(ctx: GramContext, chatId: string, signal: AbortSignal) {
  const cached = ctx.searchHistoryCache.get(chatId);
  if (cached && cached.expiresAt > Date.now()) return cached.messages;
  return ctx.searchHistoryOperations.run(`search-history:${chatId}`, signal, async (operationSignal) => {
    operationSignal.throwIfAborted();
    const messages = (await ctx.client.getMessages(chatId, { limit: 500 })).filter(isMessage);
    operationSignal.throwIfAborted();
    ctx.searchHistoryCache.set(chatId, { expiresAt: Date.now() + 30_000, messages });
    while (ctx.searchHistoryCache.size > 8) {
      const oldest = ctx.searchHistoryCache.keys().next().value as string | undefined;
      if (!oldest) break;
      ctx.searchHistoryCache.delete(oldest);
    }
    return messages;
  });
}

// Ինչ է անում այս ֆայլը. ադապտերի ընդհանուր վիճակը (Telegram կապ, քեշեր), խմբի username-ը/հղումը, ալբոմի հաղորդագրությունների և որոնման համար վերջին հաղորդագրությունների քեշը։ Կանչում են adapter.ts-ը, posts.ts-ը և media-stream.ts-ը։
