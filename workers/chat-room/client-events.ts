import { otherSide, type ChatMessage, type ChatSide, type ClientEvent, type ServerEvent } from "../../app/utils/private-chat";
import { clearAll, removeFile } from "./files";
import { byClientId, editText, insertText, lastMessageId, markDeleted, messageById, pageOf, unlinkFile } from "./messages";
import type { Attachment } from "./sockets";
import { getState, readOf, setState, settingsOf } from "./state";

/** ChatRoom-ի այն մասերը, որ պետք են սոկետի իրադարձություններին։ */
type Room = {
  sql: SqlStorage;
  tooFast(side: ChatSide): boolean;
  delivered(side: ChatSide, message: ChatMessage, clientId: string): void;
  broadcast(event: ServerEvent): void;
  sendTo(side: ChatSide, event: ServerEvent): void;
  presenceChanged(side: ChatSide): void;
  swapBackground(side: ChatSide, value: string | null): void;
  clearNotified(side: ChatSide): void;
};

/** Էջից եկած մեկ իրադարձություն (ուղարկել, փոխել, կարդալ, ջնջել, կարգավորումներ...)։ me-ն՝ ով է ուղարկել։ */
export function handleClientEvent(room: Room, socket: WebSocket, me: Attachment, event: ClientEvent) {
  const { sql } = room;
  const side = me.side;
  switch (event.type) {
    case "send": {
      if (room.tooFast(side)) { socket.send(JSON.stringify({ type: "error", message: "Շատ արագ է, մի պահ սպասեք։" } satisfies ServerEvent)); return; }
      // Կապը կտրվելուց հետո բրաուզերը նորից է ուղարկում. նույն clientId-ով երկրորդ անգամ չի պահվում։
      const existing = byClientId(sql, event.clientId, side);
      if (existing) { socket.send(JSON.stringify({ type: "message", message: existing, clientId: event.clientId } satisfies ServerEvent)); return; }
      const id = insertText(sql, side, event.text, event.clientId, event.replyTo);
      room.delivered(side, messageById(sql, id)!, event.clientId);
      return;
    }
    case "edit": {
      const message = editText(sql, side, event.id, event.text);
      if (message) room.broadcast({ type: "edited", message });
      return;
    }
    case "read": {
      const upTo = Math.min(event.upTo, lastMessageId(sql));
      if (upTo <= readOf(sql, side)) return;
      setState(sql, `read_${side}`, String(upTo));
      room.broadcast({ type: "read", side, upTo });
      room.clearNotified(side);
      return;
    }
    case "typing": room.sendTo(otherSide(side), { type: "typing" }); return;
    case "where":
      socket.serializeAttachment({ ...me, where: event.where, visible: event.visible, at: Date.now() } satisfies Attachment);
      room.presenceChanged(side);
      return;
    case "history":
      socket.send(JSON.stringify({ type: "history", ...pageOf(sql, event.before) } satisfies ServerEvent));
      return;
    case "delete": {
      // Միայն իր հաղորդագրությունը. տեքստը և ֆայլը իսկապես ջնջվում են, մնում է միայն «ջնջված» նշանը։
      const row = markDeleted(sql, side, event.id);
      if (!row) return;
      if (row.file_id) removeFile(sql, row.file_id);
      unlinkFile(sql, event.id);
      room.broadcast({ type: "deleted", id: event.id });
      return;
    }
    case "settings": {
      setState(sql, `nick_${side}`, event.nick);
      setState(sql, `font_${side}`, String(event.font));
      setState(sql, `bgop_${side}`, String(event.bgOpacity));
      if (side === "a") setState(sql, "presence_notify_a", event.notifyPresence ? "1" : "0");
      room.sendTo(side, { type: "settings", settings: settingsOf(sql, side) });
      return;
    }
    case "background-reset":
      room.swapBackground(side, null);
      return;
    case "clear": {
      // Ամբողջ զրույցը՝ միայն տերը։ Մնում են միայն կարգավորումները (անուններ, տեքստի չափ)։
      if (side !== "a") return;
      // Ֆոները (իրենց կարգավորումն են) մնում են։
      clearAll(sql, ["a", "b"].map((each) => Number(getState(sql, `bg_${each}`) ?? 0)).filter(Boolean));
      for (const each of ["a", "b"] as const) room.clearNotified(each);
      room.broadcast({ type: "cleared" });
      return;
    }
  }
}

// Ինչ է անում այս ֆայլը. անձնական չատի էջից եկած իրադարձությունները (ուղարկել, փոխել, կարդալ, ջնջել, մաքրել...)։
// Կանչում է workers/chat-room.ts-ի webSocketMessage-ը։
