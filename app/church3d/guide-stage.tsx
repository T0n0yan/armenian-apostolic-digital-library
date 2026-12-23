// Եկեղեցու 3D մոդելը «Եկեղեցու կառուցվածքը» էջում. սեղմած մասին տեսախցիկը մի քիչ մոտենում է։
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScanSearch } from "lucide-react";
import { canvasButton, FullscreenButton } from "./canvas-tools";
import { computeHotspots, defaultView, type Hotspot } from "./model";
import type { ChurchScene } from "./scene";
import { TEMPLATES } from "./templates";
import { TypesStage } from "./types-stage";
import "./guide-stage.css";

type Props = { parts: { id: string; name: string }[]; part: string; closer: boolean; /** Իրական եկեղեցին, երբ կարդում են «Տեսակները»։ */ church?: string | null; onPick: (id: string) => void; onWhole: () => void };
type Look = "cutaway" | "outside";

/**
 * Ուղեցույցի մասը → կետը մոդելի վրա։ Չունեցողը («Տեսակները») ցույց է տալիս ամբողջ եկեղեցին դրսից։
 * Երկու կետ ունեցողը (գմբեթ) նշված է և՛ դրսից, և՛ ներսից. ցանկից սեղմելիս բացվում է առաջինը։
 */
const SPOT: Record<string, string[]> = { altar: ["khoran"], bema: ["bem"], curtain: ["varaguyr"], dask: ["das"], atyan: ["atyan"], nave: ["nav"], sacristy: ["avandatun"], font: ["avazan"], dome: ["gmbet-durs", "gmbet"], narthex: ["gavit"], belfry: ["zangakatun"] };
/** Որքան ցածր նայել կետից (մետր), որ մասն ինքը լինի մեջտեղում։ */
const LOWER: Record<string, number> = { altar: 1.8, dome: 2.2 };
/** Պատի հետևում գտնվողներին մոտենում ենք դիմացից, ոչ թե ընդհանուր տեսքի կողմից։ */
const FRONT = new Set(["font"]);
/** Որքան մոտենալ (մետր). մեծ մասերին՝ հեռվից, որ ամբողջը երևա։ */
const NEAR: Record<string, number> = { altar: 19, dome: 24, nave: 17, narthex: 23, belfry: 20, sacristy: 18, curtain: 15, font: 6.5 };

/** «Տեսակները»՝ իրական եկեղեցիներ, մյուս մասերը՝ նշված կետերով ընդհանուր մոդելը։ Մեկ անգամ բացվածը մնում է, որ հետ գալիս չբեռնվի։ */
export function GuideStage(props: Props) {
  const types = Boolean(props.church);
  const opened = useRef({ types, parts: !types });
  if (types) opened.current.types = true; else opened.current.parts = true;
  const last = useRef(props.church ?? "");
  if (props.church) last.current = props.church;
  return <>
    {opened.current.types ? <div hidden={!types}><TypesStage church={last.current} /></div> : null}
    {opened.current.parts ? <div hidden={types}><PartsStage {...props} /></div> : null}
  </>;
}

