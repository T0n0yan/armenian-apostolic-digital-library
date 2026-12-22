import { useEffect, useRef, useState } from "react";

import { fieldControl, fieldLabel } from "../ui-styles";
import { CHAT_BACKGROUND_PATH, FONT_MAX, FONT_MIN, NICK_MAX, type ChatSettings } from "../../utils/private-chat";

/** Երկուսի համար. ինչպես եմ տեսնում մյուսի անունը և տեքստի չափը։ */
export function ChatPreferences({ settings, owner, placeholder, onSave, onPreview, onBackground, onReset }: {
  settings: ChatSettings; placeholder: string;
  owner: boolean;
  onSave: (next: { nick: string; font: number; bgOpacity: number; notifyPresence: boolean }) => void;
  onPreview: (opacity: number | null) => void; onBackground: (file: File | undefined) => void; onReset: () => void;
}) {
  const [nick, setNick] = useState(settings.nick);
  const [font, setFont] = useState(settings.font);
  const [opacity, setOpacity] = useState(settings.bgOpacity);
  const [notifyPresence, setNotifyPresence] = useState(settings.notifyPresence);
  const backgroundRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setNick(settings.nick); setFont(settings.font); setOpacity(settings.bgOpacity); setNotifyPresence(settings.notifyPresence); }, [settings]);
  const step = (delta: number) => setFont((value) => Math.min(FONT_MAX, Math.max(FONT_MIN, value + delta)));
  return (
    <form className="mx-3 mt-2 grid gap-3 rounded-button border border-edge bg-subtle p-3" onSubmit={(event) => { event.preventDefault(); onSave({ nick: nick.trim(), font, bgOpacity: opacity, notifyPresence }); }}>
      <label className={fieldLabel}>Ինչ անունով տեսնեմ նրան
        <input className={fieldControl} value={nick} onChange={(event) => setNick(event.target.value)} maxLength={NICK_MAX} placeholder={placeholder || "Անուն"} autoComplete="off" />
      </label>
      <div className="grid gap-2">
        <span className="text-[0.8125rem] font-[720]">Տեքստի չափը</span>
        <div className="flex items-center gap-3">
          <button type="button" className="grid size-10 cursor-pointer place-items-center rounded-full border border-edge bg-[var(--page-bg)] text-[0.875rem] font-bold text-ink" aria-label="Փոքրացնել" onClick={() => step(-1)}>A−</button>
          <span className="flex-1 rounded-control border border-edge bg-[var(--page-bg)] px-3 py-2 text-center" style={{ fontSize: `${font}px` }}>Բարև 🙂</span>
          <button type="button" className="grid size-10 cursor-pointer place-items-center rounded-full border border-edge bg-[var(--page-bg)] text-[1.0625rem] font-bold text-ink" aria-label="Մեծացնել" onClick={() => step(1)}>A+</button>
        </div>
      </div>
      <div className="grid gap-2">
        <span className="text-[0.8125rem] font-[720]">Ֆոնը (տեսնում եք միայն դուք)</span>
        <div className="flex items-center gap-3">
          <span className="block h-16 w-11 shrink-0 rounded-chip border border-edge bg-cover bg-center" style={{ backgroundImage: `url(${CHAT_BACKGROUND_PATH}?v=${settings.background ?? 0})` }} aria-hidden="true" />
          <div className="grid flex-1 gap-1.5">
            <button type="button" className="min-h-10 cursor-pointer rounded-full border border-edge bg-[var(--page-bg)] px-3 text-[0.8125rem] font-bold text-ink" onClick={() => backgroundRef.current?.click()}>Ընտրել իմ նկարը</button>
            {settings.background !== null && (
              <button type="button" className="min-h-9 cursor-pointer rounded-full border-0 bg-transparent px-3 text-[0.7812rem] text-muted underline" onClick={onReset}>Վերադարձնել ընդհանուր ֆոնը</button>
            )}
          </div>
          <input ref={backgroundRef} type="file" accept="image/*" hidden onChange={(event) => { onBackground(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
        <label className="grid gap-1 text-[0.7812rem] text-muted">Որքան երևա՝ {Math.round(opacity * 100)}%
          <input type="range" min={5} max={80} step={1} value={Math.round(opacity * 100)} className="w-full accent-[rgb(217_181_111)]"
            onChange={(event) => { const value = Number(event.target.value) / 100; setOpacity(value); onPreview(value); }} />
        </label>
      </div>
      {owner && (
        <label className="flex cursor-pointer items-start gap-2.5 text-[0.8125rem] leading-snug">
          <input type="checkbox" className="mt-0.5 size-4 accent-[rgb(217_181_111)]" checked={notifyPresence} onChange={(event) => setNotifyPresence(event.target.checked)} />
          <span>Ծանուցել ինձ, երբ նա բացում է կայքը <span className="block text-[0.75rem] text-muted">Առանց ձայնի, ոչ ավելի հաճախ, քան 20 րոպեն մեկ</span></span>
        </label>
      )}
      <button type="submit" className="min-h-11 cursor-pointer rounded-full border border-[rgb(217_181_111/45%)] bg-[rgb(217_181_111/18%)] px-5 text-[0.875rem] font-bold text-gold-bright">Պահել</button>
    </form>
  );
}

// Ինչ է անում այս ֆայլը. չատի կարգավորումները (անուն, տեքստի չափ, ֆոն, ծանուցում)։ Բացում է private-chat.tsx-ը։
