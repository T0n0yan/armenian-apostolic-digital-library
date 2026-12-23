import { ArrowLeft } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { Link } from "react-router";
import { BackLink, HeaderSearchLink } from "../components/page-layout";
import { dayMonth } from "../utils/church-calendar";
import { FindField } from "./find";
import { GoLink, type Go } from "./parts";
import { parentView, sectionIndex } from "./path";
import { Shared } from "./topic";
import type { Decks, View } from "./types";

type Props = { view: View; decks: Decks; go: Go; search: () => void };
const LOOK = "v3-back inline-flex min-h-11 min-w-0 items-center gap-[7px] rounded-control px-[2px] text-sm font-bold text-gold-bright no-underline transition-colors hover:text-ink";

/** Վերևի տողը. նույն կոճակները, նույն չափն ու տեղը, ինչ կայքի մյուս էջերում (page-layout.tsx, HeaderBar)։ `title`՝ լողացող տողի մեջտեղում։ */
export function Head({ view, decks, go, search, title }: Props & { title?: string }) {
  const [finding, setFinding] = useState(false);
  const back = view.kind === "read" ? decks[""][sectionIndex(view, decks)].title : "Կարգեր և վարքեր";
  const inner = (label: string) => <><ArrowLeft aria-hidden="true" size={17} strokeWidth={2} /><span className="truncate">{label}</span></>;
  // Մեծ էկրանում դաշտը բացվում է հենց այստեղ, հեռախոսում՝ որոնման պատուհանը
  const open = () => { if (matchMedia("(min-width: 768px) and (min-height: 521px)").matches) setFinding(true); else search(); };
  return <header className="v3-head" data-kind={view.kind}>
    {view.kind !== "deck" ? <GoLink className={LOOK} to={parentView(view)} decks={decks} go={go} aria-label={`Հետ՝ ${back}`}>{inner(back)}</GoLink> : <BackLink className={LOOK} to="/">{inner("Գրադարան")}</BackLink>}
    {title ? <strong className="v3-head-title">{title}</strong> : null}
    {view.kind === "deck" ? <Today /> : null}
    <HeaderSearchLink onSearch={open} />
    {finding ? <FindField onClose={() => setFinding(false)} /> : null}
  </header>;
}

/** Երկար էջերում վերև ոլորելիս հայտնվող կարճ տողը՝ կլորացված, անթափանց, որ տեքստը դրա տակից չերևա։ */
export function FloatingHead(props: Props & { title: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let queued = 0;
    let before = window.scrollY;
    const update = () => {
      queued = 0;
      const y = window.scrollY;
      if (y < 160) setOn(false);
      else if (Math.abs(y - before) > 6) setOn(y < before);
      if (Math.abs(y - before) > 6) before = y;
    };
    const onScroll = () => { queued ||= requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(queued); };
  }, []);
  return <div className="v3-float" data-on={on || undefined} inert={!on}><Head {...props} /></div>;
}

/** Այսօրվա տոնը կամ պահքը՝ մեկ տողով գլխավոր էջի վերևում. տանում է օրացույցի այդ օրը։ */
function Today() {
  const today = useContext(Shared)?.extras.today;
  if (!today) return null;
  const name = today.feasts[0] ?? (today.fast ? (/^(Չորեքշաբթի|Ուրբաթ)$/u.test(today.fast) ? "պահքի օր" : today.fast) : "");
  return <Link className="v3-today" to={`/church/calendar#${today.day}`}><span>{name ? `Այսօր՝ ${name}` : `Այսօր՝ ${dayMonth(today.day)}`}</span></Link>;
}

// Ինչ է անում այս ֆայլը. էջերի վերևի տողը (հետ, այսօր, որոնում) և ոլորելիս հայտնվող կարճ տարբերակը։
