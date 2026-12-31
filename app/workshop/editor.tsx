// Հավաքելու էկրանը՝ վերևի տողը, 3D-ն, տեսքի կոճակները, ներքևի մեծ կոճակները։
import { ArrowDownToLine, ArrowLeft, Box, CircleHelp, Clapperboard, Footprints, ListChecks, PackageCheck, PanelTop, Plus, Redo2, Smartphone, Square, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Panel } from "./bits";
import { Help } from "./help";
import { Inspector } from "./inspector";
import { Phone } from "./phone";
import { Save } from "./save";
import { PickDialog } from "./scan-tools";
import { Scan } from "./scan";
import { SiteScan } from "./scan-site";
import { server } from "./server";
import { Stage } from "./stage";
import { nextStep, Steps } from "./steps";
import { useScanWatch } from "./scan-watch";
import { store, useStore, type Sheet } from "./store";
import { Tray } from "./tray";

/** Մեկ տող հուշում՝ ըստ այն բանի, ինչ մարդը հիմա անում է։ */
function hint() {
  const { mode, picks, line, selected, project, space, sheet } = store.state, next = nextStep();
  if (mode === "draw") return line.length < 3 ? `Սեղմիր գետնին՝ պատի ամեն անկյունում (${line.length})` : "Շարունակիր, կամ սեղմիր «Պատրաստ է»";
  if (mode === "walk") return "Քաշիր՝ շուրջդ նայելու համար։ Սեղմիր հատակին՝ այնտեղ գնալու։";
  if (mode === "measure") return `Սեղմիր սկանի վրա երկու կետ, օրինակ՝ դռան երկու եզրը (${picks.length} / 2)`;
  if (mode === "level") return `Սեղմիր գետնի երեք կետ՝ իրարից հեռու (${picks.length} / 3)`;
  if (selected) return "";
  if (!project?.parts.some((part) => part.space === space)) return `Սեղմիր «Ավելացնել» և դիր առաջին մասը՝ ${space === "out" ? "պատերը" : "սենյակը"}`;
  return next && !sheet ? `Հաջորդը՝ ${next.name.toLowerCase()}` : "";
}

