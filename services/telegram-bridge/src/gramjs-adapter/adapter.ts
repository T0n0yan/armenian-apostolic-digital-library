import { Api, DeletedMessage, EditedMessage, NewMessage, utils, type DeletedMessageEvent, type NewMessageEvent } from "../telegram-client";
import type { ContentChange, HistoryOptions, MediaRequest, TelegramAdapter, TelegramAdmin, TopicOptions } from "../adapter";
import { createGramContext, type GramContext } from "./chat";
import { getMediaDescriptor, streamMedia } from "./media-stream";
import { getPost, page, searchPosts } from "./posts";
import type { GramConfig } from "./text";
import { listTopics } from "./topics";

export class GramJsTelegramAdapter implements TelegramAdapter {
  private readonly ctx: GramContext;
  private readonly changeHandlers = new Set<(change: ContentChange) => void>();

  constructor(private readonly config: GramConfig) {
    this.ctx = createGramContext(config);
  }

  async connect() {
    const { client, deleted } = this.ctx;
    await client.connect();
    if (!(await client.checkAuthorization())) throw new Error("TELEGRAM_SESSION is not authorized.");
    client.addEventHandler((event: DeletedMessageEvent) => {
      let peer = "*";
      try { if (event.peer) peer = utils.getPeerId(event.peer).toString(); } catch { /* Telegram may omit the peer. */ }
      for (const id of event.deletedIds) deleted.add(`${peer}:${id}`);
      if (peer !== "*") this.emitChange({ kind: "deleted", chatId: peer, messageIds: event.deletedIds });
    }, new DeletedMessage({ chats: this.config.allowedChatIds }));
    const onMessage = (kind: "new" | "edited") => (event: NewMessageEvent) => {
      const message = event.message;
      let chatId: string | null = null;
      try { chatId = message.peerId ? utils.getPeerId(message.peerId).toString() : null; } catch { /* Ignore malformed peers. */ }
      if (!chatId || !this.config.allowedChatIds.includes(chatId)) return;
      // Drop cached copies so the next read sees the new or edited message.
      this.ctx.messageGroupCache.clear();
      this.ctx.searchHistoryCache.delete(chatId);
      this.emitChange({ kind, chatId, messageIds: [message.id] });
    };
    client.addEventHandler(onMessage("new"), new NewMessage({ chats: this.config.allowedChatIds }));
    client.addEventHandler(onMessage("edited"), new EditedMessage({ chats: this.config.allowedChatIds }));
  }

  private emitChange(change: ContentChange) {
    for (const handler of this.changeHandlers) {
      try { handler(change); } catch { /* A failing subscriber must not break Telegram updates. */ }
    }
  }

  onContentChange(handler: (change: ContentChange) => void) {
    this.changeHandlers.add(handler);
    return () => { this.changeHandlers.delete(handler); };
  }

  async listAdmins(chatId: string, signal: AbortSignal): Promise<TelegramAdmin[]> {
    if (!this.config.allowedChatIds.includes(chatId)) return [];
    signal.throwIfAborted();
    const participants = await this.ctx.client.getParticipants(chatId, { filter: new Api.ChannelParticipantsAdmins() });
    signal.throwIfAborted();
    return participants
      .filter((user): user is Api.User => user instanceof Api.User && !user.bot && !user.deleted)
      .map((user) => ({
        userId: user.id.toString(),
        // Names made only of invisible characters (soft hyphens, zero-width spaces) fall back to the username.
        displayName: [user.firstName, user.lastName].filter(Boolean).join(" ").replace(/[­​-‏⁠﻿]/gu, "").trim()
          || (user.username ? `@${user.username}` : user.id.toString()),
        username: user.username ?? null,
      }));
  }

  async close() {
    await this.ctx.client.disconnect();
  }

  runtimeState() {
    const { messageGroupInflight, searchHistoryOperations, mediaSizeOperations } = this.ctx;
    return {
      inflightOperations: messageGroupInflight.size + searchHistoryOperations.size + mediaSizeOperations.size,
    };
  }

  listTopics(options: TopicOptions) { return listTopics(this.ctx, options); }
  listHistory(options: HistoryOptions) { return page(this.ctx, options); }
  search(options: HistoryOptions) { return searchPosts(this.ctx, options); }
  getPost(chatId: string, messageId: number, signal: AbortSignal) { return getPost(this.ctx, chatId, messageId, signal); }
  getMediaDescriptor(chatId: string, messageId: number, mediaIndex: number, signal: AbortSignal, thumbnail = false) {
    return getMediaDescriptor(this.ctx, chatId, messageId, mediaIndex, signal, thumbnail);
  }
  async *streamMedia(request: MediaRequest) { yield* streamMedia(this.ctx, request); }
}

// Ինչ է անում այս ֆայլը. GramJsTelegramAdapter դասը՝ Telegram-ին միանում է, լսում նոր/խմբագրված/ջնջված
// հաղորդագրությունները և մնացած աշխատանքը (թեմաներ, էջեր, որոնում, մեդիա) փոխանցում է կողքի ֆայլերին։
// Այն օգտագործում են cloud-import.ts-ը և diagnose-topic.ts-ը (gramjs-adapter.ts մուտքի միջոցով)։
