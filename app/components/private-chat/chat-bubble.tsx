import { Check, CheckCheck, Clock3, CornerUpLeft, Pencil, Trash2 } from "lucide-react";

import { chatFileUrl, messageTicks, type ChatMessage, type ChatSide } from "../../utils/private-chat";
import { duration, timeOf, type ChatRow } from "./chat-format";
import { ReplyQuote } from "./reply-quote";

/** Մեկ նամակ (կամ դեռ ուղարկվող). տեքստ, նկար կամ ձայն, ժամը, ✓/✓✓ և սեղմելիս՝ Պատասխանել/Փոխել/Ջնջել։ */
export function ChatBubble({ row, side, other, read, otherName, selected, setSelected, flash, jumpTo, setViewer, reply, edit, remove }: {
  row: Exclude<ChatRow, { kind: "day" }>; side: ChatSide; other: ChatSide; read: Record<ChatSide, number>; otherName: string;
  selected: number | null; setSelected: (id: number | null) => void; flash: number | null; jumpTo: (id: number) => void;
  setViewer: (fileId: number | null) => void; reply: (message: ChatMessage) => void; edit: (message: ChatMessage) => void; remove: (id: number) => void;
}) {
  const message = row.kind === "message" ? row.message : null;
  const mine = row.kind === "pending" || message?.side === side;
  const kind = row.kind === "pending" ? row.item.kind : message!.kind;
  const at = row.kind === "pending" ? row.item.at : message!.at;
  const deleted = Boolean(message?.deleted);
  const id = message?.id ?? null;
  const media = kind !== "text" && !deleted;
  return (
    <div id={id !== null ? `msg-${id}` : undefined}
      className={`flex rounded-card transition-colors duration-500 ${mine ? "justify-end" : "justify-start"} ${id !== null && flash === id ? "bg-[rgb(217_181_111/22%)]" : ""}`}>
      <div
        className={`relative max-w-[82%] rounded-card ${media ? "p-1.5" : "px-3 pb-1.5 pt-2"} leading-[1.45] shadow-[0_1px_2px_rgb(0_0_0/10%)] ${mine ? "rounded-br-chip border border-[rgb(217_181_111/45%)] bg-[color-mix(in_srgb,rgb(217_181_111)_24%,var(--page-bg))]" : "rounded-bl-chip border border-edge bg-[color-mix(in_srgb,var(--page-bg)_92%,transparent)]"}`}
        onClick={(event) => { if (id !== null && !deleted) { event.stopPropagation(); setSelected(selected === id ? null : id); } }}
      >
        {!deleted && (row.kind === "pending" ? row.item.replyTo : message!.replyTo) ? (
          <ReplyQuote reply={(row.kind === "pending" ? row.item.replyTo : message!.replyTo)!} mine={(row.kind === "pending" ? row.item.replyTo : message!.replyTo)!.side === side}
            otherName={otherName} onJump={jumpTo} />
        ) : null}
        {deleted ? <span className="italic text-faint">Նամակը ջնջված է</span>
          : kind === "image" ? (
            row.kind === "pending"
              ? <img className="block max-h-[320px] max-w-[260px] rounded-control opacity-60" src={row.item.preview} alt="" />
              : <button type="button" className="block cursor-zoom-in border-0 bg-transparent p-0" onClick={(event) => { event.stopPropagation(); setViewer(message!.fileId); }}>
                <img className="block max-h-[320px] max-w-[260px] rounded-control bg-subtle object-cover" src={chatFileUrl(message!.fileId!)} alt="Նկար" loading="lazy"
                  style={message!.meta?.w && message!.meta.h ? { aspectRatio: `${message!.meta.w} / ${message!.meta.h}`, width: Math.min(260, message!.meta.w) } : undefined} />
              </button>
          )
          : kind === "audio" ? (
            row.kind === "pending"
              ? <span className="block px-2 py-2 text-[0.8125rem] text-muted">🎙 Ուղարկվում է…</span>
              : <audio className="block h-10 w-[240px] max-w-full" controls preload="metadata" src={chatFileUrl(message!.fileId!)} onClick={(event) => event.stopPropagation()} />
          )
          : <span className="whitespace-pre-wrap break-words">{row.kind === "pending" ? row.item.body : message!.body}</span>}
        <span className={`float-right ml-2 mt-1.5 inline-flex translate-y-0.5 items-center gap-0.5 text-[0.6875rem] text-faint ${media ? "px-1.5" : ""}`}>
          {message?.editedAt && !deleted ? <span className="mr-1 italic">փոփոխված</span> : null}
          {kind === "audio" && message?.meta?.duration ? <span className="mr-1">{duration(message.meta.duration)}</span> : null}
          {timeOf(at)}
          {mine && !deleted && (row.kind === "pending"
            ? <Clock3 aria-label="Ուղարկվում է" size={13} />
            : messageTicks(message!, read[other]) === "read"
              ? <CheckCheck aria-label="Կարդացել է" size={15} className="text-gold-bright" />
              : <Check aria-label="Ուղարկված է" size={15} />)}
        </span>
        {id !== null && selected === id && (
          <span className={`absolute -top-10 z-10 flex gap-1.5 ${mine ? "right-0" : "left-0"}`}>
            <button type="button" className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-edge bg-[var(--page-bg)] px-3 py-1.5 text-[0.7812rem] font-bold text-gold-bright shadow-md" onClick={(event) => { event.stopPropagation(); reply(message!); }}>
              <CornerUpLeft aria-hidden="true" size={14} /> Պատասխանել
            </button>
            {mine && kind === "text" && (
              <button type="button" className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-edge bg-[var(--page-bg)] px-3 py-1.5 text-[0.7812rem] font-bold text-ink shadow-md" onClick={(event) => { event.stopPropagation(); edit(message!); }}>
                <Pencil aria-hidden="true" size={14} /> Փոխել
              </button>
            )}
            {mine && (
              <button type="button" className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[rgb(205_70_55/45%)] bg-[var(--page-bg)] px-3 py-1.5 text-[0.7812rem] font-bold text-[rgb(190_60_45)] shadow-md" onClick={(event) => { event.stopPropagation(); remove(id); }}>
                <Trash2 aria-hidden="true" size={14} /> Ջնջել
              </button>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. անձնական չատի մեկ նամակի պղպջակը։ Ցույց է տալիս private-chat.tsx-ը՝ ամեն տողի համար։
