// «Վիդեո»՝ գցել վիդեոն ու նկարները, հավաքել սկանը։
import { Film, ImagePlus, ScanLine, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Panel } from "./bits";
import { ScanTools } from "./scan-tools";
import { server } from "./server";
import { store, useStore } from "./store";
import type { Media } from "./types";

const STAGES = { frames: "Ընտրում եմ հստակ կադրերը", build: "Հավաքում եմ 3D-ն", pack: "Պատրաստում եմ ցույց տալու համար" } as const;
const QUALITY = [["fast", "Արագ փորձ"], ["normal", "Սովորական"], ["fine", "Մանրակրկիտ"]] as const;
const size = (bytes: number) => (bytes > 1e9 ? `${(bytes / 1e9).toFixed(1)} ԳԲ` : `${Math.max(1, Math.round(bytes / 1e6))} ՄԲ`);
const minutes = (since: number) => Math.floor((Date.now() - since) / 60_000);

export function Scan({ onClose }: { onClose: () => void }) {
  const { project, space, job } = useStore(), id = project!.id, scan = project!.scans[space];
  const [items, setItems] = useState<Media[]>([]), [quality, setQuality] = useState("normal"), [sending, setSending] = useState<{ name: string; part: number } | null>(null), [over, setOver] = useState(false), pick = useRef<HTMLInputElement>(null);
  const load = useCallback(() => server.media(id).then((found) => setItems(found.items)).catch((error: Error) => store.say(error.message)), [id]);
  useEffect(() => { void load(); }, [load]);
  const busy = Boolean(job.busy);

  const send = async (files: FileList | File[]) => {
    for (const file of files) { setSending({ name: file.name, part: 0 }); try { await server.upload(id, space, file, (part) => setSending({ name: file.name, part })); } catch (error) { store.say((error as Error).message); break; } }
    setSending(null);
    await load();
  };
  const start = () => server.scan(id, space, quality).then((next) => store.set({ job: next })).catch((error: Error) => store.say(error.message));
  const mine = items.filter((item) => item.space === space), where = space === "out" ? "դրսի" : "ներսի";
  return (
    <Panel title={space === "out" ? "Դրսի վիդեո և նկարներ" : "Ներսի վիդեո և նկարներ"} text="Mac-ն ինքն է դրանցից հավաքում 3D սկանը։ Դու վրայից կառուցում ես մաքուր մոդելը։" onClose={onClose}>
      <button type="button" className="drop" data-over={over} onClick={() => pick.current?.click()} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(event) => { event.preventDefault(); setOver(false); void send([...event.dataTransfer.files]); }}>
        <ImagePlus /><b>{sending ? `Ուղարկում եմ՝ ${Math.round(sending.part * 100)}%` : "Ընտրիր կամ այստեղ գցիր"}</b><span>{sending?.name ?? "Վիդեո կամ նկարներ, քանիսն ուզես"}</span>
      </button>
      <input ref={pick} type="file" accept="video/*,image/*" multiple hidden onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (files.length) void send(files); }} />
      {mine.length > 0 && <ul className="media">{mine.map((item) => <li key={item.name}><Film /><span>{item.name}</span><small>{size(item.size)}</small><button type="button" className="round" disabled={busy} aria-label={`Հանել՝ ${item.name}`} onClick={() => void server.removeMedia(id, item).then(load)}><Trash2 /></button></li>)}</ul>}
      {!mine.length && <details className="tips" open><summary>Ինչպե՞ս նկարել</summary><ul>{space === "out"
        ? <><li>Դանդաղ քայլիր եկեղեցու շուրջը՝ լրիվ մեկ շրջան։</li><li>Հետո ևս մեկ շրջան՝ ավելի մոտիկից։</li><li>Ամպամած օրն ավելի լավ է, ստվեր չի լինում։</li><li>Տանիքի համար պետք է դրոն կամ բարձր տեղ։</li></>
        : <><li>Քայլիր պատերի երկայնքով՝ դեմքով դեպի դիմացի պատը։</li><li>Մի՛ պտտվիր մեկ տեղում կանգնած։</li><li>Վառիր բոլոր լույսերը։</li><li>Առանձին անցիր՝ հեռախոսը մի քիչ վեր պահած, առաստաղի համար։</li></>}</ul></details>}
      {busy && !job.other && <div className="work"><b>{STAGES[job.stage as keyof typeof STAGES] ?? "Աշխատում եմ"}՝ {Math.round((job.part ?? 0) * 100)}%</b><progress value={job.part} max={1} /><p>{minutes(job.since!) < 1 ? "Հենց նոր սկսվեց" : `Անցել է ${minutes(job.since!)} րոպե`}։ Կարող ես փակել պատուհանը և շարունակել հավաքել։</p><button type="button" className="soft" onClick={() => void server.stop(id)}>Կանգնեցնել</button></div>}
      {job.other && <p className="note">Հիմա ուրիշ եկեղեցու սկանն է հավաքվում։ Սպասիր, մինչև վերջանա։</p>}
      {job.stage === "error" && <p className="wrong" role="alert">{job.error}</p>}
      {mine.length > 0 && !busy && <><fieldset className="forms"><legend>Որակը</legend>{QUALITY.map(([key, name]) => <button key={key} type="button" aria-pressed={key === quality} onClick={() => setQuality(key)}>{name}</button>)}</fieldset><button type="button" className="main wide" disabled={Boolean(sending)} onClick={start}><ScanLine />{scan ? `Նորից հավաքել ${where} սկանը` : `Հավաքել ${where} սկանը`}</button></>}
      {scan && <ScanTools scan={scan} space={space} />}
    </Panel>
  );
}

// Ինչ է անում այս ֆայլը. ընդունում է վիդեոներն ու նկարները և սկսում սկանը. կանչում է editor.tsx-ը։
