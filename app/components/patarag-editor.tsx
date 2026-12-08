// Պատարագամատույցի խմբագրիչ (միայն staging, գլխավոր ադմին)։ Ամեն փոփոխություն միանգամից պահվում է որպես նոր տարբերակ։
import { ArrowDown, ArrowUp, History, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { BottomSheet } from "./bottom-sheet";
import { fieldControl, fieldHint, fieldLabel } from "./ui-styles";
import { type BookRow, type Music, SIGNS } from "../utils/patarag-book";
import { KIND_LABEL, linesToText, newRow, parasToText, textToLines, textToParas, WHO_CHOICES, type RowKind } from "../utils/patarag-edit";

const tool = "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-button border border-edge bg-subtle px-2.5 text-[12.5px] font-semibold text-ink disabled:opacity-40";
const button = "min-h-11 cursor-pointer rounded-button border border-edge bg-subtle px-4 text-[14px] font-semibold text-ink disabled:opacity-50";
const primary = "min-h-11 cursor-pointer rounded-button border-0 bg-gold px-5 text-[14px] font-semibold text-[#1d1408] disabled:opacity-50";
const area = `${fieldControl} min-h-28 font-book text-[15px] leading-relaxed`;

/** Տողի տակ՝ խմբագրել, տեղափոխել, ավելացնել ներքևում, ջնջել։ */
export function RowTools({ index, count, onEdit, onMove, onAdd, onDelete }: {
  index: number; count: number; onEdit: () => void; onMove: (step: -1 | 1) => void; onAdd: () => void; onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 border-t border-dashed border-edge px-4 py-2" data-editor-tools>
      <button type="button" className={tool} onClick={onEdit}><Pencil aria-hidden="true" size={13} />Խմբագրել</button>
      <button type="button" className={tool} onClick={() => onMove(-1)} disabled={index === 0} aria-label="Տեղափոխել վերև"><ArrowUp aria-hidden="true" size={14} /></button>
      <button type="button" className={tool} onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Տեղափոխել ներքև"><ArrowDown aria-hidden="true" size={14} /></button>
      <button type="button" className={tool} onClick={onAdd} title="Ավելացնել նոր տող այս տողի տակ"><Plus aria-hidden="true" size={14} />Ավելացնել</button>
      <button type="button" className={`${tool} text-[#b3261e]`} onClick={onDelete} aria-label="Ջնջել տողը"><Trash2 aria-hidden="true" size={14} /></button>
    </div>
  );
}

/** Խմբագրման գոտի. վիճակը, պատմությունը, դուրս գալը։ */
export function EditorBar({ status, version, onHistory, onExit }: { status: string; version: number; onHistory: () => void; onExit: () => void }) {
  return (
    <div className="paper-card mt-3 flex flex-wrap items-center gap-2 rounded-card border border-[rgb(217_181_111/60%)] px-3 py-2 text-[13px]" role="status">
      <span className="min-w-0 flex-1 text-muted"><b className="text-ink">Խմբագրման ռեժիմ</b> · {status || (version ? `պահված է, տարբերակ ${version}` : "դեռ փոփոխություն չկա")}</span>
      <button type="button" className={tool} onClick={onHistory}><History aria-hidden="true" size={14} />Պատմություն</button>
      <button type="button" className={tool} onClick={onExit}>Ավարտել</button>
    </div>
  );
}

/** Նոր տողի տեսակի ընտրություն։ */
export function KindPicker({ open, onPick, onClose }: { open: boolean; onPick: (kind: RowKind) => void; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} label="Ի՞նչ ավելացնել" className="gap-2 p-4" swipeToClose>
      <h2 className="m-0 text-[15px] font-semibold text-ink">Ի՞նչ ավելացնել</h2>
      {(Object.keys(KIND_LABEL) as RowKind[]).map((kind) => (
        <button key={kind} type="button" className={`${button} text-left`} onClick={() => onPick(kind)}>{KIND_LABEL[kind]}</button>
      ))}
    </BottomSheet>
  );
}

export type MusicChange = { id: string; entry: Music } | null;

