// 3D պատուհանը «Եկեղեցու կառուցվածքը» էջում. կա՛մ ընտրված եկեղեցին դրսից, կա՛մ ներսը (ընդհանուր օրինակը կամ եկեղեցու իրը)։
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Moon, RotateCcw, Sun } from "lucide-react";
import { canvasButton, FullscreenButton } from "./canvas-tools";
import { InsideStage, type InsideLook, type StageHandle } from "./inside-stage";
import { createSkyClock } from "./sky/clock";
import { SkyLabel } from "./sky/sky-label";
import { CHURCH_TYPES, INSIDE_MODEL } from "./types";
import { TypesStage } from "./types-stage";
import "./guide-stage.css";

type Props = {
  church: string;
  /** Ներսն է բացված (այլապես՝ `church`-ը դրսից)։ */
  inside: boolean;
  /** Ում ներսն է (եկեղեցու id). Չկա՝ ընդհանուր օրինակը։ */
  room?: string | null;
  parts: { id: string; name: string }[];
  part: string | null;
  onPick: (id: string) => void;
  onWhole: () => void;
};
const LOOKS: [InsideLook, string][] = [["cutaway", "Վերևից"], ["walk", "Ներսից"]];

export function GuideStage({ church: id, inside, room = null, parts, part, onPick, onWhole }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const outsideView = useRef<StageHandle>(null), insideView = useRef<StageHandle>(null);
  const church = CHURCH_TYPES.find((item) => item.id === id) ?? CHURCH_TYPES[0];
  const own = CHURCH_TYPES.find((item) => item.id === room && item.room);
  const template = own?.room?.model ?? INSIDE_MODEL;
  const [look, setLook] = useState<InsideLook>("cutaway");
  /** Մեկ անգամ բացված տեսքը մնում է, որ հետ գալիս նորից չբեռնվի։ */
  const [opened, setOpened] = useState({ outside: !inside, inside });
  if (inside ? !opened.inside : !opened.outside) setOpened({ outside: true, inside: true });
  /** Ներսի մասերը. դրսի տեսքում ցանկն ուրիշ է, բայց ներսի մոդելը չպետք է վերակառուցվի։ */
  const [rooms, setRooms] = useState(parts);
  if (inside && rooms !== parts && rooms.map((item) => item.id).join() !== parts.map((item) => item.id).join()) setRooms(parts);
  /** Ամբողջ էկրանում երկու տեսքն էլ ազատ են, նաև նրանք, որ բացվում են հենց այնտեղ։ */
  const [free, setFree] = useState(false);
  /** Պատուհանն ապրում է եկեղեցու մոտի իրական ժամով, կայքի թեմայից անկախ (տիրոջ խնդրանք, 2026-12-27)։ */
  const [clock] = useState(() => createSkyClock(church.id));
  useEffect(() => clock.setChurch(church.id), [clock, church.id]);
  const day = useSyncExternalStore(clock.watch, clock.day, () => true);
  const dark = useSyncExternalStore(clock.watch, clock.dark, () => null);
  const light = day ? "Տեսնել գիշերը" : "Տեսնել ցերեկը";

  const again = () => { if (part) onWhole(); else (inside ? insideView : outsideView).current?.reset(); };
  const note = inside ? (own ? "Փորձնական մոդել" : "Ընդհանուր օրինակ՝ ծանոթության համար") : [church.where, church.rebuilt ? "Պարզեցված մոդել, վերակազմված տեսքով" : "Պարզեցված մոդել"].filter(Boolean).join(" · ");
  return <div className="guide-stage" ref={root} data-mood={inside || dark === null ? undefined : dark ? "night" : "day"}>
    {opened.outside ? <div className="guide-stage-view" hidden={inside}><TypesStage church={church} part={inside ? null : part} clock={clock} free={free} handle={outsideView} /></div> : null}
    {opened.inside ? <div className="guide-stage-view" hidden={!inside}><InsideStage key={template} template={template} parts={rooms} part={inside ? part : null} look={look} shown={inside} free={free} handle={insideView} onPick={onPick} /></div> : null}
    <p className="guide-stage-name" data-inside={inside || undefined}><b>{inside ? (own ? `${own.name}՝ ներսը` : "Եկեղեցու ներսը") : church.name}</b><span>{note}</span></p>
    {inside ? <div className="guide-stage-look" role="group" aria-label="Որտեղից նայել">
      {LOOKS.map(([key, label]) => <button key={key} type="button" aria-pressed={look === key} onClick={() => setLook(key)}>{label}</button>)}
    </div> : null}
    {inside ? null : <SkyLabel clock={clock} />}
    <div className="guide-stage-tools">
      {inside ? null : <button type="button" className={canvasButton} onClick={clock.turn} aria-label={light} title={light}>{day ? <Moon aria-hidden="true" size={16} /> : <Sun aria-hidden="true" size={16} />}</button>}
      <button type="button" className={canvasButton} onClick={again} aria-label="Ցույց տալ ամբողջ եկեղեցին" title="Ցույց տալ ամբողջ եկեղեցին"><RotateCcw aria-hidden="true" size={16} /></button>
      <FullscreenButton target={root} onChange={setFree} />
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջի 3D պատուհանը. կանչում է app/church-v3/structure.tsx-ը (feat/church-design), երբ այս ճյուղը միացված է։
