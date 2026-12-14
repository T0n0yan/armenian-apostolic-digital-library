import { DurableObject } from "cloudflare:workers";

import {
  otherSide, parseClientEvent, type ChatKind, type ChatMessage, type ChatMeta, type ChatSide, type ChatWhere, type ServerEvent,
} from "../app/utils/private-chat";
import { handleClientEvent } from "./chat-room/client-events";
import { readFile, removeFile, storeFile, hasLinkedMessage } from "./chat-room/files";
import { byClientId, insertFileMessage, messageById, messageCount, pageOf, unreadOf } from "./chat-room/messages";
import { clearNotifications, notify, type ChatEnv } from "./chat-room/notify";
import { presenceChanged, presenceOf, sideStatus } from "./chat-room/presence";
import { SWEEP_MS, isAlive, sendAll, tooFast, type Attachment } from "./chat-room/sockets";
import { createSchema, forgetRecipientState, getState, membersOf, namesOf, readOf, removeRecipients, saveMember, setState, settingsOf } from "./chat-room/state";

/**
 * Անձնական չատը (/namak)։ Մեկ օրինակ («main»)։ Հաղորդագրությունները, նկարները և ձայնագրությունները պահվում են
 * միայն այստեղ (Durable Object-ի իր SQLite-ում), ոչ թե D1-ում կամ R2-ում. ուստի դրանք չկան ոչ backup-ում,
 * ոչ ադմինի էջերում, ոչ հանրային հասցեով։ Ով է մտնում՝ ստուգում է Worker-ը (app/data/private-chat.server.ts)։
 * Hibernation. socket-ները բաց են մնում, իսկ օբյեկտը քնում է, երբ ոչինչ չի կատարվում (անվճար պլան)։
 */
export class ChatRoom extends DurableObject<ChatEnv> {
  sql: SqlStorage;
  /** Շատ արագ ուղարկելու սահմանը՝ ամեն կողմի վերջին ուղարկումների ժամերը (հիշողությունում)։ */
  private recent = new Map<ChatSide, number[]>();

