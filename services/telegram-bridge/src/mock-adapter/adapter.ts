/** Կեղծ Telegram adapter. թեմաներ, պատմություն, որոնում, ֆայլերի հոսք՝ առանց իրական Telegram-ի։ */

import { createTopicCategoryId, createTopicSlug, type BridgeCategory } from "../../../../shared/telegram-bridge-contract";
import type { AdapterPage, HistoryOptions, MediaRequest, TelegramAdapter } from "../adapter";
import { nextCursor, normalize, readCursor } from "./cursor";
import { CHAT_ID, MOCK_TELEGRAM_POSTS } from "./fixtures";

export class MockTelegramAdapter implements TelegramAdapter {
  readonly stats = { abortedStreams: 0, completedStreams: 0 };

  async connect() {}
  async close() {}

  async listTopics(): Promise<BridgeCategory[]> {
    const namedTopics = [
      [700, "Աղոթքներ"],
      [701, "Սրբերի կյանք"],
      [702, "Ավետարանի ուսուցում"],
      [703, "Սաղմոսներ"],
      [704, "Հարցեր Աստվածաշնչից"],
      [705, "Օրվա ընթերցանություն"],
    ] as const;
    return [
      {
        id: createTopicCategoryId(CHAT_ID, 1),
        slug: createTopicSlug(CHAT_ID, 1),
        name: "General",
        defaultSort: "date-desc",
        materialCount: 0,
        messageCount: 0,
        chatId: CHAT_ID,
        topicId: 1,
        status: "open",
        iconColor: 0x6f7780,
        iconEmojiId: null,
        isGeneral: true,
      },
      ...namedTopics.map(([topicId, name]) => ({
        id: createTopicCategoryId(CHAT_ID, topicId),
        slug: createTopicSlug(CHAT_ID, topicId),
        name,
        defaultSort: "date-desc" as const,
        materialCount: topicId === 700 ? MOCK_TELEGRAM_POSTS.filter((item) => !item.deleted).length : 0,
        messageCount: topicId === 700 ? MOCK_TELEGRAM_POSTS.length : 0,
        chatId: CHAT_ID,
        topicId,
        status: "open" as const,
        iconColor: 0x6fb9f0,
        iconEmojiId: null,
        isGeneral: false,
      })),
    ];
  }

  async listHistory(options: HistoryOptions): Promise<AdapterPage> {
    const { cursor, limit, chatId, topicId, signal } = options;
    signal.throwIfAborted();
    const available = MOCK_TELEGRAM_POSTS.filter((item) =>
      !item.deleted &&
      (!chatId || item.chatId === chatId) &&
      (!topicId || (item.topicId ?? item.forumTopicId ?? 1) === topicId),
    );
    const offset = readCursor(cursor, options, available);
    const posts = available.slice(offset, offset + limit);
    return { posts, nextCursor: nextCursor(posts, offset + posts.length, available.length, options) };
  }

  async search(options: HistoryOptions): Promise<AdapterPage> {
    const { cursor, limit, query = "", chatId, topicId, signal } = options;
    signal.throwIfAborted();
    const needle = normalize(query);
    const available = MOCK_TELEGRAM_POSTS.filter((item) =>
      !item.deleted &&
      (!chatId || item.chatId === chatId) &&
      (!topicId || (item.topicId ?? item.forumTopicId ?? 1) === topicId) &&
      normalize(`${item.title} ${item.contentText} ${item.captionText} ${item.tags.join(" ")}`).includes(needle),
    );
    const offset = readCursor(cursor, options, available);
    const posts = available.slice(offset, offset + limit);
    return { posts, nextCursor: nextCursor(posts, offset + posts.length, available.length, options) };
  }

  async getPost(chatId: string, messageId: number, signal: AbortSignal) {
    signal.throwIfAborted();
    return MOCK_TELEGRAM_POSTS.find((item) => item.chatId === chatId && item.constituentMessageIds.includes(messageId)) ?? null;
  }

  async getMediaDescriptor(chatId: string, messageId: number, mediaIndex: number, signal: AbortSignal, thumbnail = false) {
    const post = await this.getPost(chatId, messageId, signal);
    const asset = post?.media[mediaIndex];
    if (!asset || (thumbnail && !asset.hasThumbnail)) return null;
    return asset ? {
      ...asset,
      ...(thumbnail ? { mimeType: "image/jpeg", sizeBytes: 4_096, width: 320, height: 180, duration: null, hasThumbnail: false } : {}),
      chatId,
      messageId,
      thumbnail,
    } : null;
  }

  async *streamMedia({ chatId, messageId, mediaIndex, start, end, thumbnail, signal }: MediaRequest) {
    const descriptor = await this.getMediaDescriptor(chatId, messageId, mediaIndex, signal, thumbnail);
    if (!descriptor) return;
    let offset = start;
    try {
      while (offset <= end) {
        if (signal.aborted) throw signal.reason;
        const length = Math.min(64 * 1024, end - offset + 1);
        const chunk = new Uint8Array(length);
        for (let index = 0; index < length; index += 1) chunk[index] = (offset + index) % 251;
        offset += length;
        await new Promise((resolve) => setTimeout(resolve, 0));
        yield chunk;
      }
    } finally {
      if (signal.aborted) this.stats.abortedStreams += 1;
      else if (offset > end) this.stats.completedStreams += 1;
    }
  }
}

// Ինչ է անում այս ֆայլը. `TelegramAdapter`-ի կեղծ տարբերակը՝ փորձնական գրառումներով, cursor-ով և ֆայլերի հոսքով։
// Կանչվում է `mock-adapter.ts` մուտքի միջոցով (միայն թեստերը)։
