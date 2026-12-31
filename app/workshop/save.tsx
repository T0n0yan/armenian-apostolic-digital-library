// «Պատրաստ է»՝ մոդելը պահել GLB ֆայլով։
import { Download, FolderOpen, PackageCheck, Send } from "lucide-react";
import { useState } from "react";
import { Panel } from "./bits";
import { makeModel } from "./export";
import { server } from "./server";
import { nextStep } from "./steps";
import { store, useStore } from "./store";
import { toFile } from "./transfer";

export function Save({ onClose }: { onClose: () => void }) {
  const { project, space, local } = useStore(), [state, setState] = useState<{ busy?: boolean; file?: string; size?: number; faces?: number; error?: string }>({}), missing = nextStep(), empty = !project!.parts.some((part) => part.space === space);
  const make = async () => {
    setState({ busy: true });
    try { const { data, faces } = await makeModel(project!, space), { file, size } = await server.model(project!.id, space, data); setState({ file, size, faces }); } catch (error) { setState({ error: (error as Error).message || "Չստացվեց։ Փորձիր նորից։" }); }
  };
  const move = async () => {
    try { await store.flush(); const link = document.createElement("a"), url = URL.createObjectURL(await toFile(store.state.project!)); link.href = url; link.download = `${project!.name}.church`; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 60_000); } catch (error) { store.say((error as Error).message); }
  };
  const where = space === "out" ? "դրսի" : "ներսի";
  return (
    <Panel title="Պահել մոդելը" text={`Այստեղ պահվում է ${where} մոդելը։ Մյուսի համար վերևում փոխիր «Դուրս» կամ «Ներս»։`} onClose={onClose}>
      <p className="note">Քո հավաքածն ինքն է պահվում ամեն փոփոխությունից հետո։ Այս կոճակը պետք է, երբ ուզում ես պատրաստի 3D ֆայլ՝ կայքի կամ Blender-ի համար։</p>
      {missing && !empty && <p className="note">Դեռ պակասում է՝ {missing.name.toLowerCase()}։ Պահել կարելի է նաև հիմա։</p>}
      <button type="button" className="main wide" disabled={state.busy || empty} onClick={() => void make()}><PackageCheck />{state.busy ? "Հավաքում եմ…" : empty ? "Նախ մի մաս ավելացրու" : `Պատրաստել ${where} մոդելը`}</button>
      {state.error && <p className="wrong" role="alert">{state.error}</p>}
      {state.file && <div className="ready"><b>Պատրաստ է</b><p>{Math.max(1, Math.round(state.size! / 1024)).toLocaleString("hy-AM")} ԿԲ, {Math.round(state.faces!).toLocaleString("hy-AM")} եռանկյուն</p>
        <a className="soft" href={server.file(project!.id, state.file)} download={`${project!.name}-${space === "out" ? "դուրս" : "ներս"}.glb`}><Download />Ներբեռնել</a>
        {local && <button type="button" className="soft" onClick={() => void server.show(project!.id, space).catch((error: Error) => store.say(error.message))}><FolderOpen />Բացել թղթապանակը</button>}</div>}
      <div className="ready"><b>{server.site ? "Տեղափոխել Mac" : "Տեղափոխել կայք"}</b><p>Ամբողջ եկեղեցին՝ դուրսը, ներսը և սկանները, մեկ ֆայլով։ {server.site ? "Mac-ի արհեստանոցում" : "Կայքի արհեստանոցում"} սեղմիր «Բացել ֆայլից»։</p><button type="button" className="soft" onClick={() => void move()}><Send />Պահել ֆայլը</button></div>
    </Panel>
  );
}

// Ինչ է անում այս ֆայլը. պատրաստում է GLB-ն. կանչում է editor.tsx-ը։
