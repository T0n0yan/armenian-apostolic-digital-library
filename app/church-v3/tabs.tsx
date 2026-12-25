import { useMemo, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { ShareButton } from "../components/share-button";
import { untilFound } from "../utils/until-found";
import { groupsOf, type Group, type Section } from "./groups";
import { useTabs } from "./use-tabs";
import "./tabs.css";

/** Մասի ներսը. վերևում պիտակը, «երբ»-ը և «Կիսվել»-ը, հետո՝ տեքստը։ */
function Inside({ section: { tag, when, share, body } }: { section: Section }) {
  return <div className="v3-part-body">
    {tag || when || share ? <div className="v3-part-facts">
      <div>
        {tag ? <p className="v3-part-tag" data-canon={tag.canon || undefined}>{tag.label}</p> : null}
        {when ? <p className="v3-part-when"><CalendarDays aria-hidden="true" size={15} />{when}</p> : null}
      </div>
      {share ? <ShareButton className="v3-item-share" pageUrl={share} exact /> : null}
    </div> : null}
    {body}
  </div>;
}

type PartProps = { section: Section; loose: boolean; open: boolean; toggle: (id: string) => void; reveal: (id: string, sub?: string) => void; seen: (id: string) => void };

/** Մեկ վերնագիր՝ բացվող տող, տակը՝ ենթավերնագրերի կոճակները։ Եթե բաժնում մեկ-երկու մաս է, տեքստը միշտ բաց է։ */
function Part({ section, loose, open, toggle, reveal, seen }: PartProps) {
  const { id, title, number, subs = [], rows } = section;
  if (loose) return <section id={id} className="v3-part" data-loose data-rows={rows || undefined} data-find-group>
    <h2 className={rows ? "sr-only" : undefined}>{title}</h2><Inside section={section} />
  </section>;
  const click = (event: MouseEvent) => { event.preventDefault(); toggle(id); };
  return <div className="v3-part" data-solo={(subs.length === 1 && title.length < 16) || undefined}>
    <details id={id} data-find-group open={open} onToggle={(event) => { if (event.target === event.currentTarget && event.currentTarget.open) seen(id); }}>
      <summary onClick={click}>{number ? <i aria-hidden="true">{number}</i> : null}<h2>{title}</h2><ChevronDown className="disclosure-chevron" aria-hidden="true" size={19} /></summary>
      <Inside section={section} />
    </details>
    {subs.length ? <div className="v3-subs">{subs.map((sub) => <button key={sub} type="button" aria-label={`${title}, ${sub}`} onClick={() => reveal(id, sub)}>{sub}</button>)}</div> : null}
  </div>;
}

/** Համակարգչի ձախ սյունակը՝ բոլոր վերնագրերը, բաժիններով։ */
function Contents({ groups, at, now, reveal }: { groups: Group[]; at: number; now: string | null; reveal: (id: string) => void }) {
  const click = (event: MouseEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    reveal(id);
  };
  return <aside className="v3-aside"><div><nav className="v3-toc paper-card" aria-label="Էջի մասերը">
    {groups.map(({ key, label, sections }, index) => <div key={key} className="v3-toc-group" role="group" aria-label={label}>
      {groups.length > 1 && key !== "ask" ? <b aria-hidden="true">{label}</b> : null}
      {sections.map(({ id, name, number }, place) => <a key={id} href={`#${id}`} aria-current={(index === at && (now ? now === id : place === 0)) || undefined} onClick={(event) => click(event, id)}>{number ? <i aria-hidden="true">{number}</i> : null}<span>{name}</span></a>)}
    </div>)}
  </nav></div></aside>;
}

/** Երկար թեմայի էջը. հեռախոսում՝ երեք բաժին ներքևի կոճակներով, համակարգչում՝ ձախում վերնագրերը, աջում՝ ընտրված մասը։ */
export function Tabs({ sections, after }: { sections: Section[]; after?: ReactNode }) {
  const groups = useMemo(() => groupsOf(sections), [sections]);
  const { root, panels, at, now, setNow, turn, toggle, reveal } = useTabs(groups);
  // Սկզբում բաց մասը դնում է սերվերը, հետո `details`-ը ինքն է պահում իր վիճակը
  const opened = useMemo(() => new Set(groups.flatMap((group, index) => index === at && now && !group.loose ? [now] : [])), []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="v3-columns v3-tabs" data-at={at} data-many ref={root}>
    <Contents groups={groups} at={at} now={now} reveal={reveal} />
    <div className="v3-items">
      <div className="v3-panels" ref={panels}>
        {groups.map((group, index) => <div key={group.key} className="v3-panel" data-panel={index} {...untilFound(index !== at)}>
          <div className="v3-parts paper-card">{group.sections.map((section) => <Part key={section.id} section={section} loose={group.loose} open={opened.has(section.id)} toggle={toggle} reveal={reveal} seen={setNow} />)}</div>
        </div>)}
      </div>
      {after}
    </div>
    {groups.length > 1 ? <nav className="v3-bar water-glass" aria-label="Էջի բաժինները" style={{ "--n": groups.length, "--at": at } as CSSProperties}>
      <i aria-hidden="true" />
      {groups.map(({ key, label }, index) => <button key={key} type="button" aria-current={index === at || undefined} onClick={() => index === at ? panels.current?.scrollIntoView({ block: "start", behavior: "smooth" }) : turn(index)}>{label}</button>)}
    </nav> : null}
  </div>;
}

// Ինչ է անում այս ֆայլը. երկար թեմայի էջի տեսքը (բաժինները, բացվող վերնագրերը, ներքևի կոճակները). կանչում է topics.tsx-ը, վարքը՝ use-tabs.ts։
