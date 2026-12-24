// «Եկեղեցու կառուցվածքը» էջը. նախ՝ դրսից կամ ներսից, հետո՝ եկեղեցին (միայն դրսից) և մասը, տակը՝ ընտրվածի նկարագրությունը։
// Ներսը մեկ ընդհանուր օրինակ է և ոչ մի եկեղեցու անվան տակ չի բացվում (տիրոջ որոշում, 2026-12-25)։
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { ChevronDown, Church as ChurchIcon, DoorOpen } from "lucide-react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router";
import { hashId } from "../utils/hash-id";
import { onSummaryClick } from "../utils/smooth-details";
import { textParts } from "../utils/text-parts";
import { SectionCard, type Section } from "./columns";
import "./structure.css";

type Part = { id: string; name: string };
type StageProps = { church: string; inside: boolean; parts: Part[]; part: string | null; onPick: (id: string) => void; onWhole: () => void };
type Church = { id: string; name: string; where?: string; word: string; outside: Readonly<Record<string, unknown>> };
type Models = { CHURCH_TYPES: readonly Church[]; INSIDE_PARTS: readonly string[] };

/** 3D-ն իր ճյուղում է (feat/church-3d). երբ այն չկա, էջը բացվում է սովորական քարտերով (topics.tsx)։ */
const openStage = Object.values(import.meta.glob<{ GuideStage: ComponentType<StageProps> }>("../church3d/guide-stage.tsx"))[0];
const Stage = openStage ? lazy(() => openStage().then((module) => ({ default: module.GuideStage }))) : null;
const { CHURCH_TYPES: CHURCHES, INSIDE_PARTS } = Object.values(import.meta.glob<Models>("../church3d/types.ts", { eager: true }))[0] ?? { CHURCH_TYPES: [], INSIDE_PARTS: [] };
export const hasStructureStage = Boolean(Stage && CHURCHES.length);

/** Առաջին ընտրությունը՝ ինչ ենք նայում, և մեկ տող, որ պարզ լինի՝ ինչու։ */
const SIDES = [
  { inside: false, icon: ChurchIcon, title: "Եկեղեցիները դրսից", text: "Ընտրեք եկեղեցին և տեսեք արտաքին տեսքը" },
  { inside: true, icon: DoorOpen, title: "Եկեղեցու ներսը", text: "Մեկ ընդհանուր օրինակ՝ մասերին ծանոթանալու համար" },
];

/** Թաքնված մասը մնում է էջում. գտնում են Google-ը և բրաուզերի որոնումը (`until-found`)։ */
const veil = (on: boolean) => (on ? { hidden: "until-found" as unknown as boolean } : {});

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Եկեղեցու տեսակը և դրա բացատրությունը՝ «Տեսակները» տեքստի իր տողից (վերջի օրինակները՝ առանց, եկեղեցին արդեն ընտրված է)։ */
function kindOf(church: Church, lines: string[]) {
  const line = lines.find((item) => item.includes(church.word))?.replace(/\s*\([^()]*\)\s*$/u, "") ?? "";
  const cut = line.indexOf("՝");
  return cut > 0 ? { kind: line.slice(0, cut), about: `${capital(line.slice(cut + 1).trim())}։` } : { kind: "", about: line };
}