export function Editor() {
  const state = useStore(), { project, space, mode, sheet, selected, past, future, saving, line, local, job } = state, host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), [fail, setFail] = useState(false), [name, setName] = useState(project!.name);
  useEffect(() => {
    try { stage.current = new Stage(host.current!); } catch { setFail(true); return; }
    const timer = window.setInterval(() => { if (!document.hidden) void store.sync(); }, server.site ? 15_000 : 3000), leave = () => void store.flush();
    window.addEventListener("pagehide", leave);
    return () => { window.clearInterval(timer); window.removeEventListener("pagehide", leave); leave(); stage.current?.dispose(); stage.current = null; };
  }, []);
  useScanWatch(project!.id);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.composedPath()[0] as HTMLElement).matches?.("input:not([type=range]), dialog *")) return;
      if ((event.metaKey || event.ctrlKey) && event.code === "KeyZ") { event.preventDefault(); if (event.shiftKey) store.redo(); else store.undo(); }
      else if ((event.key === "Delete" || event.key === "Backspace") && store.state.selected) store.remove(store.state.selected);
      else if (event.key === "Escape") store.set({ selected: null, mode: "build", line: [], picks: [] });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const back = async () => { const image = await stage.current?.cover(); if (image && project!.parts.length) await server.cover(project!.id, image).catch(() => undefined); await store.close(); };
  const toggle = (next: Sheet) => store.set({ sheet: sheet === next ? null : next, selected: null, mode: "build", line: [], picks: [] }), close = () => store.set({ sheet: null }), quit = () => store.set({ mode: "build", line: [], picks: [], ghost: Math.min(state.ghost, 0.55) }), text = hint();
  const side = sheet || selected;
  return (
    <div className="editor" data-side={Boolean(side)}>
      <header className="top">
        <button type="button" className="round" onClick={() => void back()} aria-label="Իմ եկեղեցիները"><ArrowLeft /></button>
        <input className="title" value={name} aria-label="Եկեղեցու անունը" maxLength={80} onChange={(event) => setName(event.target.value)} onBlur={() => store.rename(name.trim() || "Նոր եկեղեցի")} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
        <span className="saving" data-state={saving} role="status">{{ saved: "Պահված է", saving: "Պահում եմ…", error: "Չի պահվում" }[saving]}</span>
        <div className="switch" role="group" aria-label="Որտե՞ղ ես հավաքում">{(["out", "in"] as const).map((key) => <button key={key} type="button" aria-pressed={space === key} onClick={() => store.set({ space: key, selected: null, mode: "build", line: [], picks: [] })}>{key === "out" ? "Դուրս" : "Ներս"}</button>)}</div>
        <div className="history"><button type="button" onClick={store.undo} disabled={!past}><Undo2 />Հետ</button><button type="button" onClick={store.redo} disabled={!future}><Redo2 />Առաջ</button></div>
        <button type="button" className="round" onClick={() => store.set({ help: true })} aria-label="Ինչպե՞ս օգտվել"><CircleHelp /></button>
        {local && <button type="button" className="round" onClick={() => store.set({ sheet: "phone" })} aria-label="Հեռախոսով"><Smartphone /></button>}
      </header>
      <div className="stage" ref={host} aria-label="Եկեղեցու 3D տեսքը" role="application" />
      {fail && <p className="wrong center" role="alert">Այս սարքը 3D ցույց տալ չի կարող։ Փորձիր ուրիշ բրաուզեր։</p>}
      {text && <p className="hint">{text}{mode === "build" ? null : <>{mode === "draw" && <><button type="button" className="soft" disabled={!line.length} onClick={() => store.set({ line: line.slice(0, -1) })}>Ջնջել վերջինը</button><button type="button" className="main" disabled={line.length < 3} onClick={() => stage.current?.finish()}>Պատրաստ է</button></>}<button type="button" className="soft" onClick={quit}>{mode === "walk" ? "Դուրս գալ" : "Չեղարկել"}</button></>}</p>}
      {mode !== "walk" && <nav className="views" aria-label="Որտեղի՞ց նայել">
        <button type="button" onClick={() => store.look("all")}><Box />Ամբողջը</button><button type="button" onClick={() => store.look("front")}><Square />Դիմացից</button><button type="button" onClick={() => store.look("side")}><PanelTop />Կողքից</button><button type="button" onClick={() => store.look("top")}><ArrowDownToLine />Վերևից</button>
        <button type="button" onClick={() => store.set({ mode: "walk", selected: null, sheet: null })}><Footprints />Քայլել</button>
      </nav>}
      {mode === "build" && <aside className="side">
        {selected ? <Inspector key={selected} /> : sheet === "add" ? <Panel title="Ավելացնել մաս" onClose={close}><Tray /></Panel> : sheet === "steps" ? <Steps onClose={close} /> : sheet === "scan" ? server.site ? <SiteScan key={space} onClose={close} /> : <Scan key={space} onClose={close} /> : sheet === "save" ? <Save key={space} onClose={close} /> : null}
      </aside>}
      <nav className="dock" aria-label="Գլխավոր կոճակներ">
        <button type="button" className="hot" aria-pressed={sheet === "add"} onClick={() => toggle("add")}><Plus />Ավելացնել</button>
        <button type="button" aria-pressed={sheet === "steps"} onClick={() => toggle("steps")}><ListChecks />Քայլեր</button>
        <button type="button" aria-pressed={sheet === "scan"} onClick={() => toggle("scan")}><Clapperboard />{job.busy && !job.other ? `Սկան ${Math.round((job.part ?? 0) * 100)}%` : "Վիդեո"}</button>
        <button type="button" aria-pressed={sheet === "save"} onClick={() => toggle("save")}><PackageCheck />Պահել</button>
      </nav>
      {sheet === "phone" && <Phone onClose={close} />}
      <PickDialog />
      {state.help && <Help />}
    </div>
  );
}

// Ինչ է անում այս ֆայլը. հավաքելու ամբողջ էկրանը. կանչում է app.tsx-ը։
