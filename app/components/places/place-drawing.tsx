import { Check, Copy, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { Form, useSubmit } from "react-router";

import { DRAWING_SOURCE_MAX_BYTES, photoName, toMapDrawing } from "../../utils/image-webp";
import { placeMediaUrl } from "../../utils/places";
import { panelSection, smallButton } from "../ui-styles";

/** Այս տեքստը թիմը տալիս է ChatGPT-ին եկեղեցու լուսանկարի հետ, որ բոլոր գծանկարները միատեսակ լինեն։ */
const DRAWING_PROMPT = "Using the attached photo, draw this church as an illustration for a vintage illustrated tourist map of Armenia: full-color drawing with fine dark ink outlines and soft watercolor shading, keeping the real colors of the stone, roof and details from the photo, three-quarter view showing the whole building, no people, no trees, no sky, no text, only a thin ground line. Transparent background, PNG, square 1024×1024, the building centered and filling about 85% of the canvas.";

/** Գծանկարը վերբեռնելու կոճակը. ընտրելուն պես նկարը փոքրանում է բրաուզերում և ուղարկվում։ */
function DrawingUpload({ label, busy }: { label: string; busy: boolean }) {
  const submit = useSubmit();
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (file.size > DRAWING_SOURCE_MAX_BYTES) { setError("Գծանկարը շատ մեծ է (առավելագույնը 20 ՄԲ)։"); return; }
    setPreparing(true);
    const blob = await toMapDrawing(file);
    setPreparing(false);
    if (!blob) { setError("Նկարը չի բացվում։ Պահեք այն PNG և փորձեք նորից։"); return; }
    const form = new FormData();
    form.set("intent", "icon");
    form.set("icon", blob, photoName(blob));
    void submit(form, { method: "post", encType: "multipart/form-data", preventScrollReset: true });
  };
  const off = busy || preparing;
  return (
    <>
      <label className={`${smallButton} ${off ? "opacity-60" : ""}`}>
        <Upload aria-hidden="true" size={14} /> {off ? "Վերբեռնվում է…" : label}
        <input className="sr-only" type="file" accept="image/png,image/webp" disabled={off}
          onChange={(event) => { const input = event.currentTarget; void pick(input.files?.[0]).finally(() => { input.value = ""; }); }} />
      </label>
      {error ? <span className="text-[0.7812rem] text-danger" role="alert">{error}</span> : null}
    </>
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
          <DrawingUpload label={icon ? "Փոխել գծանկարը (PNG)" : "Վերբեռնել գծանկարը (PNG)"} busy={busy} />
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
