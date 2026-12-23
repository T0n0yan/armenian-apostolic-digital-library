// Իրական եկեղեցին «Տեսակները» մասում. մատով պտտվում է, ամբողջ էկրանում՝ նաև մեծանում։
import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { canvasButton, FullscreenButton } from "./canvas-tools";
import { CHURCH_TYPES } from "./types";
import type { TypesViewer } from "./types-viewer";
import "./guide-stage.css";

export function TypesStage({ church }: { church: string }) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<TypesViewer | null>(null);
  const [state, setState] = useState<"wait" | "on" | "none">("wait");
  const { name, rebuilt } = CHURCH_TYPES.find((item) => item.id === church) ?? CHURCH_TYPES[0];

  useEffect(() => {
    let live = true;
    void Promise.all([import("./types-viewer"), import("./webgl")]).then(([{ createTypesViewer }, { webglAvailable }]) => {
      if (!live || !host.current) return;
      if (!webglAvailable()) { setState("none"); return; }
      viewer.current = createTypesViewer(host.current);
      viewer.current.setAutoRotate(!matchMedia("(prefers-reduced-motion: reduce)").matches);
      setState("on");
    }).catch(() => { if (live) setState("none"); });
    return () => { live = false; viewer.current?.dispose(); viewer.current = null; };
  }, []);

  useEffect(() => { if (state === "on") void viewer.current?.show(church).catch(() => setState("none")); }, [church, state]);

  const free = useCallback((on: boolean) => viewer.current?.setFree(on), []);
  return <div className="guide-stage" ref={root} data-ready={state} data-types>
    <div className="guide-stage-host" ref={host} role="img" aria-label={`${name}՝ 3D մոդել`} />
    {state === "none" ? <p>Այս սարքը 3D մոդելը չի կարող ցույց տալ։</p> : null}
    <p className="guide-stage-name"><b>{name}</b><span>{rebuilt ? "Պարզեցված մոդել, վերակազմված տեսքով" : "Պարզեցված մոդել"}</span></p>
    <div className="guide-stage-tools">
      <button type="button" className={canvasButton} onClick={() => viewer.current?.reset()} aria-label="Սկզբնական տեսք" title="Սկզբնական տեսք"><RotateCcw aria-hidden="true" size={16} /></button>
      <FullscreenButton target={root} onChange={free} />
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. «Տեսակները» մասի 3D պատուհանը. կանչում է guide-stage.tsx-ը։
