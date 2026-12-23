import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ComponentType, type MouseEvent, type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { ShareButton } from "../components/share-button";
import "./columns.css";

/** Էջի մեկ մասը՝ առանձին քարտ աջում և մեկ տող ձախի ցանկում։ */
export type Section = {
  id: string;
  title: string;
  /** Իսկական համարը (օր.՝ հոգևոր աստիճանը). երբ կա, ցանկում հերթական համարի փոխարեն այն է։ */
  number?: string;
  /** Կարճ անունը ցանկում և մոդելի վրա։ */
  name: string;
  tag?: { label: string; canon: boolean };
  when?: string;
  /** Այս մասի հղումը («Կիսվել»)։ */
  share?: string;
  /** Բացվող տողերով քարտ. տողերը գնում են մինչև քարտի եզրը։ */
  rows?: boolean;
  body: ReactNode;
};

/** Ձախի մոդելը. `part`՝ որ մասն է կարդում մարդը, `closer`՝ մոտենալ դրան (սեղմեց ցանկում կամ մոդելի վրա)։ */
export type StageProps = { parts: { id: string; name: string }[]; part: string; closer: boolean; onPick: (id: string) => void; onWhole: () => void };

/** Եկեղեցու 3D մոդելը իր ճյուղում է (feat/church-3d). երբ այն կա, կառուցվածքի էջում երևում է, երբ չկա՝ միայն ցանկն է։ */
const stages = import.meta.glob<{ GuideStage: ComponentType<StageProps> }>("../church3d/guide-stage.tsx");
const openStage = Object.values(stages)[0];
export const ChurchStage = openStage ? lazy(() => openStage().then((module) => ({ default: module.GuideStage }))) : null;

/** Որ մասն է հիմա կարդում մարդը՝ ըստ ոլորման։ */
function useReading(ids: string[], aside: { current: HTMLElement | null }) {
  const [now, setNow] = useState(ids[0]);
  /** Ձախ սյունակը կպած է էկրանի վերևին (հեռախոսում մոդելը մի քիչ փոքրանում է, որ կարդալու տեղ լինի)։ */
  const [stuck, setStuck] = useState(false);
  /** Սեղմել են. ցանկում ընտրվածը մնում է սա, մինչև մարդն ինքը ոլորի։ */
  const held = useRef(false);
  const key = ids.join();
  useEffect(() => {
    const list = key.split(",");
    let queued = 0;
    const update = () => {
      queued = 0;
      const box = aside.current;
      setStuck(Boolean(box && window.scrollY > 40 && box.getBoundingClientRect().top <= parseFloat(getComputedStyle(box).top) + 1));
      if (held.current) return;
      const narrow = !matchMedia("(min-width: 960px)").matches;
      const line = narrow ? (aside.current?.firstElementChild?.getBoundingClientRect().bottom ?? 0) + 64 : window.innerHeight * 0.32;
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const seen = list.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
      setNow(end && window.scrollY > 40 ? list[list.length - 1] : seen[seen.length - 1] ?? list[0]);
    };
    const onScroll = () => { queued ||= requestAnimationFrame(update); };
    const free = () => { held.current = false; delete document.documentElement.dataset.jump; };
    const hands = ["wheel", "touchmove", "keydown"] as const;
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    for (const name of hands) window.addEventListener(name, free, { passive: true });
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", onScroll);
      for (const name of hands) window.removeEventListener(name, free);
      delete document.documentElement.dataset.jump;
    };
  }, [key, aside]);
  // `data-jump`՝ էջն ինքն է գնում սեղմած մասին. լողացող վերևի տողը այդ պահին չի երևում (head.tsx)
  const hold = useCallback((id: string) => { held.current = true; document.documentElement.dataset.jump = ""; setNow(id); }, []);
  return { now, hold, stuck };
}

export function SectionCard({ section, on }: { section: Section; on?: boolean }) {
  const { id, title, tag, when, share, rows, body } = section;
  return <section id={id} className="v3-item paper-card" data-on={on || undefined} data-rows={rows || undefined} data-find-group>
    <header><h3>{title}</h3>{share ? <ShareButton className="v3-item-share" pageUrl={share} exact /> : null}</header>
    {tag ? <p className="v3-item-tag" data-canon={tag.canon || undefined}>{tag.label}</p> : null}
    {when ? <p className="v3-item-when"><CalendarDays aria-hidden="true" size={15} />{when}</p> : null}
    <div className="v3-item-body">{body}</div>
  </section>;
}

/** Երկու սյունակ. ձախում կպած մոդելը և ցանկը (հեռախոսում՝ վերևում), աջում՝ քարտերը։ `aside`՝ ինչ դնել ձախում, երբ էջը մեկ մաս ունի։ */
export function Columns({ sections, numbered, stage: Stage, top, before, after, aside }: {
  sections: Section[]; numbered?: boolean; stage?: ComponentType<StageProps> | null; top?: ReactNode; before?: ReactNode; after?: ReactNode; aside?: ReactNode;
}) {
  const side = useRef<HTMLElement>(null);
  const ranked = sections.some((section) => section.number);
  const strip = useRef<HTMLElement>(null);
  const [closer, setCloser] = useState(false);
  const { now, hold, stuck } = useReading(sections.map((section) => section.id), side);
  const open = useCallback((id: string) => {
    hold(id);
    setCloser(true);
    document.getElementById(id)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [hold]);
  const whole = useCallback(() => setCloser(false), []);
  const click = (event: MouseEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    open(id);
  };
  // Ընտրված տողը միշտ երևում է ցանկում (հեռախոսում՝ մեջտեղում)
  useEffect(() => {
    const box = strip.current;
    const item = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !item) return;
    box.scrollTo({ left: item.offsetLeft - (box.clientWidth - item.offsetWidth) / 2, top: item.offsetTop - (box.clientHeight - item.offsetHeight) / 2, behavior: "smooth" });
  }, [now]);
  const many = sections.length > 1;
  return <div className="v3-columns" data-stage={Stage ? true : undefined} data-many={many || undefined}>
    {many ? <aside className="v3-aside" ref={side} data-stuck={stuck || undefined}><div>
      {top}
      {Stage ? <div className="v3-model paper-card"><Suspense fallback={null}><Stage parts={sections} part={now} closer={closer} onPick={open} onWhole={whole} /></Suspense></div> : null}
      <nav className="v3-toc paper-card" aria-label="Էջի մասերը" ref={strip}>
        {sections.map(({ id, name, number }, index) => <a key={id} href={`#${id}`} aria-current={id === now || undefined} onClick={(event) => click(event, id)}>{numbered ? <i aria-hidden="true">{ranked ? number : index + 1}</i> : null}<span>{name}</span></a>)}
      </nav>
    </div></aside> : aside ? <aside className="v3-aside v3-aside-art"><div>{aside}</div></aside> : null}
    <div className="v3-items">
      {before}
      {sections.map((section) => <SectionCard key={section.id} section={section} on={many && section.id === now} />)}
      {after}
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. թեմայի էջի երկու սյունակը (տիրոջ ընտրած «Ա» տարբերակ). մասերի ցանկը, մոդելը և քարտերը։
