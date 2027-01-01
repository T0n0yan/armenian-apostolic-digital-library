import { Api } from "../telegram-client";
import { OWN_TITLES } from "../../../../shared/own-titles";
import { createMaterialId } from "../../../../shared/telegram-bridge-contract";
import { InvalidPaginationCursorError, type AdapterPage, type HistoryOptions, type TelegramPost } from "../adapter";
import { mapRichMessage } from "../rich-message";
import { messageGroup, recentSearchMessages, telegramUrl, type GramContext } from "./chat";
import { mediaFor, type MediaSource } from "./media";
import { contentTypeFor, groupedId, isMessage, locationFor, messageAuthor, pollFor, topicId } from "./message";
import { cleanText, cursorValue, encodeCursor, isoDate, mapFormattedText, normalizeSearch, searchableMessageText, type Cursor } from "./text";

async function toPost(ctx: GramContext, chatId: string, messages: Api.Message[], signal?: AbortSignal): Promise<TelegramPost> {
  const ordered = [...messages].sort((left, right) => left.id - right.id);
  const lead = ordered.find((message) => message.richMessage || message.message?.trim()) ?? ordered[0];
  if (lead.richMessage instanceof Api.RichMessage && lead.richMessage.part) {
    signal?.throwIfAborted();
    await lead.fetchRichMessage();
    signal?.throwIfAborted();
  }
  const messageId = ordered[0].id;
  signal?.throwIfAborted();
  const rich = lead.richMessage instanceof Api.RichMessage ? mapRichMessage(lead.richMessage) : null;
  const body = cleanText(rich?.plainText || lead.message || "");
  const poll = pollFor(lead);
  const location = locationFor(lead);
  const sources: MediaSource[] = rich?.mediaSources.length ? rich.mediaSources : ordered;
  const media = sources.map((source, index) => mediaFor(source, index, body || `Telegram media #${messageId}`))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const unsupportedType = !rich && !poll && !location && lead.media && media.length === 0 ? "unknown-attachment" : null;
  const titleSource = body || poll?.question.text || location?.title || media[0]?.title || media[0]?.fileName
    || (unsupportedType ? "Չաջակցվող Telegram նյութ" : `Telegram նյութ #${messageId}`);
  const title = OWN_TITLES[createMaterialId(chatId, messageId)]?.title ?? Array.from(titleSource.split("\n").map((line) => line.trim()).find(Boolean) ?? titleSource).slice(0, 240).join("");
  const deleted = ctx.deleted.has(`${chatId}:${messageId}`) || ctx.deleted.has(`*:${messageId}`);
  const formatted = mapFormattedText(lead.message ?? "", lead.entities);
  const resolvedTopicId = ordered.map(topicId).find((value): value is number => value !== null) ?? null;
  const draft = {
    id: createMaterialId(chatId, messageId),
    chatId,
    messageId,
    constituentMessageIds: ordered.map((message) => message.id),
    topicId: resolvedTopicId,
    forumTopicId: resolvedTopicId,
    mediaGroupId: groupedId(ordered[0]),
    title,
    telegramUrl: await telegramUrl(ctx, chatId, messageId),
    contentText: body,
    captionText: media.length ? body : "",
    formattedText: formatted,
    formattedCaption: media.length ? formatted : { text: "", entities: [] },
    richContent: rich?.content ?? null,
    poll,
    location,
    unsupportedType,
    tags: [...new Set([...body.matchAll(/#[\p{L}\p{N}_]+/gu)].map((match) => match[0].slice(1)))].slice(0, 30),
    publishedAt: isoDate(ordered[0].date),
    editedAt: ordered.map((message) => isoDate(message.editDate)).filter((value): value is string => Boolean(value)).sort().at(-1) ?? null,
    dateValue: isoDate(ordered[0].date)?.slice(0, 10) ?? null,
    numberValue: null,
    media,
    deleted,
    ...messageAuthor(chatId, ordered[0]),
  } satisfies Omit<TelegramPost, "contentType">;
  return { ...draft, contentType: contentTypeFor(draft) };
}

async function hydratePage(
  ctx: GramContext,
  options: HistoryOptions,
  cursor: Cursor,
  candidates: Array<{ chatId: string; message: Api.Message }>,
  mayHaveMore: boolean,
): Promise<AdapterPage> {
  candidates.sort((left, right) => (right.message.date ?? 0) - (left.message.date ?? 0) || right.message.id - left.message.id);
  const groups = new Map<string, { chatId: string; messages: Api.Message[] }>();
  let hasUnselectedGroup = false;
  for (const candidate of candidates) {
    const key = `${candidate.chatId}:${groupedId(candidate.message) ?? `message-${candidate.message.id}`}`;
    const existing = groups.get(key);
    if (existing) existing.messages.push(candidate.message);
    else if (groups.size < options.limit) groups.set(key, { chatId: candidate.chatId, messages: [candidate.message] });
    else hasUnselectedGroup = true;
  }
  const hydratedGroups = await Promise.all([...groups.values()].map(async ({ chatId, messages }) => ({
    chatId,
    messages: groupedId(messages[0])
      ? await messageGroup(ctx, chatId, messages[0].id, messages[0]) ?? messages
      : messages,
  })));
  for (const { chatId, messages } of hydratedGroups) {
    const key = options.topicId ? `${chatId}:${options.topicId}` : chatId;
    const oldestMessageId = Math.min(...messages.map((message) => message.id));
    cursor.offsets[key] = Math.min(cursor.offsets[key] ?? Number.MAX_SAFE_INTEGER, oldestMessageId);
  }
  const posts = await Promise.all(hydratedGroups.map(({ chatId, messages }) => toPost(ctx, chatId, messages, options.signal)));
  posts.sort((left, right) => (right.publishedAt ?? "").localeCompare(left.publishedAt ?? "") || right.messageId - left.messageId);
  const nextCursor = mayHaveMore || hasUnselectedGroup ? encodeCursor(cursor) : null;
  return { posts, nextCursor };
}

export async function page(ctx: GramContext, options: HistoryOptions, search?: string): Promise<AdapterPage> {
  const cursor = cursorValue(options.cursor, options);
  const candidates: Array<{ chatId: string; message: Api.Message }> = [];
  let mayHaveMore = false;
  const chatIds = options.chatId ? [options.chatId] : ctx.config.allowedChatIds;
  if (options.chatId && !ctx.config.allowedChatIds.includes(options.chatId)) throw new InvalidPaginationCursorError();
  const allowedCursorKeys = new Set(chatIds.map((chatId) => options.topicId ? `${chatId}:${options.topicId}` : chatId));
  if (Object.keys(cursor.offsets).some((key) => !allowedCursorKeys.has(key))) throw new InvalidPaginationCursorError();
  for (const chatId of chatIds) {
    options.signal.throwIfAborted();
    const key = options.topicId ? `${chatId}:${options.topicId}` : chatId;
    const requestLimit = options.topicId ? Math.min(100, Math.max(options.limit * 2, options.limit + 10)) : options.limit;
    const messages = await ctx.client.getMessages(chatId, {
      limit: requestLimit,
      offsetId: cursor.offsets[key] ?? 0,
      ...(options.topicId ? { replyTo: options.topicId } : {}),
      ...(search ? { search } : {}),
    });
    const valid = messages.filter(isMessage);
    mayHaveMore ||= valid.length >= requestLimit;
    candidates.push(...valid.map((message) => ({ chatId, message })));
  }
  return hydratePage(ctx, options, cursor, candidates, mayHaveMore);
}

export async function getPost(ctx: GramContext, chatId: string, messageId: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const messages = await messageGroup(ctx, chatId, messageId);
  if (!messages) return null;
  return toPost(ctx, chatId, messages, signal);
}

export async function searchPosts(ctx: GramContext, options: HistoryOptions) {
  const native = await page(ctx, options, options.query);
  if (native.posts.length > 0) return native;

  const needle = normalizeSearch(options.query ?? "");
  if (Array.from(needle).length < 2) return native;
  const cursor = cursorValue(options.cursor, options);
  const candidates: Array<{ chatId: string; message: Api.Message }> = [];
  const chatIds = options.chatId ? [options.chatId] : ctx.config.allowedChatIds;
  let totalMatches = 0;
  for (const chatId of chatIds) {
    const key = options.topicId ? `${chatId}:${options.topicId}` : chatId;
    const offset = cursor.offsets[key] ?? Number.MAX_SAFE_INTEGER;
    const recent = await recentSearchMessages(ctx, chatId, options.signal);
    const matches = recent.filter((message) =>
      message.id < offset &&
      (!options.topicId || (topicId(message) ?? 1) === options.topicId) &&
      searchableMessageText(message).includes(needle),
    );
    totalMatches += matches.length;
    candidates.push(...matches.map((message) => ({ chatId, message })));
  }
  return hydratePage(ctx, options, cursor, candidates, totalMatches > options.limit);
}

// Ինչ է անում այս ֆայլը. Telegram հաղորդագրությունները դարձնում է նյութեր (TelegramPost), կազմում է պատմության և որոնման էջերը կուրսորով, տալիս է մեկ նյութ։ Կանչում է adapter.ts-ը։
