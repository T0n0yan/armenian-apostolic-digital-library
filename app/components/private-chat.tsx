import { ArrowDown, Lock } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";

import {
  CHAT_BACKGROUND_PATH, MESSAGE_MAX, otherSide, type ChatDiagnostics, type ChatMessage, type ChatSide,
} from "../utils/private-chat";
import { enablePushNotifications, pushSupport } from "../utils/web-push";
import { ChatBubble } from "./private-chat/chat-bubble";
import { ChatComposer } from "./private-chat/chat-composer";
import { STATUS_TEXT, buildRows, lastSeenLabel, toReply, type Pending } from "./private-chat/chat-format";
import { ChatHeader } from "./private-chat/chat-header";
import { ChatPreferences } from "./private-chat/chat-preferences";
import { ImageViewer } from "./private-chat/image-viewer";
import { OwnerSettings } from "./private-chat/owner-settings";
import { useChatConnection } from "./private-chat/use-chat-connection";
import { useChatScroll } from "./private-chat/use-chat-scroll";
import { useChatUploads } from "./private-chat/use-chat-uploads";
import { useViewportHeight } from "./private-chat/use-viewport-height";

/**
 * Անձնական չատը։ Socket-ով. նոր նամակը, «գրում է…», ✓✓, լույսը (🟢🟡🔴)՝ միանգամից։
 * Ոչինչ չի պահվում բրաուզերում (localStorage չկա). էջը փակելուց հետո հեռախոսում ոչինչ չի մնում։
 */
