import type { ChatReply } from "../../utils/private-chat";
import { replyText } from "./chat-format";

/** Մեջբերումը նամակի վերևում. սեղմելիս՝ գնալ բուն նամակին։ */
export function ReplyQuote({ reply, mine, otherName, onJump }: { reply: ChatReply; mine: boolean; otherName: string; onJump: (id: number) => void }) {
  return (
    <button type="button" className="mb-1.5 block w-full min-w-[120px] cursor-pointer rounded-control border-0 border-l-[3px] border-solid border-[rgb(217_181_111/80%)] bg-[rgb(0_0_0/7%)] px-2 py-1 text-left"
      onClick={(event) => { event.stopPropagation(); onJump(reply.id); }}>
      <strong className="block truncate text-[0.75rem] text-gold-bright">{mine ? "Դուք" : otherName}</strong>
      <span className="line-clamp-2 block text-[0.7812rem] leading-snug text-muted">{replyText(reply)}</span>
    </button>
  );
}

// Ինչ է անում այս ֆայլը. նամակի վերևի մեջբերումը (ում պատասխանեց), անձնական չատում (chat-message.tsx)։
