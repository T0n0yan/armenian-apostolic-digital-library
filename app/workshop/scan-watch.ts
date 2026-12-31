// Սկանի ընթացքը՝ ինչ պատուհան էլ բաց լինի։ Պատրաստ սկանն ինքն է դրվում եկեղեցու մեջ։
import { useEffect } from "react";
import { freshScan } from "./scan-layer";
import { server } from "./server";
import { store } from "./store";
import type { Ready } from "./types";

/** Դնում է սկանը և տալիս խորհուրդ, եթե մի կողմը քիչ է նկարված։ */
async function accept(id: string, { space, file, up, gap }: Ready) {
  const here = () => store.state.project?.scans[space]?.file === file;
  if (!here()) {
    store.mark();
    store.scan(space, freshScan(file, up));
    store.say(`${space === "out" ? "Դրսի" : "Ներսի"} սկանը պատրաստ է։ ${gap > 75 ? "Մի կողմից նկար քիչ կա, այնտեղ դատարկ կլինի։" : "Հիմա չափիր այն։"}`);
  }
  await store.flush();
  if (here() && store.state.saving === "saved") await server.taken(id, space);
}

export function useScanWatch(id: string) {
  useEffect(() => {
    if (server.site) return; // կայքում սկան չի հավաքվում
    let on = true, timer = 0;
    const look = async () => {
      try {
        const job = await server.job(id);
        if (!on || store.state.project?.id !== id) return;
        if (JSON.stringify(job) !== JSON.stringify(store.state.job)) store.set({ job });
        for (const ready of job.ready ?? []) await accept(id, ready);
      } catch { /* կապ չկա. հաջորդ անգամ */ }
      if (on) timer = window.setTimeout(() => void look(), 2000);
    };
    void look();
    return () => { on = false; window.clearTimeout(timer); };
  }, [id]);
}

// Ինչ է անում այս ֆայլը. հետևում է սկանին և վերցնում արդյունքը. կանչում է editor.tsx-ը։
