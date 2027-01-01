// «Եկեղեցու կառուցվածքը» էջը. նախ՝ դրսից կամ ներսից, հետո՝ եկեղեցին (միայն դրսից) և մասը, տակը՝ ընտրվածի նկարագրությունը։
// Ներսը բացվում է ընդհանուր օրինակով. իր ներսն ունեցող եկեղեցիները՝ «Փորձնական մոդել» նշումով (տիրոջ որոշում, 2026-12-31)։
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { ChevronDown, Church as ChurchIcon, DoorOpen } from "lucide-react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router";
import { hashId } from "../utils/hash-id";
import { onSummaryClick } from "../utils/smooth-details";
import { untilFound } from "../utils/until-found";
import { churchKinds } from "./church-kinds";
import { churchLink, rememberChurch, sharedChurch } from "./church-share";
import { SectionCard } from "./columns";
import type { Section } from "./groups";
import "./structure.css";

type Part = { id: string; name: string };
type StageProps = { church: string; inside: boolean; room: string | null; parts: Part[]; part: string | null; onPick: (id: string) => void; onWhole: () => void };
type Church = { id: string; name: string; where?: string; placeOnly?: boolean; outside: Readonly<Record<string, unknown>>; room?: { parts: readonly string[] } };
type Models = { CHURCH_TYPES: readonly Church[]; INSIDE_PARTS: readonly string[] };

/** 3D-ն իր ճյուղում է (feat/church-3d). երբ այն չկա, էջը բացվում է սովորական քարտերով (topics.tsx)։ */
const openStage = Object.values(import.meta.glob<{ GuideStage: ComponentType<StageProps> }>("../church3d/guide-stage.tsx"))[0];
const Stage = openStage ? lazy(() => openStage().then((module) => ({ default: module.GuideStage }))) : null;
const { CHURCH_TYPES, INSIDE_PARTS } = Object.values(import.meta.glob<Models>("../church3d/types.ts", { eager: true }))[0] ?? { CHURCH_TYPES: [], INSIDE_PARTS: [] };
/** Որոշ մոդելներ միայն իրենց սրբավայրի էջում են։ */
const CHURCHES = CHURCH_TYPES.filter((item) => !item.placeOnly);
/** Եկեղեցիները, որոնց իր ներսը կա։ */
const ROOMS = CHURCHES.filter((item) => item.room);
export const hasStructureStage = Boolean(Stage && CHURCHES.length);

/** Առաջին ընտրությունը՝ ինչ ենք նայում, և մեկ տող, որ պարզ լինի՝ ինչու։ */
const SIDES = [
  { inside: false, icon: ChurchIcon, title: "Եկեղեցիները դրսից", text: "Ճարտարապետական տեսակները՝ իրական օրինակներով" },
  { inside: true, icon: DoorOpen, title: "Եկեղեցու ներսը", text: "Խորանից մինչև գավիթ՝ ընդհանուր օրինակի վրա" },
];