export function Structure({ sections, typesText, summary, after }: { sections: Section[]; typesText: string; summary: string; after?: ReactNode }) {
  const types = sections.find((section) => section.id === "types");
  const all = sections.filter((section) => section !== types);
  const lines = textParts(typesText).flatMap((item) => item.kind === "list" ? item.items : []);
  const [id, setId] = useState(CHURCHES[0].id);
  const [inside, setInside] = useState(false);
  /** Ընտրված մասը, կամ null՝ ամբողջ եկեղեցին։ */
  const [part, setPart] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const church = CHURCHES.find((item) => item.id === id) ?? CHURCHES[0];
  const mine = all.filter((section) => inside ? INSIDE_PARTS.includes(section.id) : section.id in church.outside);

  const mark = (hash: string) => window.history.replaceState(window.history.state, "", hash ? `#${hash}` : window.location.pathname + window.location.search);
  const pick = useCallback((next: string) => { setPart(next); mark(next); }, []);
  const whole = useCallback(() => { setPart(null); mark(""); }, []);
  /** Ուրիշ եկեղեցի. ընտրված մասը մնում է, եթե այնտեղ էլ կա։ */
  const enter = (next: Church) => { setId(next.id); if (part && !(part in next.outside)) whole(); };
  /** Դրսից ↔ ներսից՝ միշտ ամբողջ տեսքից սկսած։ */
  const turn = (next: boolean) => { if (next !== inside) { setInside(next); whole(); } };
  /** Մասը հղումից կամ որոնումից. բացում ենք այն տեսքը, որտեղ մասը կա (նախ՝ ներսը, այնտեղ մասերի մեծ մասն է)։ */
  const reveal = useCallback((next: string) => {
    const indoors = INSIDE_PARTS.includes(next);
    setInside(indoors);
    if (!indoors) setId((now) => CHURCHES.find((item) => item.id === now && next in item.outside)?.id ?? CHURCHES.find((item) => next in item.outside)?.id ?? now);
    setPart(next);
  }, []);

  const { hash, key } = useLocation();
  const known = all.map((section) => section.id).join();
  useEffect(() => {
    const next = hashId(hash);
    if (next && known.split(",").includes(next)) reveal(next);
  }, [hash, key, known, reveal]);

  // Բրաուզերի կամ կայքի որոնումը բառը գտավ թաքնված մասում. բացում ենք այն
  useEffect(() => {
    const root = box.current;
    const onFound = (event: Event) => {
      const { church: inChurch, part: inPart, inside: inInside } = (event.target as HTMLElement).dataset;
      flushSync(() => {
        if (inChurch) { setInside(false); setId(inChurch); setPart(null); } else if (inInside) { setInside(true); setPart(null); } else if (inPart) reveal(inPart);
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
  }, [part, id, inside]);

  const chip = (label: string, on: boolean, click: () => void, className?: string) => <button key={label} type="button" className={className} aria-pressed={on} onClick={click}>{label}</button>;
  return <div className="v3-structure" ref={box}>
    <div className="v3-sides paper-card" role="group" aria-label="Ինչ նայել">
      {SIDES.map(({ inside: side, icon: Icon, title, text }) => <button key={title} type="button" aria-pressed={side === inside} onClick={() => turn(side)}>
        <Icon aria-hidden="true" size={22} /><b>{title}</b><span>{text}</span>
      </button>)}
    </div>
    <div className="v3-show paper-card">{Stage ? <Suspense fallback={null}><Stage church={church.id} inside={inside} parts={mine} part={part} onPick={pick} onWhole={whole} /></Suspense> : null}</div>
    <div className="v3-picks">
      {inside ? null : <div className="v3-pick" role="group" aria-label="Եկեղեցիներ">{CHURCHES.map((item) => chip(item.name, item === church, () => enter(item), "pill-link"))}</div>}
      <nav className="v3-pick" data-small aria-label={inside ? "Ներսի մասերը" : `${church.name}՝ դրսի մասերը`}>
        {chip("Ամբողջը", !part, whole)}
        {mine.map((section) => chip(section.name, section.id === part, () => pick(section.id)))}
      </nav>
    </div>
    {CHURCHES.map((item) => {
      const { kind, about } = kindOf(item, lines);
      return <div key={item.id} data-church={item.id} {...veil(inside || item !== church || part !== null)}>
        <SectionCard section={{ id: `church-${item.id}`, title: item.where ? `${item.name} (${item.where})` : item.name, name: item.name, body: <>
          {kind ? <h3 className="v3-sub">{kind}</h3> : null}
          {about ? <p className="reading-body m-0 text-ink">{about}</p> : null}
          <p className="v3-soon">Այս եկեղեցու ներսի մոդելը դեռ պատրաստ չէ։ Եկեղեցու մասերին կարող եք ծանոթանալ ընդհանուր օրինակով՝ <button type="button" onClick={() => turn(true)}>Եկեղեցու ներսը</button></p>
        </> }} />
      </div>;
    })}
    <div data-inside="on" {...veil(!inside || part !== null)}>
      <SectionCard section={{ id: "church-inside", title: "Եկեղեցու ներսը", name: "Եկեղեցու ներսը", body: <p className="reading-body m-0 text-ink">
        Սա որևէ իրական եկեղեցու ներսը չէ, այլ ընդհանուր օրինակ, որ պարզ լինի՝ որն է խորանը, բեմը, նավը կամ գավիթը։ Սեղմեք մասի անունը, և այն կերևա մոդելի վրա՝ իր բացատրությամբ։ Իրական եկեղեցիներում չափերն ու դասավորությունը կարող են տարբեր լինել։
      </p> }} />
    </div>
    {all.map((section) => <div key={section.id} data-part={section.id} {...veil(section.id !== part)}><SectionCard section={section} /></div>)}
    {types ? <details id="types" className="v3-types paper-card group">
      <summary onClick={onSummaryClick}><span>{types.title}</span><ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} /></summary>
      <div>
        {summary ? <p className="reading-body m-0 whitespace-pre-line text-ink">{summary}</p> : null}
        {types.body}
      </div>
    </details> : null}
    {after}
  </div>;
}

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջը. դրսից/ներսից → եկեղեցի → մաս → նկարագրություն, 3D-ն փոխվում է տեղում. կանչում է topics.tsx-ը։