export function PrivateChat({ side, recipient, diagnostics, actionData }: { side: ChatSide; recipient: string | null; diagnostics: ChatDiagnostics | null; actionData?: { error?: string; saved?: string } }) {
  const [opacityPreview, setOpacityPreview] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [replying, setReplying] = useState<ChatMessage | null>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(Boolean(side === "a" && !recipient));
  const [canAskPush, setCanAskPush] = useState(false);
  const [notice, setNotice] = useState("");
  const [viewer, setViewer] = useState<number | null>(null);
  const [, setTick] = useState(0);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const height = useViewportHeight();
  const other = otherSide(side);

  const { messages, setMessages, pending, setPending, read, names, presence, settings, typingUntil, hasMore, ready,
    listRef, stickToBottom, restoreFrom, loadingOlder, dropPending, status, send } = useChatConnection({
    side, other, onSettings: () => setOpacityPreview(null), onCleared: () => setEditing(null), onError: setNotice,
  });

  const { awayFromBottom, onScroll } = useChatScroll({ listRef, restoreFrom, stickToBottom, loadingOlder, messages, pending, typingUntil, height, hasMore, send });

  // Դաշտը մեծանում է տեքստի հետ (մինչև էկրանի 35%-ը, հետո՝ ոլորվում) և ուղարկելուց հետո փոքրանում։
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(Math.round((window.visualViewport?.height ?? window.innerHeight) * 0.35), input.scrollHeight + 2)}px`;
  }, [text, height]);

  // Ծանուցումներ բրաուզերում. եթե արդեն թույլատրված է, բաժանորդագրությունը թարմացնում ենք լուռ։
  useEffect(() => {
    if (pushSupport() !== "ready") return;
    if (Notification.permission === "granted") void enablePushNotifications();
    else setCanAskPush(true);
  }, []);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const body = text.trim().slice(0, MESSAGE_MAX);
    if (!body) return;
    if (editing) {
      if (body !== editing.body) send({ type: "edit", id: editing.id, text: body });
      setEditing(null);
      setText("");
      return;
    }
    const reply = replying ? toReply(replying) : null;
    const item: Pending = { clientId: crypto.randomUUID(), kind: "text", body, at: Date.now(), replyTo: reply };
    setPending((list) => [...list, item]);
    stickToBottom.current = true;
    setText("");
    setReplying(null);
    send(reply ? { type: "send", text: body, clientId: item.clientId, replyTo: reply.id } : { type: "send", text: body, clientId: item.clientId });
    inputRef.current?.focus();
  };

  const { uploadBackground, pickImage, recording, startRecording, stopRecording } = useChatUploads({
    replying, setReplying, setPending, stickToBottom, dropPending, setMessages, setNotice,
  });

  // «գրում է…»-ն ինքն իրեն անհետանում է, ձայնագրման ժամացույցը թարմանում է։
  useEffect(() => {
    if (!typingUntil && !recording) return;
    const timer = window.setInterval(() => setTick((value) => value + 1), 500);
    return () => window.clearInterval(timer);
  }, [typingUntil, recording]);

  const remove = (id: number) => {
    if (window.confirm("Ջնջե՞լ այս նամակը երկուսի մոտ էլ։")) send({ type: "delete", id });
    setSelected(null);
  };
  const reply = (message: ChatMessage) => {
    setReplying(message);
    setEditing(null);
    setSelected(null);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };
  /** Մեջբերման վրա սեղմելիս՝ գնալ բուն նամակին և մի պահ ընդգծել այն։ */
  const jumpTo = (id: number) => {
    const target = document.getElementById(`msg-${id}`);
    if (!target) { setNotice("Այդ նամակը ավելի վերևում է. ոլորեք վերև։"); return; }
    stickToBottom.current = false;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlash(id);
    window.setTimeout(() => setFlash((value) => (value === id ? null : value)), 1600);
  };
  const edit = (message: ChatMessage) => {
    setReplying(null);
    setEditing(message);
    setText(message.body);
    setSelected(null);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const typing = typingUntil > Date.now();
  const otherName = settings.nick || names[other] || (side === "a" ? (recipient || "…") : "…");
  const subtitle = status !== "open" ? "Միանում է…" : typing ? "գրում է…" : STATUS_TEXT[presence.status] || lastSeenLabel(presence.lastSeen);
  const rows = buildRows(messages, pending);

  return (
    <div className="fixed inset-x-0 top-0 z-[40] flex flex-col overflow-hidden bg-[var(--page-bg)] text-ink" style={{ height: height ? `${height}px` : "100dvh" }}>
      {/* Ֆոնը՝ թույլ երևացող. նկարը տրվում է միայն երկու կողմին (/namak/background)։ */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-300"
        style={{ backgroundImage: `url(${CHAT_BACKGROUND_PATH}?v=${settings.background ?? 0})`, opacity: ready ? opacityPreview ?? settings.bgOpacity : 0 }} />
      <ChatHeader otherName={otherName} presence={presence} typing={typing} subtitle={subtitle} canAskPush={canAskPush} setCanAskPush={setCanAskPush}
        setNotice={setNotice} settingsOpen={settingsOpen} setSettingsOpen={setSettingsOpen} />

      {settingsOpen && (
        <div className="relative max-h-[42%] min-h-0 shrink overflow-y-auto">
          <ChatPreferences settings={settings} owner={side === "a"} placeholder={names[other] ?? ""} onPreview={setOpacityPreview}
            onSave={(next) => { send({ type: "settings", ...next }); setNotice("Պահված է։"); }}
            onBackground={(file) => void uploadBackground(file)} onReset={() => { send({ type: "background-reset" }); setNotice("Վերադարձված է ընդհանուր ֆոնը։"); }} />
          {side === "a" && <OwnerSettings recipient={recipient} diagnostics={diagnostics} actionData={actionData} onClear={() => send({ type: "clear" })} />}
        </div>
      )}
      {notice && (
        <button type="button" className="relative mx-3 mt-2 cursor-pointer rounded-control border border-edge bg-[color-mix(in_srgb,var(--page-bg)_88%,transparent)] px-3 py-2 text-left text-[0.8125rem] text-muted" onClick={() => setNotice("")}>{notice}</button>
      )}

      <div ref={listRef} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3" onClick={() => setSelected(null)}>
        {ready && !messages.length && !pending.length && (
          <p className="m-auto mt-10 grid max-w-[300px] justify-items-center gap-2 text-center text-[0.8125rem] text-muted">
            <Lock aria-hidden="true" size={22} className="text-gold" />
            Այս զրույցը տեսնում եք միայն դուք երկուսով։
          </p>
        )}
        {hasMore && <p className="m-0 py-2 text-center text-[0.75rem] text-faint">…</p>}
        <div className="grid gap-1" style={{ fontSize: `${settings.font}px` }}>
          {rows.map((row) => {
            if (row.kind === "day") {
              return <div key={`d-${row.key}`} className="my-2 justify-self-center rounded-full bg-[color-mix(in_srgb,var(--page-bg)_82%,transparent)] px-3 py-1 text-[0.75rem] text-muted">{row.label}</div>;
            }
            return (
              <ChatBubble key={row.kind === "pending" ? `p-${row.item.clientId}` : `m-${row.message.id}`} row={row} side={side} other={other} read={read} otherName={otherName}
                selected={selected} setSelected={setSelected} flash={flash} jumpTo={jumpTo} setViewer={setViewer} reply={reply} edit={edit} remove={remove} />
            );
          })}
          {typing && (
            <div className="flex justify-start"><div className="rounded-card rounded-bl-chip border border-edge bg-[color-mix(in_srgb,var(--page-bg)_92%,transparent)] px-3 py-2 text-[0.8125rem] text-muted">գրում է…</div></div>
          )}
        </div>
      </div>

      {awayFromBottom && (
        <div className="relative h-0">
          <button type="button" className="absolute -top-14 right-3 grid size-10 cursor-pointer place-items-center rounded-full border border-edge bg-[color-mix(in_srgb,var(--page-bg)_90%,transparent)] text-gold-bright shadow-md" aria-label="Ներքև"
            onClick={() => { stickToBottom.current = true; listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }}>
            <ArrowDown aria-hidden="true" size={19} />
          </button>
        </div>
      )}

      <ChatComposer replying={replying} setReplying={setReplying} editing={editing} setEditing={setEditing} side={side} otherName={otherName} text={text} setText={setText}
        recording={recording} stopRecording={stopRecording} startRecording={startRecording} submit={submit} fileRef={fileRef} pickImage={pickImage}
        inputRef={inputRef} onTyping={() => send({ type: "typing" })} />

      {viewer !== null && <ImageViewer fileId={viewer} onClose={() => setViewer(null)} />}
    </div>
  );
}

// Ինչ է անում այս ֆայլը. անձնական չատի (/namak) էջի հիմնական բաղադրիչը. վիճակը, գործողությունները և դասավորությունը։
// Մասերը՝ app/components/private-chat/։ Ցույց է տալիս routes/private-chat.tsx-ը (չատը հիմա փակ է՝ PRIVATE_CHAT_OPEN)։
