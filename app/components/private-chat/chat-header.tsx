import { ArrowLeft, Bell, Settings2 } from "lucide-react";
import { Link } from "react-router";

import { STATUS_COLOR } from "../chat-socket";
import type { ChatPresence } from "../../utils/private-chat";
import { enablePushNotifications } from "../../utils/web-push";
import { iconButton } from "./chat-format";

/** Չատի վերնագիրը. մյուսի անունը, լույսը (🟢🟡🔴), «գրում է…», 🔔 և կարգավորման կոճակը։ */
export function ChatHeader({ otherName, presence, typing, subtitle, canAskPush, setCanAskPush, setNotice, settingsOpen, setSettingsOpen }: {
  otherName: string; presence: ChatPresence; typing: boolean; subtitle: string;
  canAskPush: boolean; setCanAskPush: (value: boolean) => void; setNotice: (value: string) => void;
  settingsOpen: boolean; setSettingsOpen: (value: boolean) => void;
}) {
  return (
    <header className="relative flex shrink-0 bg-[color-mix(in_srgb,var(--page-bg)_80%,transparent)] items-center gap-2 border-b border-edge px-2 pb-2 pt-[calc(var(--tg-inset-top,0px)+8px)]">
      <Link to="/" className="grid size-10 place-items-center rounded-full text-gold-bright" aria-label="Գրադարան"><ArrowLeft aria-hidden="true" size={21} /></Link>
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-[rgb(217_181_111/40%)] bg-[rgb(217_181_111/14%)] text-[1rem] font-bold text-gold-bright">
        {otherName.trim().charAt(0).toUpperCase() || "…"}
        <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-[var(--page-bg)]" style={{ background: STATUS_COLOR[presence.status] }}
          title={presence.status === "chat" ? "Չատում է" : presence.status === "app" ? "Կայքում է, բայց ոչ չատում" : "Փակել է"} />
      </span>
      <div className="grid min-w-0 flex-1">
        <strong className="truncate text-[1rem]">{otherName}</strong>
        <span className={`h-[17px] truncate text-[0.7812rem] ${typing || presence.status === "chat" ? "text-gold-bright" : "text-muted"}`}>{subtitle}</span>
      </div>
      {canAskPush && (
        <button type="button" className={iconButton} aria-label="Միացնել ծանուցումները (առանց ձայնի)"
          onClick={() => void enablePushNotifications().then((on) => { setCanAskPush(!on); setNotice(on ? "Ծանուցումները միացված են՝ առանց ձայնի և առանց տեքստի։" : Notification.permission === "denied" ? "Այս բրաուզերում ծանուցումներն արգելված են. թույլատրեք կայքի կարգավորումներում (հասցեի տողի կողքի նշանը)։" : "Այս բրաուզերը ծանուցումներ չի ընդունում. փորձեք Chrome-ում կամ Safari-ում, կամ բացեք Telegram-ով։"); })}>
          <Bell aria-hidden="true" size={19} />
        </button>
      )}
      <button type="button" className={iconButton} aria-label="Կարգավորում" onClick={() => setSettingsOpen(!settingsOpen)}>
        <Settings2 aria-hidden="true" size={19} />
      </button>
    </header>
  );
}

// Ինչ է անում այս ֆայլը. անձնական չատի վերնագիրը (անուն, կարգավիճակ, ծանուցում, կարգավորում)։ Ցույց է տալիս private-chat.tsx-ը։
