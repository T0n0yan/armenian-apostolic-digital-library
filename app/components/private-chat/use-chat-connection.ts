import { useEffect, useRef, useState } from "react";

import { useChatSocket } from "../chat-socket";
import {
  BG_OPACITY_DEFAULT, FONT_DEFAULT,
  type ChatMessage, type ChatPresence, type ChatSettings, type ChatSide, type ClientEvent, type ServerEvent,
} from "../../utils/private-chat";
import { merge, type Pending } from "./chat-format";

/**
 * Չատի միացումը (socket). նամակները, ուղարկվողները, ✓✓, անունները, լույսը, «գրում է…» և «կարդացի»-ն։
 * Էկրանին վերաբերող փոփոխությունները (կարգավորում, ջնջում, սխալ) վերադարձնում է կանչողին։
 */
export function useChatConnection({ side, other, onSettings, onCleared, onError }: {
  side: ChatSide; other: ChatSide; onSettings: () => void; onCleared: () => void; onError: (message: string) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [read, setRead] = useState<Record<ChatSide, number>>({ a: 0, b: 0 });
  const [names, setNames] = useState<Partial<Record<ChatSide, string>>>({});
  const [presence, setPresence] = useState<ChatPresence>({ status: "away", lastSeen: null });
  const [settings, setSettings] = useState<ChatSettings>({ nick: "", font: FONT_DEFAULT, bgOpacity: BG_OPACITY_DEFAULT, background: null, notifyPresence: true });
  const [typingUntil, setTypingUntil] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [ready, setReady] = useState(false);

  const pendingRef = useRef<Pending[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const restoreFrom = useRef<number | null>(null);
  const loadingOlder = useRef(false);

  useEffect(() => { pendingRef.current = pending; }, [pending]);

  const dropPending = (clientId: string) => setPending((list) => {
    const item = list.find((entry) => entry.clientId === clientId);
    if (item?.preview) URL.revokeObjectURL(item.preview);
    return list.filter((entry) => entry.clientId !== clientId);
  });

  const onEvent = (event: ServerEvent) => {
    switch (event.type) {
      case "init":
        stickToBottom.current = true;
        setMessages(event.messages);
        setHasMore(event.hasMore);
        setRead(event.read);
        setPresence(event.presence);
        setNames(event.names);
        setSettings(event.settings);
        setReady(true);
        break;
      case "message":
        if (event.clientId) dropPending(event.clientId);
        if (event.message.side === side) stickToBottom.current = true;
        else setTypingUntil(0);
        setMessages((list) => merge(list, [event.message]));
        break;
      case "edited":
        // Մեջբերումներն էլ են թարմանում (ով պատասխանել է այս նամակին)։
        setMessages((list) => merge(list.map((message) => (message.replyTo?.id === event.message.id ? { ...message, replyTo: { ...message.replyTo, body: event.message.body.slice(0, 200) } } : message)), [event.message]));
        break;
      case "history":
        loadingOlder.current = false;
        restoreFrom.current = listRef.current ? listRef.current.scrollHeight - listRef.current.scrollTop : null;
        setMessages((list) => merge(list, event.messages));
        setHasMore(event.hasMore);
        break;
      case "read": setRead((value) => ({ ...value, [event.side]: Math.max(value[event.side], event.upTo) })); break;
      case "typing": setTypingUntil(Date.now() + 4000); break;
      case "presence": setPresence(event.presence); if (event.presence.status === "away") setTypingUntil(0); break;
      case "deleted": setMessages((list) => list.map((message) => (message.id === event.id
        ? { ...message, body: "", deleted: true, fileId: null, replyTo: null }
        : message.replyTo?.id === event.id ? { ...message, replyTo: { ...message.replyTo, body: "", deleted: true } } : message))); break;
      case "settings": setSettings(event.settings); onSettings(); break;
      case "cleared": setMessages([]); setRead({ a: 0, b: 0 }); setHasMore(false); onCleared(); break;
      case "error": onError(event.message); break;
      case "lite": break;
    }
  };

  const { status, send } = useChatSocket("chat", true, onEvent, (socket) => {
    // Չհաստատված տեքստերը նորից (սերվերը նույն clientId-ով կրկին չի պահում)։
    for (const item of pendingRef.current) if (item.kind === "text") socket.send(JSON.stringify({ type: "send", text: item.body, clientId: item.clientId } satisfies ClientEvent));
  });

  // Կարդացի. երբ էջը էկրանին է և մյուսից նոր նամակ կա։
  useEffect(() => {
    const mark = () => {
      if (document.visibilityState !== "visible" || status !== "open") return;
      const last = messages.at(-1)?.id ?? 0;
      if (messages.some((message) => message.side === other && message.id > read[side]) && send({ type: "read", upTo: last })) {
        setRead((value) => ({ ...value, [side]: last }));
      }
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [messages, read, side, other, status, send]);

  return {
    messages, setMessages, pending, setPending, read, names, presence, settings, typingUntil, hasMore, ready,
    listRef, stickToBottom, restoreFrom, loadingOlder, dropPending, status, send,
  };
}

// Ինչ է անում այս ֆայլը. անձնական չատի socket-ի միացումը և նամակների վիճակը։ Կանչում է private-chat.tsx-ը։
