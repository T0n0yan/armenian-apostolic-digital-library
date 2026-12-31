import { Check, Copy, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { Form } from "react-router";

import { placeMediaUrl } from "../../utils/places";
import { panelSection, smallButton } from "../ui-styles";

/** What the team gives ChatGPT with a church's photo, so every map drawing comes out alike. */
const DRAWING_PROMPT = "Using the attached photo, draw this church as an illustration for a vintage illustrated tourist map of Armenia: black ink pen drawing with fine hatching for shadows, three-quarter view showing the whole building, no people, no trees, no sky, no text, only a thin ground line. Transparent background, PNG, square 1024×1024, the building centered and filling about 85% of the canvas.";

/**
 * An Armenian «choose file» button (the browser's own reads «Choose File»): picking files sends the
 * form at once.
 */
function UploadButton({ name, intent, accept, multiple, label, icon, disabled }: { name: string; intent: string; accept: string; multiple?: boolean; label: string; icon: React.ReactNode; disabled: boolean }) {
  return (
    <Form method="post" preventScrollReset encType="multipart/form-data">
      <input type="hidden" name="intent" value={intent} />
      <label className={`${smallButton} ${disabled ? "opacity-60" : ""}`}>
        {icon} {disabled ? "Վերբեռնվում է…" : label}
        <input className="sr-only" type="file" name={name} accept={accept} multiple={multiple} disabled={disabled}
          onChange={(event) => { if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit(); }} />
      </label>
    </Form>
  );
}

/** «Գծանկար քարտեզի համար». նախադիտումը, վերբեռնելը, հեռացնելը և ChatGPT-ի տեքստը։ */
export function PlaceDrawing({ icon, busy }: { icon: string | null; busy: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <section className={`${panelSection} grid gap-3`}>
      <h2 className="m-0 text-[1rem] font-bold text-ink">Գծանկար քարտեզի համար</h2>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-28 place-items-center rounded-button bg-[#efe3c8]">
          {icon ? <img className="size-24 object-contain" src={placeMediaUrl(icon)} alt="" /> : <span className="px-2 text-center text-[0.75rem] text-[#7a5a3a]">Դեռ չկա. քարտեզում կերևա կլոր լուսանկարը</span>}
        </span>
        <div className="grid gap-2">
          <UploadButton name="icon" intent="icon" accept="image/png,image/webp" label={icon ? "Փոխել գծանկարը (PNG)" : "Վերբեռնել գծանկարը (PNG)"} icon={<Upload aria-hidden="true" size={14} />} disabled={busy} />
          {icon ? <Form method="post" preventScrollReset><button className={smallButton} type="submit" name="intent" value="remove-icon" disabled={busy}><Trash2 aria-hidden="true" size={14} /> Հեռացնել գծանկարը</button></Form> : null}
        </div>
      </div>
      <div className="grid gap-2 rounded-button bg-subtle p-3">
        <p className="m-0 text-[0.8125rem] leading-relaxed text-muted">Ինչպես ստանալ գծանկարը. բացեք ChatGPT-ն, կցեք եկեղեցու լավ լուսանկարը (ամբողջ շենքը երևա), տեղադրեք այս տեքստը և ուղարկեք։ Ստացված PNG-ն վերբեռնեք վերևում։ Նույն տեքստով բոլոր եկեղեցիները կստացվեն միատեսակ։</p>
        <p className="m-0 select-all rounded-control bg-control p-2.5 font-mono text-[0.75rem] leading-relaxed text-ink">{DRAWING_PROMPT}</p>
        <button className={`${smallButton} w-fit`} type="button" onClick={() => navigator.clipboard?.writeText(DRAWING_PROMPT).then(() => setCopied(true), () => undefined)}>
          {copied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={14} />} {copied ? "Պատճենվեց" : "Պատճենել տեքստը"}
        </button>
      </div>
    </section>
  );
}

// Ինչ է անում այս ֆայլը. ադմինի սրբավայրի էջի «Գծանկար քարտեզի համար» բաժինը։
// Կանչում է app/routes/admin-place.tsx-ը։