function PartsStage({ parts, part, closer, onPick, onWhole }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ChurchScene | null>(null);
  const [ready, setReady] = useState<"wait" | "on" | "none">("wait");
  const [look, setLook] = useState<Look>("cutaway");
  const { id: church } = TEMPLATES[0];
  const spots = useMemo(() => {
    const all = computeHotspots(TEMPLATES[0]);
    return parts.flatMap(({ id, name }): Hotspot[] =>
      (SPOT[id] ?? []).flatMap((kind) => all.filter((item) => item.id === kind)).map((spot) => ({ ...spot, id, name, near: undefined, item: undefined })));
    // Մասերը նույն էջում չեն փոխվում
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [church]);
  /** Մոդելի վրա սեղմածը ցույց ենք տալիս այն տեսքից, որում մարդն արդեն է (գմբեթը՝ և՛ դրսից, և՛ ներսից)։ */
  const stay = useRef<Look | null>(null);
  const latest = useRef(onPick);
  useEffect(() => { latest.current = (id) => { stay.current = look; onPick(id); }; }, [onPick, look]);

  useEffect(() => {
    let live = true;
    void import("./scene").then(({ createChurchScene, webglAvailable }) => {
      if (!live || !host.current) return;
      if (!webglAvailable()) { setReady("none"); return; }
      scene.current = createChurchScene(host.current, { model: TEMPLATES[0], spots, calm: true, view: { mode: "cutaway", ...defaultView(TEMPLATES[0], "cutaway") }, onPick: (id) => latest.current(id) });
      setReady("on");
    }).catch(() => { if (live) setReady("none"); });
    return () => { live = false; scene.current?.dispose(); scene.current = null; };
  }, [spots]);

  // Որ մասն են կարդում. կետը վառվում է, անունը երևում է, իսկ սեղմածին տեսախցիկը մոտենում է
  useEffect(() => {
    if (ready !== "on") return;
    const timer = window.setTimeout(() => {
      const mine = spots.filter((item) => item.id === part), kept = stay.current;
      const spot = mine.find((item) => (item.view === "outside" ? "outside" : "cutaway") === kept) ?? mine[0];
      stay.current = null;
      const next: Look = !closer && kept ? kept : spot ? (spot.view === "outside" ? "outside" : "cutaway") : closer ? "outside" : look;
      const whole = defaultView(TEMPLATES[0], next);
      scene.current?.select(part);
      setLook(next);
      if (!spot || !closer) { scene.current?.fly(next, whole.eye, whole.look); return; }
      const [x, y, z] = [spot.at[0], spot.at[1] - (LOWER[part] ?? 0), spot.at[2]];
      const from = FRONT.has(part) ? spot.eye : whole.eye;
      const [dx, dy, dz] = [from[0] - x, from[1] - y, from[2] - z];
      const near = (NEAR[part] ?? 13) / Math.hypot(dx, dy, dz);
      scene.current?.fly(next, [x + dx * near, y + dy * near, z + dz * near], [x, y, z]);
    }, 120);
    return () => window.clearTimeout(timer);
    // `look`-ը միայն կարդում ենք. «Դրսից / Ներսից» կոճակն ինքն է տեսարանը փոխում
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [part, closer, ready, spots]);

  /** Հեռանալ մասից՝ մնալով նույն տեսքում (կամ անցնելով ընտրածին)։ */
  const back = (next: Look) => { if (closer) stay.current = next; onWhole(); };
  const turn = (next: Look) => {
    setLook(next);
    back(next);
    const { eye, look: at } = defaultView(TEMPLATES[0], next);
    scene.current?.fly(next, eye, at);
  };
  const free = useCallback((on: boolean) => scene.current?.setFree(on), []);
  return <div className="guide-stage" ref={root} data-ready={ready}>
    <div className="guide-stage-host" ref={host} role="img" aria-label="Եկեղեցու 3D մոդելը" />
    {ready === "none" ? <p>Այս սարքը 3D մոդելը չի կարող ցույց տալ։</p> : null}
    <div className="guide-stage-look" role="group" aria-label="Տեսք">
      {(["outside", "cutaway"] as const).map((item) => <button key={item} type="button" aria-pressed={look === item} onClick={() => turn(item)}>{item === "outside" ? "Դրսից" : "Ներսից"}</button>)}
    </div>
    <div className="guide-stage-tools">
      {closer ? <button type="button" className={canvasButton} onClick={() => back(look)} aria-label="Ցույց տալ ամբողջ եկեղեցին" title="Ցույց տալ ամբողջ եկեղեցին"><ScanSearch aria-hidden="true" size={17} /></button> : null}
      <FullscreenButton target={root} onChange={free} />
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջի 3D պատուհանը. կանչում է app/church-v3/structure.tsx-ը (feat/church-design), երբ այս ճյուղը միացված է։
