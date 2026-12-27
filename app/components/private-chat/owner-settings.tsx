import { Trash2 } from "lucide-react";
import { Form, useNavigation } from "react-router";

import { fieldControl, fieldHint, fieldLabel } from "../ui-styles";
import type { ChatDiagnostics } from "../../utils/private-chat";
import { dayLabel, timeOf } from "./chat-format";

/** Միայն տիրոջ համար. ով է երկրորդ կողմը և ամբողջ զրույցի ջնջումը։ */
export function OwnerSettings({ recipient, diagnostics, actionData, onClear }: { recipient: string | null; diagnostics: ChatDiagnostics | null; actionData?: { error?: string; saved?: string }; onClear: () => void }) {
  const busy = useNavigation().state !== "idle";
  return (
    <div className="mx-3 my-2 grid gap-3 rounded-button border border-edge bg-subtle p-3">
      {diagnostics && <ChatCheck diagnostics={diagnostics} />}
      <Form method="post" className="grid gap-3">
        <label className={fieldLabel}>Զրույցի երկրորդ կողմը (Gmail կամ @Telegram username, ստորակետով՝ մի քանիսը)
          <input className={fieldControl} name="recipient" defaultValue={recipient ?? ""} required maxLength={300} placeholder="anun@gmail.com" autoComplete="off" />
        </label>
        <p className={fieldHint}>Զրույցը տեսնում եք միայն դուք (Ձեր գլխավոր հաշիվներով) և այս մարդը։ Մյուս ադմինները՝ ոչ։ Նամակներ ունենալուց հետո ուրիշի փոխել չի կարելի։</p>
        {actionData?.error && <p className="m-0 text-[0.8125rem] font-semibold text-danger" role="alert">{actionData.error}</p>}
        {actionData?.saved && <p className="m-0 text-[0.8125rem] font-semibold text-gold-bright" role="status">{actionData.saved}</p>}
        <button type="submit" disabled={busy} className="min-h-11 cursor-pointer rounded-full border border-[rgb(217_181_111/45%)] bg-[rgb(217_181_111/18%)] px-5 text-[0.875rem] font-bold text-gold-bright disabled:opacity-60">
          {busy ? "Պահվում է…" : "Պահել ստացողին"}
        </button>
      </Form>
      <button type="button" className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[rgb(205_70_55/45%)] bg-[rgb(205_70_55/10%)] px-5 text-[0.875rem] font-bold text-[rgb(190_60_45)]"
        onClick={() => {
          const answer = window.prompt("Ամբողջ զրույցը (նամակներ, նկարներ, ձայնագրություններ) կջնջվի երկուսի մոտ էլ, վերադարձնել հնարավոր չի լինի։ Հաստատելու համար գրեք՝ ՋՆՋԵԼ");
          if (answer?.trim().toUpperCase() === "ՋՆՋԵԼ") onClear();
        }}>
        <Trash2 aria-hidden="true" size={16} /> Ջնջել ամբողջ զրույցը
      </button>
    </div>
  );
}

/** Տիրոջ «Ստուգում»-ը. ✓/✗ տողեր, որ տերը ինքը տեսնի, թե ինչպես է կարգավորված (նամակների տեքստ չկա)։ */
function ChatCheck({ diagnostics: d }: { diagnostics: ChatDiagnostics }) {
  const line = (ok: boolean | null, text: string, hint?: string) => (
    <li className="flex gap-2 text-[0.8125rem] leading-snug">
      <span aria-hidden="true">{ok === null ? "•" : ok ? "✅" : "⚠️"}</span>
      <span>{text}{hint ? <span className="block text-[0.75rem] text-muted">{hint}</span> : null}</span>
    </li>
  );
  const seen = d.recipientLastSeen ? `${dayLabel(d.recipientLastSeen)}, ${timeOf(d.recipientLastSeen)}` : "";
  return (
    <div className="grid gap-2">
      <strong className="text-[0.875rem]">Ստուգում</strong>
      <ul className="m-0 grid list-none gap-1.5 p-0">
        {line(d.recipientAccounts.length > 0,
          d.recipientAccounts.length ? `Ստացողը՝ ${d.recipientAccounts.map((account) => `${account.name || "—"} (${account.kind === "google" ? "Google" : "Telegram"}՝ ${account.label})`).join(", ")}` : "Ստացողը նշված չէ",
          d.recipientAccounts.length ? "Նրա նամակները կհասնեն միայն այս հաշիվ(ներ)ով մտնելիս։" : "Ներքևում գրեք նրա Gmail-ը և պահեք։")}
        {line(d.recipientAccounts.some((account) => account.kind === "telegram") || d.recipientTelegram, "Telegram-ով (Mini App) մուտք",
          d.recipientAccounts.some((account) => account.kind === "telegram") || d.recipientTelegram ? "Նա կարող է բացել նաև Telegram-ից։" : "Եթե նա կայքը բացում է Telegram-ից, իսկ Telegram-ը կապված չէ իր Google-ին, ներքևում ստորակետով ավելացրեք նրա @username-ը։")}
        {line(d.recipientConnected, d.recipientConnected ? `Նա արդեն մտել է չատ/կայք${d.recipientStatus !== "away" ? " (հիմա՝ ներսում է)" : seen ? ` (վերջին անգամ՝ ${seen})` : ""}` : "Նա դեռ չի մտել կայք այս հաշվով",
          d.recipientConnected ? undefined : "Երբ առաջին անգամ մտնի, լույսը կվառվի, և ձեզ կգա ծանուցում։")}
        {line(d.recipientTelegram || d.recipientPush > 0, `Ծանուցումներ նրան՝ ${[d.recipientTelegram ? "Telegram բոտ" : "", d.recipientPush ? `բրաուզեր (${d.recipientPush})` : ""].filter(Boolean).join(", ") || "դեռ ոչ մի տեղ"}`,
          d.recipientTelegram || d.recipientPush ? undefined : "Նա ծանուցում կստանա, երբ բացի բոտը Telegram-ում կամ չատում սեղմի 🔔։ Մինչ այդ նամակները կսպասեն չատում։")}
        {line(d.ownerTelegram || d.ownerPush > 0, `Ծանուցումներ ձեզ՝ ${[d.ownerTelegram ? "Telegram բոտ" : "", d.ownerPush ? `բրաուզեր (${d.ownerPush})` : ""].filter(Boolean).join(", ") || "դեռ ոչ մի տեղ"}`,
          d.ownerTelegram || d.ownerPush ? undefined : "Բացեք չատը Telegram-ից (բոտի «Բացել») կամ սեղմեք 🔔։")}
        {line(null, d.presenceNotify ? "«Նա կայքում է» ծանուցումը՝ միացված" : "«Նա կայքում է» ծանուցումը՝ անջատված")}
      </ul>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. միայն տիրոջ համար՝ «Ստուգում», ստացողի ընտրություն և ամբողջ զրույցի ջնջում (private-chat.tsx)։
