// Պատրաստի սկանը՝ չափել, ուղղել, կտրել ավելորդը, երևալու չափը։
import { Eye, Ruler, Trash2, Triangle } from "lucide-react";
import { useState } from "react";
import { Dialog, Slider } from "./bits";
import { levelled, measured } from "./scan-layer";
import { store, useStore } from "./store";
import type { Scan, Space } from "./types";

export function ScanTools({ scan, space }: { scan: Scan; space: Space }) {
  const { ghost } = useStore(), set = (change: Partial<Scan>) => store.scan(space, { ...scan, ...change }), wide = 40;
  return (
    <div className="scan-tools">
      <h3>Սկանը</h3>
      <div className="quick">
        <button type="button" data-hot={!scan.measured} onClick={() => store.set({ mode: "measure", picks: [], sheet: null, selected: null, ghost: 1 })}><Ruler />Չափել</button>
        <button type="button" onClick={() => store.set({ mode: "level", picks: [], sheet: null, selected: null, ghost: 1 })}><Triangle />Ուղղել թեքը</button>
        <button type="button" onClick={() => store.set({ ghost: ghost > 0.05 ? 0 : 0.55 })}><Eye />{ghost > 0.05 ? "Թաքցնել" : "Ցույց տալ"}</button>
        <button type="button" className="danger" onClick={() => { store.mark(); store.scan(space, undefined); store.say("Սկանը հանված է։ «Հետ»-ը կվերադարձնի։"); }}><Trash2 />Հանել</button>
      </div>
      {!scan.measured && <p className="note">Սկանը դեռ չգիտի իր իսկական չափը։ Սեղմիր «Չափել» և նշիր մի բան, որի չափը գիտես, օրինակ՝ դռան լայնությունը։</p>}
      <Slider quiet id="scan-ghost" name="Որքա՞ն երևա" value={Math.round(ghost * 100)} min={0} max={100} step={5} unit="%" onChange={(value) => store.set({ ghost: value / 100 })} />
      <Slider id="scan-turn" name="Պտտել սկանը" value={scan.turn} min={-180} max={180} step={1} unit="°" onChange={(turn) => set({ turn })} />
      <Slider id="scan-x" name="Աջ կամ ձախ" value={scan.at[0]} min={-wide} max={wide} step={0.05} onChange={(x) => set({ at: [x, scan.at[1], scan.at[2]] })} />
      <Slider id="scan-z" name="Առաջ կամ հետ" value={scan.at[2]} min={-wide} max={wide} step={0.05} onChange={(z) => set({ at: [scan.at[0], scan.at[1], z] })} />
      <Slider id="scan-y" name="Վեր կամ վար" value={scan.at[1]} min={-20} max={20} step={0.05} onChange={(y) => set({ at: [scan.at[0], y, scan.at[2]] })} />
      <Slider id="scan-cut" name="Թաքցնել շրջապատը, սկսած" value={scan.cut || wide} min={3} max={wide} step={0.5} onChange={(cut) => set({ cut: cut >= wide ? 0 : cut })} />
      <Slider id="scan-clear" name="Թաքցնել վերևը, սկսած" value={scan.clear || wide} min={1} max={wide} step={0.25} onChange={(clear) => set({ clear: clear >= wide ? 0 : clear })} />
    </div>
  );
}

/** Չափելու և ուղղելու պահի հարցերը՝ 3D էկրանի վրա։ */
export function PickDialog() {
  const { mode, picks, project, space } = useStore(), [text, setText] = useState(""), scan = project?.scans[space], stop = () => { setText(""); store.set({ mode: "build", picks: [], ghost: 0.55, sheet: "scan" }); };
  if (!scan) return null;
  if (mode === "measure" && picks.length === 2) {
    const meters = Number(text.replace(",", ".")), apart = Math.hypot(...picks[0].map((v, i) => v - picks[1][i])), good = meters > 0.05 && meters < 200 && apart > 0.01;
    return (
      <Dialog title="Քանի՞ մետր է իրականում" onClose={stop}>
        <form onSubmit={(event) => { event.preventDefault(); if (!good) return; store.mark(); store.scan(space, measured(scan, picks, meters)); stop(); store.say("Պատրաստ է։ Հիմա ամեն ինչ իսկական մետրերով է։"); }}>
          <label className="field">Երկու կետի արանքը, մետրով<input inputMode="decimal" value={text} onChange={(event) => setText(event.target.value)} placeholder="Օրինակ՝ 1,8" autoFocus /></label>
          <div className="actions"><button type="button" className="soft" onClick={() => store.set({ picks: [] })}>Նորից նշել</button><button className="main" disabled={!good}>Պատրաստ է</button></div>
        </form>
      </Dialog>
    );
  }
  if (mode === "level" && picks.length === 3) return (
    <Dialog title="Այս երեք կետը գետնի՞ն են" onClose={stop}>
      <p>Սկանը կուղղվի այնպես, որ դրանք նույն բարձրության վրա լինեն։</p>
      <div className="actions"><button type="button" className="soft" onClick={() => store.set({ picks: [] })}>Նորից նշել</button><button type="button" className="main" autoFocus onClick={() => { const next = levelled(scan, picks); if (next) { store.mark(); store.scan(space, next); } stop(); store.say(next ? "Սկանն ուղղված է" : "Կետերը շատ մոտ էին։ Ընտրիր իրարից հեռու։"); }}>Այո, ուղղել</button></div>
    </Dialog>
  );
  return null;
}

// Ինչ է անում այս ֆայլը. կարգավորում է պատրաստի սկանը. կանչում են scan.tsx-ը և editor.tsx-ը։
