// Եկեղեցին դրսից «Եկեղեցու կառուցվածքը» էջում. մատով պտտվում է, սեղմած մասին (գմբեթ, զանգակատուն) տեսախցիկը մոտենում է։
import { useEffect, useRef, useState, type RefObject } from "react";
import type { StageHandle } from "./inside-stage";
import type { ChurchType } from "./types";
import type { TypesViewer } from "./types-viewer";

export function TypesStage({ church, part, handle }: { church: ChurchType; part: string | null; handle: RefObject<StageHandle | null> }) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<TypesViewer | null>(null);
  const [state, setState] = useState<"wait" | "on" | "none">("wait");

  useEffect(() => {
    let live = true;
    void Promise.all([import("./types-viewer"), import("./webgl")]).then(([{ createTypesViewer }, { webglAvailable }]) => {
      if (!live || !host.current) return;
      if (!webglAvailable()) { setState("none"); return; }
      viewer.current = createTypesViewer(host.current);
      handle.current = viewer.current;
      viewer.current.setAutoRotate(!matchMedia("(prefers-reduced-motion: reduce)").matches);
      setState("on");
    }).catch(() => { if (live) setState("none"); });
    return () => { live = false; viewer.current?.dispose(); viewer.current = null; };
  }, [handle]);

  useEffect(() => {
    if (state !== "on") return;
    void viewer.current?.show(church.id).then(() => viewer.current?.look((part && church.outside[part]) || null)).catch(() => setState("none"));
  }, [church, part, state]);

  return <>
    <div className="guide-stage-host" ref={host} data-ready={state} role="img" aria-label={`${church.name}՝ դրսից, 3D մոդել`} />
    {state === "none" ? <p>Այս սարքը 3D մոդելը չի կարող ցույց տալ։</p> : null}
  </>;
}

// Ինչ է անում այս ֆայլը. եկեղեցու դրսի 3D-ն. կանչում է guide-stage.tsx-ը։
