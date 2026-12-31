// «Վիդեո» կայքում՝ վերցնել Mac-ում հավաքված սկանը։
import { ScanLine } from "lucide-react";
import { useRef, useState } from "react";
import { Panel } from "./bits";
import { ScanTools } from "./scan-tools";
import { store, useStore } from "./store";
import { scanFrom } from "./transfer";

export function SiteScan({ onClose }: { onClose: () => void }) {
  const { project, space } = useStore(), scan = project!.scans[space], [part, setPart] = useState<number | null>(null), pick = useRef<HTMLInputElement>(null);
  const take = async (file: File) => {
    const { id } = project!;
    setPart(0);
    try {
      const fresh = await scanFrom(file, id, space, setPart);
      if (store.state.project?.id === id) { store.mark(); store.scan(space, fresh); store.say("Սկանը դրված է։ Կառուցիր դրա վրայից։"); }
    } catch (error) { store.say((error as Error).message); }
    setPart(null);
  };
  return (
    <Panel title={space === "out" ? "Դրսի սկան" : "Ներսի սկան"} text="Վիդեոյից սկան հավաքում է միայն Mac-ի արհեստանոցը։ Այստեղ վերցնում ես պատրաստին։" onClose={onClose}>
      <ol className="how"><li>Mac-ում բացիր արհեստանոցը և «Վիդեո» կոճակով հավաքիր սկանը։</li><li>Այնտեղ սեղմիր «Պահել», հետո «Պահել ֆայլը»։</li><li>Այդ ֆայլն ընտրիր այստեղ։</li></ol>
      <button type="button" className="drop" disabled={part !== null} onClick={() => pick.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file && part === null) void take(file); }}>
        <ScanLine /><b>{part === null ? "Ընտրիր կամ այստեղ գցիր" : `Ուղարկում եմ՝ ${Math.round(part * 100)}%`}</b><span>Mac-ում պահված .church ֆայլը</span>
      </button>
      <input ref={pick} type="file" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void take(file); }} />
      {scan && <ScanTools scan={scan} space={space} />}
    </Panel>
  );
}

// Ինչ է անում այս ֆայլը. կայքում ընդունում է Mac-ի սկանը. կանչում է editor.tsx-ը։
