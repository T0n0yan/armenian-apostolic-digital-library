// Եկեղեցու 3D պատուհանը «Եկեղեցու կառուցվածքը» էջում. ընտրված եկեղեցին՝ դրսից, ներսից և վերևից։
import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { canvasButton, FullscreenButton } from "./canvas-tools";
import { INSIDE_SPOT, InsideStage, type InsideLook, type StageHandle } from "./inside-stage";
import { CHURCH_TYPES, type ChurchType } from "./types";
import { TypesStage } from "./types-stage";
import "./guide-stage.css";

type Props = { church: string; parts: { id: string; name: string }[]; part: string | null; onPick: (id: string) => void; onWhole: () => void };
type Look = "outside" | InsideLook;
const LOOKS: [Look, string][] = [["outside", "Դրսից"], ["walk", "Ներսից"], ["cutaway", "Վերևից"]];

/** Մասը փոխվելիս որ տեսքն է պետք. եթե այս տեսքում մասը երևում է, մնում ենք այստեղ։ */
function lookFor(church: ChurchType, part: string | null, now: Look): Look {
  if (!part) return now;
  if (part === "sacristy") return "cutaway"; // ներսից դատարկ սենյակ է. տեղը երևում է վերևից
  const out = part in church.outside, inside = part in INSIDE_SPOT;
  if (now === "outside") return out || !inside ? "outside" : "walk";
  return inside ? now : "outside";
}

export function GuideStage({ church: id, parts, part, onPick, onWhole }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const outside = useRef<StageHandle>(null), inside = useRef<StageHandle>(null);
  const church = CHURCH_TYPES.find((item) => item.id === id) ?? CHURCH_TYPES[0];
  const [look, setLook] = useState<Look>(() => lookFor(church, part, "outside"));
  const [seen, setSeen] = useState({ id, part });
  if (seen.id !== id || seen.part !== part) {
    setSeen({ id, part });
    setLook(lookFor(church, part, seen.id !== id && !part ? "outside" : look));
  }
  // Մեկ անգամ բացված տեսքը մնում է, որ հետ գալիս նորից չբեռնվի. ներսը՝ մինչև այլ եկեղեցի ընտրելը
  const out = look === "outside";
  const [opened, setOpened] = useState({ outside: out, inside: out ? "" : id });
  if (out ? !opened.outside : opened.inside !== id) setOpened(out ? { ...opened, outside: true } : { ...opened, inside: id });

  /** Ամբողջ էկրանում երկու տեսքն էլ ազատ են, նաև նրանք, որ բացվում են հենց այնտեղ։ */
  const [free, setFree] = useState(false);
  const again = () => { if (part) onWhole(); else (out ? outside : inside).current?.reset(); };
  const note = out ? (church.rebuilt ? "Պարզեցված մոդել, վերակազմված տեսքով" : "Պարզեցված մոդել") : church.own ? "Ներսը՝ պարզեցված մոդել" : "Ներսը՝ ընդհանուր օրինակ";
  return <div className="guide-stage" ref={root}>
    {opened.outside ? <div className="guide-stage-view" hidden={!out}><TypesStage church={church} part={part} free={free} handle={outside} /></div> : null}
    {opened.inside === id ? <div className="guide-stage-view" hidden={out}><InsideStage key={id} template={church.inside} parts={parts} part={part} look={out ? "walk" : look} shown={!out} free={free} handle={inside} onPick={onPick} /></div> : null}
    <p className="guide-stage-name" data-inside={!out || undefined}><b>{church.name}</b><span>{note}</span></p>
    <div className="guide-stage-look" role="group" aria-label="Տեսք">
      {LOOKS.map(([key, label]) => <button key={key} type="button" aria-pressed={look === key} onClick={() => setLook(key)}>{label}</button>)}
    </div>
    <div className="guide-stage-tools">
      <button type="button" className={canvasButton} onClick={again} aria-label="Ցույց տալ ամբողջ եկեղեցին" title="Ցույց տալ ամբողջ եկեղեցին"><RotateCcw aria-hidden="true" size={16} /></button>
      <FullscreenButton target={root} onChange={setFree} />
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջի 3D պատուհանը. կանչում է app/church-v3/structure.tsx-ը (feat/church-design), երբ այս ճյուղը միացված է։
