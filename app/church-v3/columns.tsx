import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { ShareButton } from "../components/share-button";
import type { Section } from "./groups";
import { freeHead, holdHead, onHands } from "./hands";
import "./columns.css";

/** Որ մասն է հիմա կարդում մարդը՝ ըստ ոլորման։ */
function useReading(ids: string[], aside: { current: HTMLElement | null }) {
  const [now, setNow] = useState(ids[0]);
  /** Սեղմել են. ցանկում ընտրվածը մնում է սա, մինչև մարդն ինքը ոլորի։ */
  const held = useRef(false);
  const key = ids.join();
  useEffect(() => {
    const list = key.split(",");
    let queued = 0;
    const update = () => {
      queued = 0;
      if (held.current) return;
      const narrow = !matchMedia("(min-width: 960px)").matches;
      const line = narrow ? (aside.current?.firstElementChild?.getBoundingClientRect().bottom ?? 0) + 64 : window.innerHeight * 0.32;
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const seen = list.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
      setNow(end && window.scrollY > 40 ? list[list.length - 1] : seen[seen.length - 1] ?? list[0]);
    };
    const onScroll = () => { queued ||= requestAnimationFrame(update); };
    const stop = onHands(() => { held.current = false; freeHead(); });
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", onScroll);
      stop();
      freeHead();
    };
  }, [key, aside]);
  const hold = useCallback((id: string) => { held.current = true; holdHead(); setNow(id); }, []);
  return { now, hold };
}

export function SectionCard({ section, on }: { section: Section; on?: boolean }) {
  const { id, title, tag, when, share, rows, body } = section;
  return <section id={id} className="v3-item paper-card" data-on={on || undefined} data-rows={rows || undefined} data-find-group>
    <header><h2>{title}</h2>{share ? <ShareButton className="v3-item-share" pageUrl={share} exact /> : null}</header>
    {tag ? <p className="v3-item-tag" data-canon={tag.canon || undefined}>{tag.label}</p> : null}
    {when ? <p className="v3-item-when"><CalendarDays aria-hidden="true" size={15} />{when}</p> : null}
    <div className="v3-item-body">{body}</div>
  </section>;
}

/** Երկու սյունակ. ձախում կպած ցանկը (հեռախոսում՝ վերևում), աջում՝ քարտերը։ Մեկ մասով էջում ձախ սյունակ չկա, քարտը ամբողջ լայնքով է։ */
export function Columns({ sections, numbered, few, before, after }: {
  sections: Section[]; numbered?: boolean; /** Կարճ էջ. հեռախոսում վերևի ցանկը պետք չէ։ */ few?: boolean; before?: ReactNode; after?: ReactNode;
}) {
  const side = useRef<HTMLElement>(null);
  const ranked = sections.some((section) => section.number);
  const strip = useRef<HTMLElement>(null);
  const { now, hold } = useReading(sections.map((section) => section.id), side);
  const open = useCallback((id: string) => {
    hold(id);
    document.getElementById(id)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [hold]);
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
  return <div className="v3-columns" data-many={many || undefined} data-few={few || undefined}>
    {many ? <aside className="v3-aside" ref={side}><div>
      <nav className="v3-toc paper-card" aria-label="Էջի մասերը" ref={strip}>
        {sections.map(({ id, name, number }, index) => <a key={id} href={`#${id}`} aria-current={id === now || undefined} onClick={(event) => click(event, id)}>{numbered ? <i aria-hidden="true">{ranked ? number : index + 1}</i> : null}<span>{name}</span></a>)}
      </nav>
    </div></aside> : null}
    <div className="v3-items">
      {before}
      {sections.map((section) => <SectionCard key={section.id} section={section} on={many && section.id === now} />)}
      {after}
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. թեմայի էջի երկու սյունակը (տիրոջ ընտրած «Ա» տարբերակ). մասերի ցանկը և քարտերը։