/** Նկարը փոքրացնում է մինչև 900px և դարձնում WebP (բրաուզերում), հետո վերբեռնում։ */
async function uploadPicture(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.8));
  if (!blob) throw new Error("Նկարը չհաջողվեց պատրաստել");
  const response = await fetch("/patarag-edit?upload", { method: "POST", headers: { "content-type": blob.type }, body: blob });
  const result = await response.json() as { src?: string; error?: string };
  if (!response.ok || !result.src) throw new Error(result.error ?? "Վերբեռնումը չհաջողվեց");
  return { src: result.src, w: canvas.width, h: canvas.height };
}

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className={fieldLabel}>{label}{children}{hint ? <span className={`${fieldHint} font-normal`}>{hint}</span> : null}</label>
);

/** Մեկ տողի խմբագրում (տեսակից կախված դաշտեր)։ */
export function RowEditor({ initial, music, title, onSave, onClose }: {
  initial: BookRow | null; music: Record<string, Music>; title: string;
  onSave: (row: BookRow, change: MusicChange) => void; onClose: () => void;
}) {
  const [row, setRow] = useState<BookRow | null>(initial);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [musicId, setMusicId] = useState("");
  const [musicEntry, setMusicEntry] = useState<Music>({ file: null, title: "", abc: "" });
  const [busy, setBusy] = useState("");

  useEffect(() => {
    setRow(initial);
    setBusy("");
    if (!initial) return;
    setTexts({
      g: initial.k === "say" ? parasToText(initial.g?.paras ?? []) : initial.k === "rubric" ? linesToText(initial.g) : initial.k === "h" ? initial.g ?? "" : "",
      a: initial.k === "say" ? parasToText(initial.a?.paras ?? []) : initial.k === "rubric" ? linesToText(initial.a) : initial.k === "h" || initial.k === "explain" ? initial.a ?? "" : "",
      gLabel: initial.k === "say" ? initial.g?.label ?? "" : "",
      aLabel: initial.k === "say" ? initial.a?.label ?? "" : "",
    });
    const id = initial.k === "say" ? initial.music ?? "" : "";
    setMusicId(id);
    setMusicEntry(id && music[id] ? { ...music[id], abc: music[id].abc ?? "" } : { file: null, title: "", abc: "" });
  }, [initial, music]);

  if (!row) return <BottomSheet open={false} onClose={onClose} label={title}>{null}</BottomSheet>;
  const set = (key: string) => (event: { target: { value: string } }) => setTexts((value) => ({ ...value, [key]: event.target.value }));

  const save = () => {
    let next: BookRow = row;
    let change: MusicChange = null;
    if (row.k === "say") {
      const id = musicId === "new" ? `n${Date.now().toString(36)}` : musicId;
      next = {
        ...row,
        g: { label: texts.gLabel.trim(), paras: textToParas(texts.g) },
        a: { label: texts.aLabel.trim(), paras: textToParas(texts.a) },
        ...(id ? { music: id } : {}),
      };
      if (!id) delete next.music;
      if (id) change = { id, entry: { file: null, title: musicEntry.title.trim(), ...(musicEntry.abc?.trim() ? { abc: musicEntry.abc.trim() } : {}) } };
    } else if (row.k === "rubric") next = { ...row, g: textToLines(texts.g), a: textToLines(texts.a) };
    else if (row.k === "h") next = { ...row, g: texts.g.trim(), a: texts.a.trim() };
    else if (row.k === "explain") next = { ...row, a: texts.a.trim() };
    onSave(next, change);
  };

  const pick = async (file: File | undefined) => {
    if (!file || row.k !== "image") return;
    setBusy("Նկարը վերբեռնվում է…");
    try {
      const uploaded = await uploadPicture(file);
      setRow({ ...row, ...uploaded, file: "", id: row.id || uploaded.src.split("/").pop()! });
      setBusy("");
    } catch (error) { setBusy(error instanceof Error ? error.message : "Վերբեռնումը չհաջողվեց"); }
  };

  return (
    <BottomSheet open onClose={onClose} label={title} className="!max-h-[88svh] gap-3 overflow-y-auto p-4">
      <h2 className="m-0 text-[15px] font-semibold text-ink">{title} · {KIND_LABEL[row.k]}</h2>
      {row.k === "say" ? <>
        <Field label="Ով է ասում">
          <select className={fieldControl} value={row.who} onChange={(event) => setRow({ ...row, who: event.target.value as typeof row.who })}>
            {WHO_CHOICES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Գրաբար" hint="Ամեն տող՝ առանձին պարբերություն։ **…**՝ թավ (բարձրաձայն/երգվող)։ Դատարկ տող՝ բացատ։ [[ծածուկ]]՝ ծածուկ աղոթքի նշում։">
          <input className={fieldControl} value={texts.gLabel} onChange={set("gLabel")} placeholder="Անունը գրաբար (օր.՝ Դպիրքն), դատարկ՝ ինքնաբերաբար" />
          <textarea className={area} value={texts.g} onChange={set("g")} lang="hy" />
        </Field>
        <Field label="Աշխարհաբար">
          <input className={fieldControl} value={texts.aLabel} onChange={set("aLabel")} placeholder="Անունը աշխարհաբար (օր.՝ Դպիրները)" />
          <textarea className={area} value={texts.a} onChange={set("a")} lang="hy" />
        </Field>
        <Field label="Նոտաներ («Երգվում է»)">
          <select className={fieldControl} value={musicId} onChange={(event) => {
            const id = event.target.value;
            setMusicId(id);
            setMusicEntry(id && id !== "new" && music[id] ? { ...music[id], abc: music[id].abc ?? "" } : { file: null, title: "", abc: "" });
          }}>
            <option value="">Չի երգվում (առանց նոտաների)</option>
            <option value="new">+ Նոր նոտա</option>
            {Object.entries(music).map(([id, entry]) => <option key={id} value={id}>{entry.title || id}</option>)}
          </select>
        </Field>
        {musicId ? <>
          <Field label="Նոտայի անունը"><input className={fieldControl} value={musicEntry.title} onChange={(event) => setMusicEntry({ ...musicEntry, title: event.target.value })} /></Field>
          <Field label="Նոտագրություն (ABC)" hint="Դատարկ՝ «Երգվում է» նշանը կլինի, նոտաները՝ հետո։ Նույն նոտան օգտագործող բոլոր տողերը կփոխվեն։">
            <textarea className={`${area} font-mono text-[13px]`} value={musicEntry.abc ?? ""} onChange={(event) => setMusicEntry({ ...musicEntry, abc: event.target.value })} spellCheck={false} />
          </Field>
        </> : null}
      </> : null}
      {row.k === "rubric" ? <>
        <Field label="Գրաբար" hint="Ամեն տող՝ առանձին ցուցում"><textarea className={area} value={texts.g} onChange={set("g")} lang="hy" /></Field>
        <Field label="Աշխարհաբար"><textarea className={area} value={texts.a} onChange={set("a")} lang="hy" /></Field>
      </> : null}
      {row.k === "h" ? <>
        <Field label="Մակարդակ">
          <select className={fieldControl} value={row.level} onChange={(event) => setRow({ ...row, level: Number(event.target.value) as 1 | 2 | 3 })}>
            <option value={1}>Մեծ (գլուխ)</option><option value={2}>Միջին</option><option value={3}>Փոքր</option>
          </select>
        </Field>
        <Field label="Գրաբար"><input className={fieldControl} value={texts.g} onChange={set("g")} lang="hy" /></Field>
        <Field label="Աշխարհաբար"><input className={fieldControl} value={texts.a} onChange={set("a")} lang="hy" /></Field>
      </> : null}
      {row.k === "explain" ? <Field label="Բացատրություն" hint="Կայքում բացվում է «Ի՞նչ է կատարվում» կոճակով"><textarea className={area} value={texts.a} onChange={set("a")} lang="hy" /></Field> : null}
      {row.k === "sign" ? (
        <Field label="Նշան">
          <select className={fieldControl} value={row.sign} onChange={(event) => setRow({ ...row, sign: event.target.value })}>
            {Object.entries(SIGNS).map(([sign, label]) => <option key={sign} value={sign}>{sign} {label}</option>)}
          </select>
        </Field>
      ) : null}
      {row.k === "image" ? <>
        {row.src || row.file ? <img className="mx-auto block max-h-56 w-auto rounded-button bg-white p-1" src={row.src ?? `/patarag/${row.file}.webp`} alt="" /> : null}
        <Field label={row.src || row.file ? "Փոխել նկարը" : "Ընտրել նկարը"} hint="Փոքրացվում է մինչև 900px">
          <input className={fieldControl} type="file" accept="image/*" onChange={(event) => void pick(event.target.files?.[0])} />
        </Field>
        <Field label="Նկարագրություն"><input className={fieldControl} value={row.caption} onChange={(event) => setRow({ ...row, caption: event.target.value })} /></Field>
      </> : null}
      {row.k === "secret" ? <p className="m-0 text-[13.5px] text-muted">Այս տողը ցույց է տալիս «Քահանան ծածուկ աղոթում է» նշումը։</p> : null}
      <Field label="Գրքի էջը" hint="Միայն տեղը հիշելու համար (կայքում չի երևում)">
        <input className={fieldControl} type="number" min={0} value={row.page} onChange={(event) => setRow({ ...row, page: Number(event.target.value) || 0 })} />
      </Field>
      {busy ? <p className="m-0 text-[13px] text-gold-bright" role="status">{busy}</p> : null}
      <div className="flex gap-2">
        <button type="button" className={primary} onClick={save} disabled={Boolean(busy) || (row.k === "image" && !row.src && !row.file)}>Պահպանել</button>
        <button type="button" className={button} onClick={onClose}>Չեղարկել</button>
      </div>
    </BottomSheet>
  );
}

type Version = { id: number; note: string; by: string; at: string };

/** Պատմություն. ամեն պահպանված տարբերակ, «Վերադարձնել»՝ այն դառնում է նոր տարբերակ։ */
export function HistorySheet({ open, onClose, onRestore }: { open: boolean; onClose: () => void; onRestore: (id: number) => void }) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  useEffect(() => {
    if (!open) return;
    setVersions(null);
    void fetch("/patarag-edit").then((response) => response.json() as Promise<{ versions: Version[] }>).then((data) => setVersions(data.versions)).catch(() => setVersions([]));
  }, [open]);
  const when = (at: string) => new Date(at).toLocaleString("hy-AM", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <BottomSheet open={open} onClose={onClose} label="Պատմություն" className="!max-h-[80svh] gap-2 overflow-y-auto p-4" swipeToClose>
      <h2 className="m-0 text-[15px] font-semibold text-ink">Պատմություն</h2>
      <p className="m-0 text-[12.5px] text-muted">«Վերադարձնել»՝ այդ տարբերակը դառնում է ընթացիկ (նորերը չեն ջնջվում, պատմության մեջ մնում են)։</p>
      {versions === null ? <p className="m-0 text-[13px] text-muted">Բեռնվում է…</p> : null}
      {versions?.map((version, index) => (
        <div key={version.id} className="flex items-center gap-2 rounded-button bg-subtle px-3 py-2 text-[13px]">
          <span className="min-w-0 flex-1"><b className="text-ink">{version.id}</b> · {when(version.at)} · <span className="text-muted">{version.note || "փոփոխություն"}</span></span>
          {index > 0 ? <button type="button" className={tool} onClick={() => onRestore(version.id)}>Վերադարձնել</button> : <span className="text-[12px] text-gold-bright">ընթացիկ</span>}
        </div>
      ))}
      <button type="button" className={`${tool} justify-self-start`} onClick={() => onRestore(0)}>Վերադարձնել գրքի սկզբնական տարբերակը</button>
    </BottomSheet>
  );
}

/** Ավելացնում է նոր տողը index-ից հետո (-1՝ ամենասկզբում)։ */
export function insertRow(rows: BookRow[], after: number, kind: RowKind) {
  const page = rows[Math.max(0, after)]?.page ?? 1;
  return { row: newRow(kind, page), at: after + 1 };
}