  constructor(ctx: DurableObjectState, env: ChatEnv) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    createSchema(this.sql);
    // «ping»-ին պատասխանում է առանց օբյեկտը արթնացնելու։
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /** Socket-ի բացումը. կողմը և հաշիվը դնում է Worker-ը ստուգելուց հետո։ «lite»՝ կայքի մյուս էջերից (լույսի և ✉-ի համար)։ */
  async fetch(request: Request) {
    const side = request.headers.get("X-Chat-Side");
    const userId = request.headers.get("X-Chat-User");
    if ((side !== "a" && side !== "b") || !userId || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Not found.", { status: 404 });
    }
    const where: ChatWhere = request.headers.get("X-Chat-Where") === "app" ? "app" : "chat";
    const telegramId = request.headers.get("X-Chat-Telegram") || null;
    const name = decodeURIComponent(request.headers.get("X-Chat-Name") ?? "").slice(0, 80);
    saveMember(this.sql, userId, side, telegramId, name);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, [side]);
    server.serializeAttachment({ side, userId, visible: true, where, at: Date.now() } satisfies Attachment);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + SWEEP_MS);
    server.send(JSON.stringify(where === "chat" ? this.initFor(side) : { type: "lite", unread: unreadOf(this.sql, side), presence: presenceOf(this.ctx, this.sql, otherSide(side)) } satisfies ServerEvent));
    this.presenceChanged(side);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Չկարդացվածների թիվը (մենյուի կետի համար)։ */
  async unread(side: ChatSide) {
    return unreadOf(this.sql, side);
  }

  /**
   * Ստացողը փոխվել է. նախկին ստացողի բաց էջերը փակվում են, նրա հաշիվները և «վերջին անգամ»-ը
   * մոռացվում են, որ ոչ նամակ, ոչ ծանուցում նրան այլևս չհասնի։
   */
  async resetRecipient(keepIds: string[]) {
    for (const socket of this.ctx.getWebSockets("b")) {
      const me = socket.deserializeAttachment() as Attachment | null;
      if (me && keepIds.includes(me.userId)) continue;
      // Նշում ենք, որ փակումը «վերջին այց» չգրանցի (դա նախկին ստացողն է, ոչ թե նորը)։
      if (me) socket.serializeAttachment({ ...me, revoked: true, visible: false } satisfies Attachment);
      try { socket.close(4001, "recipient changed"); } catch { /* արդեն փակ է */ }
    }
    // Ոչ ոք չի հեռացվել (նույն ստացողը նորից է պահվել). նրա կարգավորումներն ու «վերջին անգամ»-ը մնում են։
    if (!removeRecipients(this.sql, keepIds)) return;
    const background = forgetRecipientState(this.sql);
    if (background) removeFile(this.sql, background);
    await clearNotifications(this.sql, this.env, "b");
    this.sendTo("a", { type: "presence", presence: presenceOf(this.ctx, this.sql, "b") });
  }

  /** Տիրոջ «Ստուգում»-ի համար. ով է մտել ինչ կողմով, և «b»-ի վիճակը (նամակների տեքստ չկա)։ */
  async diagnostics() {
    return {
      members: membersOf(this.sql).map((row) => ({ userId: row.user_id, side: row.side === "a" ? "a" as const : "b" as const, telegram: Boolean(row.telegram_id), seenAt: row.seen_at })),
      statusB: sideStatus(this.ctx, "b"),
      seenB: Number(getState(this.sql, "seen_b") ?? 0) || null,
      presenceNotify: getState(this.sql, "presence_notify_a") !== "0",
    };
  }

  /** Քանի չջնջված հաղորդագրություն կա (ստացողին փոխելուց առաջ). ջնջվածների պարունակությունն արդեն չկա։ */
  async messageCount() {
    return messageCount(this.sql);
  }

  /** Նկար կամ ձայնագրություն. Worker-ը արդեն ստուգել է կողմը, տեսակը և չափը։ */
  async addFile(side: ChatSide, kind: Exclude<ChatKind, "text">, mime: string, data: ArrayBuffer, meta: ChatMeta, clientId: string, replyTo: number | null = null) {
    if (this.tooFast(side)) return { error: "Շատ արագ է, մի պահ սպասեք։" };
    const existing = byClientId(this.sql, clientId, side);
    if (existing) return { message: existing };
    const fileId = storeFile(this.sql, mime, data);
    const message = messageById(this.sql, insertFileMessage(this.sql, side, kind, fileId, meta, clientId, replyTo))!;
    this.delivered(side, message, clientId);
    return { message };
  }

  /** Իր ֆոնի նկարը (ընդհանուրի փոխարեն). նախորդը ջնջվում է։ */
  async setBackground(side: ChatSide, mime: string, data: ArrayBuffer) {
    const fileId = storeFile(this.sql, mime, data);
    this.swapBackground(side, String(fileId));
    return { background: fileId };
  }

  /** Ֆոնը. իրը, իսկ չունենալու դեպքում null (Worker-ը տալիս է ընդհանուրը)։ */
  async getBackground(side: ChatSide) {
    const id = Number(getState(this.sql, `bg_${side}`) ?? 0);
    return id ? readFile(this.sql, id) : null;
  }

  /** Ֆայլը՝ միայն եթե դրա հաղորդագրությունը ջնջված չէ (ֆոները՝ /namak/background-ով, ոչ այստեղից)։ */
  async getFile(id: number) {
    return hasLinkedMessage(this.sql, id) ? readFile(this.sql, id) : null;
  }

  async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    const event = parseClientEvent(typeof data === "string" ? data : null);
    const me = socket.deserializeAttachment() as Attachment | null;
    if (!event || !me) return;
    handleClientEvent(this, socket, me, event);
  }

  async webSocketClose(socket: WebSocket, code: number, reason: string) {
    const me = socket.deserializeAttachment() as Attachment | null;
    try { socket.close(code === 1005 ? 1000 : code, reason); } catch { /* արդեն փակ է */ }
    if (me && !me.revoked) this.presenceChanged(me.side, socket);
  }

  async webSocketError(socket: WebSocket) {
    await this.webSocketClose(socket, 1011, "error");
  }

  /** Իր ֆոնը փոխվում է (կամ ջնջվում՝ null). նախորդ նկարը ջնջվում է։ */
  swapBackground(side: ChatSide, value: string | null) {
    const previous = Number(getState(this.sql, `bg_${side}`) ?? 0);
    setState(this.sql, `bg_${side}`, value);
    if (previous) removeFile(this.sql, previous);
    this.sendTo(side, { type: "settings", settings: settingsOf(this.sql, side) });
  }

  /** Նոր հաղորդագրություն. բոլորին, և ծանուցում, եթե մյուսը հիմա չատին չի նայում։ */
  delivered(side: ChatSide, message: ChatMessage, clientId: string) {
    this.broadcast({ type: "message", message, clientId });
    const other = otherSide(side);
    if (sideStatus(this.ctx, other) !== "chat") this.ctx.waitUntil(notify(this.sql, this.env, other).catch((error: unknown) => console.error("chat notify", error instanceof Error ? error.message : "failed")));
  }

  /** Կարդալուց կամ մաքրելուց հետո Telegram-ի ծանուցումը ջնջվում է (ֆոնում)։ */
  clearNotified(side: ChatSide) {
    this.ctx.waitUntil(clearNotifications(this.sql, this.env, side));
  }

  private initFor(side: ChatSide): ServerEvent {
    return {
      type: "init",
      side,
      ...pageOf(this.sql),
      read: { a: readOf(this.sql, "a"), b: readOf(this.sql, "b") },
      presence: presenceOf(this.ctx, this.sql, otherSide(side)),
      names: namesOf(this.sql),
      settings: settingsOf(this.sql, side),
    };
  }

  /** Րոպեն մեկ (միայն երբ կապեր կան). «մեռած» կապերը փակվում են, և լույսը թարմանում է։ */
  async alarm() {
    const now = Date.now();
    for (const socket of this.ctx.getWebSockets()) {
      if (isAlive(this.ctx, socket, now)) continue;
      try { socket.close(4000, "stale"); } catch { /* արդեն փակ է */ }
    }
    this.presenceChanged("a");
    this.presenceChanged("b");
    if (this.ctx.getWebSockets().some((socket) => isAlive(this.ctx, socket, now))) await this.ctx.storage.setAlarm(now + SWEEP_MS);
  }

  // client-events.ts-ի համար (ChatRoom-ի «Room» մասը)։
  presenceChanged(side: ChatSide, closing?: WebSocket) { presenceChanged(this.ctx, this.sql, this.env, side, closing); }
  broadcast(event: ServerEvent) { sendAll(this.ctx, event); }
  sendTo(side: ChatSide, event: ServerEvent) { sendAll(this.ctx, event, side); }
  tooFast(side: ChatSide) { return tooFast(this.recent, side); }
}

// Ինչ է անում այս ֆայլը. անձնական չատի (/namak) Durable Object-ը՝ կապերը, ներկայությունը («կայքում է») և Worker-ի կանչերը։
// SQL-ը՝ chat-room/state, messages, files; ծանուցումները՝ chat-room/notify; սոկետի իրադարձությունները՝ chat-room/client-events։
// Կանչում է workers/app.ts-ը (export) և app/data/private-chat.server.ts-ը։
