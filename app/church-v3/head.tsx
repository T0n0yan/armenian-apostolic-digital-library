import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { BackLink } from "../components/back-link";
import { HeadFind } from "./find";
import { parentView, sectionIndex, viewPath } from "./path";
import type { Decks, View } from "./types";
import type { Find } from "./use-find";
import "../components/water-glass.css";
import "./glass.css";

type Props = { view: View; decks: Decks; find: Find };

/** Վերևի տողը. հետ կոճակը և կայքի ընդհանուր բացվող որոնումը, ապակու տեսքով (glass.css)։ `title`՝ լողացող տողի մեջտեղում։ */
export function Head({ view, decks, find, title }: Props & { title?: string }) {
  const back = view.kind === "read" ? decks[""][sectionIndex(view, decks)].title : "Կարգեր և վարքեր";
  const inner = (label: string) => <><ArrowLeft aria-hidden="true" size={17} strokeWidth={2} /><span className="v3-tuck"><span>{label}</span></span></>;
  return <header className="v3-head" data-kind={view.kind}>
    {view.kind !== "deck" ? <BackLink className="v3-back" to={viewPath(parentView(view), decks)} aria-label={`Հետ՝ ${back}`}>{inner(back)}</BackLink> : <BackLink className="v3-back" to="/">{inner("Գրադարան")}</BackLink>}
    {title ? <strong className="v3-head-title">{title}</strong> : null}
    <HeadFind find={find} place={title ? "float" : "head"} />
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
      if (y < 160 || "jump" in document.documentElement.dataset) setOn(false);
      else if (Math.abs(y - before) > 6) setOn(y < before);
      if (Math.abs(y - before) > 6) before = y;
    };
    const onScroll = () => { queued ||= requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(queued); };
  }, []);
  const shown = on ? props.find.at !== "head" : props.find.at === "float"; // մեկ որոնում միաժամանակ, բացված դաշտը ոլորելիս չի թաքնվում
  return <div className="v3-float water-glass" data-on={shown || undefined} inert={!shown}><Head {...props} /></div>;
}

// Ինչ է անում այս ֆայլը. էջերի վերևի տողը (հետ, որոնում) և ոլորելիս հայտնվող կարճ տարբերակը։
