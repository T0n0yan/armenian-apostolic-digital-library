import { Check, CornerUpLeft, ImagePlus, Mic, Pencil, SendHorizontal, Square, X } from "lucide-react";
import { useRef, type FormEvent, type KeyboardEvent, type RefObject } from "react";

import { MESSAGE_MAX, type ChatMessage, type ChatSide } from "../../utils/private-chat";
import { duration, iconButton, replyText, toReply } from "./chat-format";

/** Չատի ներքևը. պատասխանի/փոփոխման տողը, ձայնագրումը կամ նամակի դաշտը՝ նկարի, ուղարկելու և խոսափողի կոճակներով։ */
export function ChatComposer({ replying, setReplying, editing, setEditing, side, otherName, text, setText, recording, stopRecording, startRecording, submit, fileRef, pickImage, inputRef, onTyping }: {
  replying: ChatMessage | null; setReplying: (message: ChatMessage | null) => void;
  editing: ChatMessage | null; setEditing: (message: ChatMessage | null) => void;
  side: ChatSide; otherName: string; text: string; setText: (value: string) => void;
  recording: { started: number } | null; stopRecording: (cancel: boolean) => void; startRecording: () => Promise<void>;
  submit: (event?: FormEvent) => void; fileRef: RefObject<HTMLInputElement | null>; pickImage: (file: File | undefined) => Promise<void>;
  inputRef: RefObject<HTMLTextAreaElement | null>; onTyping: () => void;
}) {
  const lastTyping = useRef(0);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Համակարգչում Enter-ը ուղարկում է (Shift+Enter՝ նոր տող), հեռախոսում՝ նոր տող։
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) submit();
    if (event.key === "Escape" && editing) { setEditing(null); setText(""); }
    if (event.key === "Escape" && replying) setReplying(null);
  };

  const onType = (value: string) => {
    setText(value);
    if (value && !editing && Date.now() - lastTyping.current > 2500) { lastTyping.current = Date.now(); onTyping(); }
  };

  return (
    <>
      {replying && !editing && (
        <div className="relative flex shrink-0 items-center gap-2 border-t border-edge bg-[color-mix(in_srgb,var(--page-bg)_86%,transparent)] px-3 py-1.5">
          <CornerUpLeft aria-hidden="true" size={15} className="shrink-0 text-gold-bright" />
          <div className="min-w-0 flex-1 border-l-2 border-[rgb(217_181_111/70%)] pl-2">
            <strong className="block truncate text-[0.7812rem] text-gold-bright">{replying.side === side ? "Ձեզ" : otherName}</strong>
            <span className="block truncate text-[0.7812rem] text-muted">{replyText(toReply(replying))}</span>
          </div>
          <button type="button" className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted" aria-label="Չեղարկել պատասխանը" onClick={() => setReplying(null)}><X aria-hidden="true" size={16} /></button>
        </div>
      )}

      {editing && (
        <div className="relative flex shrink-0 bg-[color-mix(in_srgb,var(--page-bg)_86%,transparent)] items-center gap-2 border-t border-edge px-3 py-1.5 text-[0.7812rem] text-muted">
          <Pencil aria-hidden="true" size={14} className="text-gold-bright" />
          <span className="min-w-0 flex-1 truncate">Փոփոխում եք՝ {editing.body}</span>
          <button type="button" className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted" aria-label="Չեղարկել" onClick={() => { setEditing(null); setText(""); }}><X aria-hidden="true" size={16} /></button>
        </div>
      )}

      {recording ? (
        <div className="relative flex shrink-0 items-center gap-3 border-t border-edge bg-[color-mix(in_srgb,var(--page-bg)_86%,transparent)] px-3 pb-[calc(env(safe-area-inset-bottom,0px)+8px)] pt-2">
          <button type="button" className={iconButton} aria-label="Չեղարկել" onClick={() => stopRecording(true)}><X aria-hidden="true" size={20} /></button>
          <span className="size-3 animate-pulse rounded-full bg-[#ef4444]" aria-hidden="true" />
          <span className="flex-1 text-[0.9375rem] tabular-nums">{duration((Date.now() - recording.started) / 1000)}</span>
          <button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-[rgb(217_181_111/85%)] text-[#2a1d10]" aria-label="Ուղարկել ձայնագրությունը" onClick={() => stopRecording(false)}>
            <Square aria-hidden="true" size={16} fill="currentColor" />
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="relative flex shrink-0 items-end gap-1.5 border-t border-edge bg-[color-mix(in_srgb,var(--page-bg)_86%,transparent)] px-2 pb-[calc(env(safe-area-inset-bottom,0px)+8px)] pt-2">
          {!editing && (
            <>
              <button type="button" className={`${iconButton} mb-0.5`} aria-label="Նկար ուղարկել" onClick={() => fileRef.current?.click()}><ImagePlus aria-hidden="true" size={21} /></button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => { void pickImage(event.target.files?.[0]); event.target.value = ""; }} />
            </>
          )}
          <textarea
            ref={inputRef}
            className="min-h-[44px] flex-1 resize-none overflow-y-auto rounded-card border border-edge bg-control px-4 py-[10px] text-[1rem] leading-[1.4] text-ink outline-none focus:border-[rgb(217_181_111/48%)]"
            rows={1}
            value={text}
            maxLength={MESSAGE_MAX}
            placeholder="Նամակ…"
            aria-label="Նամակ"
            autoComplete="off"
            onChange={(event) => onType(event.target.value)}
            onKeyDown={onKeyDown}
          />
          {text.trim() || editing ? (
            <button type="submit" disabled={!text.trim()} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-[rgb(217_181_111/85%)] text-[#2a1d10] disabled:opacity-40" aria-label={editing ? "Պահել փոփոխությունը" : "Ուղարկել"}>
              {editing ? <Check aria-hidden="true" size={20} /> : <SendHorizontal aria-hidden="true" size={20} />}
            </button>
          ) : (
            <button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-[rgb(217_181_111/85%)] text-[#2a1d10]" aria-label="Ձայնագրել" onClick={() => void startRecording()}>
              <Mic aria-hidden="true" size={20} />
            </button>
          )}
        </form>
      )}
    </>
  );
}

// Ինչ է անում այս ֆայլը. անձնական չատի ներքևի մասը (նամակ գրելը, նկար, ձայնագրություն)։ Ցույց է տալիս private-chat.tsx-ը։