export function Structure({ sections, typesText, summary, after }: { sections: Section[]; typesText: string; summary: string; after?: ReactNode }) {
  const types = sections.find((section) => section.id === "types");
  const all = sections.filter((section) => section !== types);
  const { intro, kinds, others } = churchKinds(typesText);
  const kindOf = (item: Church) => kinds.find((kind) => kind.church.includes(item.name));
  const { hash, search, key } = useLocation();
  const [id, setId] = useState(sharedChurch(search) ?? CHURCHES[0].id);
  const [inside, setInside] = useState(false);
  /** Ում ներսն է բացված (եկեղեցու id). null՝ ընդհանուր օրինակը։ */
  const [room, setRoom] = useState<string | null>(null);
  /** Ընտրված մասը, կամ null՝ ամբողջ եկեղեցին։ */
  const [part, setPart] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const church = CHURCHES.find((item) => item.id === id) ?? CHURCHES[0];
  const roomParts = ROOMS.find((item) => item.id === room)?.room?.parts ?? INSIDE_PARTS;
  const mine = all.filter((section) => inside ? roomParts.includes(section.id) : section.id in church.outside);

  const mark = (hash: string) => window.history.replaceState(window.history.state, "", hash ? `#${hash}` : window.location.pathname + window.location.search);
  const pick = useCallback((next: string) => { setPart(next); mark(next); }, []);
  const whole = useCallback(() => { setPart(null); mark(""); }, []);
  /** Ուրիշ եկեղեցի. ընտրված մասը մնում է, եթե այնտեղ էլ կա։ */
  const enter = (next: Church) => {
    const stays = part && part in next.outside ? part : null;
    setId(next.id);
    rememberChurch(next.id);
    setPart(stays);
    if (stays) mark(stays);
  };
  /** Դրսից ↔ ներսից՝ միշտ ամբողջ տեսքից սկսած։ */
  const turn = (next: boolean) => { if (next !== inside) { setInside(next); setRoom(null); whole(); } };
  /** Ներսը՝ ընդհանուր օրինակը (null) կամ եկեղեցու իրը։ */
  const enterRoom = (next: string | null) => { setInside(true); setRoom(next); whole(); };
  /** Տեսակը ցանկից. բացում ենք նրա եկեղեցին և բարձրանում մոդելին։ */
  const show = (next: Church) => {
    setInside(false);
    setId(next.id);
    rememberChurch(next.id);
    setPart(null);
    box.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  /** Մասը հղումից կամ որոնումից. բացում ենք այն տեսքը, որտեղ մասը կա (նախ՝ ներսը, այնտեղ մասերի մեծ մասն է)։ */
  const reveal = useCallback((next: string) => {
    const indoors = INSIDE_PARTS.includes(next);
    setInside(indoors);
    setRoom(null);
    if (!indoors) setId((now) => CHURCHES.find((item) => item.id === now && next in item.outside)?.id ?? CHURCHES.find((item) => next in item.outside)?.id ?? now);
    setPart(next);
  }, []);

  const known = all.map((section) => section.id).join();
  useEffect(() => {
    const next = hashId(hash);
    if (next && known.split(",").includes(next)) reveal(next);
  }, [hash, key, known, reveal]);
  // Եկեղեցու հղումը, երբ էջն արդեն բաց է
  useEffect(() => {
    const next = sharedChurch(search);
    if (!next) return;
    setInside(false);
    setId(next);
  }, [search, key]);

  // Բրաուզերի կամ կայքի որոնումը բառը գտավ թաքնված մասում. բացում ենք այն
  useEffect(() => {
    const root = box.current;
    const onFound = (event: Event) => {
      const { church: inChurch, part: inPart, inside: inInside, room: inRoom } = (event.target as HTMLElement).dataset;
      flushSync(() => {
        if (inChurch) { setInside(false); setId(inChurch); setPart(null); } else if (inInside || inRoom) { setInside(true); setRoom(inRoom ?? null); setPart(null); } else if (inPart) reveal(inPart);
      });
    };
    root?.addEventListener("beforematch", onFound);
    return () => root?.removeEventListener("beforematch", onFound);
  }, [reveal]);

  // Ընտրված կոճակը միշտ երևում է շարքում
  useEffect(() => {
    for (const item of box.current?.querySelectorAll<HTMLElement>(".v3-pick [aria-pressed='true']") ?? []) {
      const row = item.parentElement!;
      row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: "smooth" });
    }
  }, [part, id, inside, room]);

  const chip = (label: string, on: boolean, click: () => void, className?: string) => <button key={label} type="button" className={className} aria-pressed={on} onClick={click}>{label}</button>;
  return <div className="v3-structure" ref={box}>
    <div className="v3-sides paper-card" role="group" aria-label="Ինչ նայել">
      {SIDES.map(({ inside: side, icon: Icon, title, text }) => <button key={title} type="button" aria-pressed={side === inside} onClick={() => turn(side)}>
        <Icon aria-hidden="true" size={22} /><b>{title}</b><span>{text}</span>
      </button>)}
    </div>
    <div className="v3-show paper-card">{Stage ? <Suspense fallback={null}><Stage church={church.id} inside={inside} room={room} parts={mine} part={part} onPick={pick} onWhole={whole} /></Suspense> : null}</div>
    <div className="v3-picks">
      {inside ? (ROOMS.length ? <div className="v3-pick" role="group" aria-label="Ում ներսը">
        {chip("Ընդհանուր օրինակ", !room, () => enterRoom(null), "pill-link")}
        {ROOMS.map((item) => chip(item.name, item.id === room, () => enterRoom(item.id), "pill-link"))}
      </div> : null) : <div className="v3-pick" role="group" aria-label="Եկեղեցիներ">{CHURCHES.map((item) => chip(item.name, item === church, () => enter(item), "pill-link"))}</div>}
      <nav className="v3-pick" data-small aria-label={inside ? "Ներսի մասերը" : `${church.name}՝ դրսի մասերը`}>
        {chip("Ամբողջը", !part, whole)}
        {mine.map((section) => chip(section.name, section.id === part, () => pick(section.id)))}
      </nav>
    </div>
    {CHURCHES.map((item) => {
      const about = kindOf(item);
      return <div key={item.id} data-church={item.id} {...untilFound(inside || item !== church || part !== null)}>
        <SectionCard section={{ id: `church-${item.id}`, title: item.where ? `${item.name} (${item.where})` : item.name, name: item.name, share: () => churchLink(item.id), body: <>
          {about ? <h3 className="v3-sub">{about.kind}</h3> : null}
          {about?.facts.map(({ label, text }) => <div key={text} className="v3-fact">
            {label ? <h4>{label}</h4> : null}
            <p className="reading-body m-0 text-ink">{text}</p>
          </div>)}
          {item.room ? <p className="v3-soon">Այս եկեղեցու ներսի մոդելը փորձնական է՝ <button type="button" onClick={() => enterRoom(item.id)}>Տեսնել ներսը</button></p>
            : <p className="v3-soon">Այս եկեղեցու ներսի մոդելը դեռ պատրաստ չէ։ Եկեղեցու մասերին կարող եք ծանոթանալ ընդհանուր օրինակով՝ <button type="button" onClick={() => turn(true)}>Եկեղեցու ներսը</button></p>}
        </> }} />
      </div>;
    })}
    <div data-inside="on" {...untilFound(!inside || room !== null || part !== null)}>
      <SectionCard section={{ id: "church-inside", title: "Եկեղեցու ներսը", name: "Եկեղեցու ներսը", body: <p className="reading-body m-0 text-ink">
        Սա որևէ իրական եկեղեցու ներսը չէ, այլ ընդհանուր օրինակ, որ պարզ լինի՝ որն է խորանը, բեմը, նավը կամ գավիթը։ Սեղմեք մասի անունը, և այն կերևա մոդելի վրա՝ իր բացատրությամբ։ Իրական եկեղեցիներում չափերն ու դասավորությունը կարող են տարբեր լինել։
      </p> }} />
    </div>
    {ROOMS.map((item) => <div key={item.id} data-room={item.id} {...untilFound(!inside || room !== item.id || part !== null)}>
      <SectionCard section={{ id: `room-${item.id}`, title: `${item.name}՝ ներսը`, name: `${item.name}՝ ներսը`, body: <p className="reading-body m-0 text-ink">
        Փորձնական մոդել է. չափերը մոտավոր են, որոշ առարկաների տեղը դեռ ճշտված չէ։ Սեղմեք մասի անունը, և այն կերևա մոդելի վրա՝ իր բացատրությամբ։
      </p> }} />
    </div>)}
    {all.map((section) => <div key={section.id} data-part={section.id} {...untilFound(section.id !== part)}><SectionCard section={section} /></div>)}
    {types ? <details id="types" className="v3-types paper-card group">
      <summary onClick={onSummaryClick}><span>{types.title}</span><ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} /></summary>
      <div>
        {summary ? <p className="reading-body m-0 whitespace-pre-line text-ink">{summary}</p> : null}
        {intro ? <p className="reading-body m-0 whitespace-pre-line text-ink">{intro}</p> : null}
        <ul className="v3-kinds">
          {CHURCHES.filter(kindOf).map((item) => <li key={item.id}><button type="button" onClick={() => show(item)}><b>{kindOf(item)?.kind}</b><span>{item.name}</span></button></li>)}
          {others.map((line) => <li key={line} className="reading-body text-ink">{line}</li>)}
        </ul>
      </div>
    </details> : null}
    {after}
  </div>;
}

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջը. դրսից/ներսից → եկեղեցի → մաս → նկարագրություն, 3D-ն փոխվում է տեղում. կանչում է topics.tsx-ը։
