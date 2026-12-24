// Եկեղեցին դրսից «Եկեղեցու կառուցվածքը» էջում. մատով պտտվում է, սեղմած մասին (գմբեթ, զանգակատուն) տեսախցիկը մոտենում է։
import { useEffect, useRef, useState, type RefObject } from "react";
import type { StageHandle } from "./inside-stage";
import { StageNotice, type StageState } from "./stage-notice";
import type { ChurchType } from "./types";
import type { TypesViewer } from "./types-viewer";

type Props = { church: ChurchType; part: string | null; /** Ամբողջ էկրանում՝ նաև մոտեցնել և տեղաշարժել։ */ free: boolean; handle: RefObject<StageHandle | null> };

export function TypesStage({ church, part, free, handle }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<TypesViewer | null>(null);
  /** Որ եկեղեցին է վերջինը բացվել և ստացվե՞ց։ Մինչև ընտրվածը չբացվի, պատուհանում «Բեռնվում է» է, ոչ թե նախորդ եկեղեցին։ */
  const [done, setDone] = useState<{ id: string; ok: boolean } | null>(null);
  const [unable, setUnable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const state: StageState = unable ? "none" : done?.id !== church.id ? "wait" : done.ok ? "on" : "failed";

  useEffect(() => {
    let live = true;
    const open = async () => {
      if (!viewer.current) {
        const [{ createTypesViewer }, { webglAvailable }] = await Promise.all([import("./types-viewer"), import("./webgl")]);
        if (!live || !host.current) return;
        if (!webglAvailable()) { setUnable(true); return; }
        const made = createTypesViewer(host.current, () => {
          // Հիշողությունը չվերադարձավ. «Կրկին փորձել»-ը նոր պատուհան է ստեղծում
          made.dispose();
          viewer.current = null;
          setDone((last) => last && { ...last, ok: false });
        });
        made.setAutoRotate(!matchMedia("(prefers-reduced-motion: reduce)").matches);
        viewer.current = made;
        handle.current = made;
      }
      await viewer.current.show(church.id);
      if (!live) return;
      viewer.current?.look((part && church.outside[part]) || null);
      setDone((last) => last?.id === church.id && last.ok ? last : { id: church.id, ok: true });
    };
    open().catch(() => { if (live) setDone({ id: church.id, ok: false }); });
    return () => { live = false; };
  }, [church, part, attempt, handle]);

  useEffect(() => { viewer.current?.setFree(free); }, [free, done]);
  useEffect(() => () => { viewer.current?.dispose(); viewer.current = null; }, []);

  return <>
    <div className="guide-stage-host" ref={host} data-ready={state} role="img" aria-label={`${church.name}՝ դրսից, 3D մոդել`} />
    <StageNotice state={state} onRetry={() => { setDone(null); setAttempt((n) => n + 1); }} />
  </>;
}

// Ինչ է անում այս ֆայլը. եկեղեցու դրսի 3D-ն. կանչում է guide-stage.tsx-ը։
