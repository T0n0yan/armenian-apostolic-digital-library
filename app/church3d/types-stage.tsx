// Եկեղեցին դրսից «Եկեղեցու կառուցվածքը» էջում. մատով պտտվում է, սեղմած մասին (գմբեթ, զանգակատուն) տեսախցիկը մոտենում է։
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { SkyClock } from "./sky/clock";
import type { StageHandle } from "./inside-stage";
import { StageNotice, type StageState } from "./stage-notice";
import type { ChurchType } from "./types";
import type { TypesViewer } from "./types-viewer";

/** Բեռնման որ մասն է 3D-ի կոդը (%). մնացածը մոդելի ֆայլն է։ */
const CODE = 30;

type Props = { church: ChurchType; part: string | null; /** Որ պահի լույսն է։ */ clock: SkyClock; /** Ամբողջ էկրանում՝ նաև մոտեցնել և տեղաշարժել։ */ free: boolean; handle: RefObject<StageHandle | null> };

export function TypesStage({ church, part, clock, free, handle }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<TypesViewer | null>(null);
  /** Որ եկեղեցին է վերջինը բացվել և ստացվե՞ց։ Մինչև ընտրվածը չբացվի, պատուհանում «Բեռնվում է» է, ոչ թե նախորդ եկեղեցին։ */
  const [done, setDone] = useState<{ id: string; ok: boolean } | null>(null);
  /** Որքանն է բեռնվել (0–100)՝ ընտրված եկեղեցու համար։ */
  const [loaded, setLoaded] = useState({ id: "", percent: 0 });
  const [unable, setUnable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const state: StageState = unable ? "none" : done?.id !== church.id ? "wait" : done.ok ? "on" : "failed";

  useEffect(() => {
    let live = true;
    /** Մոդելը բեռնվելիս եկեղեցին կարող էր փոխվել. հինի տոկոսը նորին չի գրվում (`id`)։ */
    const say = (percent: number) => setLoaded((last) => last.id === church.id && last.percent >= percent ? last : { id: church.id, percent });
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
        made.setSky(clock.time(), clock.weather(), clock.sunTime());
        viewer.current = made;
        handle.current = made;
      }
      say(CODE);
      await viewer.current.show(church.id, (share) => say(CODE + (100 - CODE) * share));
      if (!live) return;
      viewer.current?.look((part && church.outside[part]) || null);
      setDone((last) => last?.id === church.id && last.ok ? last : { id: church.id, ok: true });
    };
    open().catch(() => { if (live) setDone({ id: church.id, ok: false }); });
    return () => { live = false; };
  }, [church, part, attempt, handle, clock]);

  useEffect(() => {
    const light = () => viewer.current?.setSky(clock.time(), clock.weather(), clock.sunTime());
    light();
    return clock.watch(light);
  }, [clock, done]);
  useEffect(() => { viewer.current?.setFree(free); }, [free, done]);
  useEffect(() => () => { viewer.current?.dispose(); viewer.current = null; }, []);

  /** 3D-ի տակի երկինքը. պետք է միայն մինչև եկեղեցին երևա, հետո չենք թարմացնում։ */
  const sky = useSyncExternalStore(clock.watch, () => state === "on" ? undefined : clock.css(), () => undefined);

  return <>
    <div className="guide-stage-sky" style={{ background: sky }} />
    <div className="guide-stage-host" ref={host} data-ready={state} role="img" aria-label={`${church.name}՝ դրսից, 3D մոդել`} />
    <StageNotice state={state} percent={loaded.id === church.id ? loaded.percent : 0} onRetry={() => { setDone(null); setLoaded({ id: "", percent: 0 }); setAttempt((n) => n + 1); }} />
  </>;
}

// Ինչ է անում այս ֆայլը. եկեղեցու դրսի 3D-ն. կանչում է guide-stage.tsx-ը։
