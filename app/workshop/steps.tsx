// «Քայլեր»՝ ինչից սկսել և ինչն է արդեն արված։ «Պետք է»-ն պարտադիր է, մնացածը՝ միայն եթե իսկական եկեղեցին ունի։
import { Check, ChevronRight } from "lucide-react";
import { Panel } from "./bits";
import { STEPS } from "./catalog";
import { store, useStore } from "./store";

export const nextStep = () => { const { space, project } = store.state, have = new Set(project?.parts.filter((part) => part.space === space).map((part) => part.type)); return STEPS[space].find(({ types, need }) => need && !types.some((type) => have.has(type))); };

export function Steps({ onClose }: { onClose: () => void }) {
  const { space, project } = useStore(), have = new Set(project?.parts.filter((part) => part.space === space).map((part) => part.type));
  const next = STEPS[space].find(({ types }) => !types.some((type) => have.has(type)));
  return (
    <Panel title="Քայլ առ քայլ" text="Գնա վերևից ներքև։ Եթե եկեղեցին մի բան չունի, բաց թող։" onClose={onClose}>
      <ol className="steps">
        {STEPS[space].map((step, i) => { const done = step.types.some((type) => have.has(type)); return (
          <li key={step.name}><button type="button" data-done={done} data-next={step === next} onClick={() => store.set({ group: step.group, sheet: "add" })}><i>{done ? <Check /> : i + 1}</i><b>{step.name}</b><small data-need={step.need}>{done ? "Կա" : step.need ? "Պետք է" : "Եթե ունի"}</small><ChevronRight /></button></li>
        ); })}
      </ol>
    </Panel>
  );
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս հավաքելու քայլերը. կանչում է editor.tsx-ը։
