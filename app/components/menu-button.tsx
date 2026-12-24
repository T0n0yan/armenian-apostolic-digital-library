import type { CSSProperties, Ref } from "react";
import { useRef } from "react";

import ArmenianEternity from "../assets/armenian-eternity.svg";
import CrownWreath from "../assets/crown-olive-wreath.webp";
import CrownWreathSmall from "../assets/crown-olive-wreath-112.webp";
import { useSlowTurn } from "./use-slow-turn";
import "./menu-button.css";

type Props = { ref: Ref<HTMLButtonElement>; open: boolean; unread: boolean; onClick: () => void };

/** Մենյուի կոճակը՝ ջրի կաթիլի պես ապակի։ Փայլերը կանգնած են, պտտվում է միայն պսակը նշանի հետ։ */
export function MenuButton({ ref, open, unread, onClick }: Props) {
  const mark = useRef<HTMLSpanElement>(null);
  useSlowTurn(mark);
  return <button
    ref={ref}
    className="menu-glass pointer-events-auto relative grid size-[62px] cursor-pointer place-items-center rounded-full p-0 outline-none transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-[rgb(217_181_111/26%)] active:scale-95"
    type="button"
    aria-label={open ? "Փակել մենյուն" : "Բացել մենյուն"}
    aria-expanded={open}
    onClick={onClick}
  >
    <span ref={mark} className="pointer-events-none grid size-[56px] place-items-center" aria-hidden="true">
      <img className={`absolute size-[56px] object-contain opacity-90 transition-transform duration-700 ease-out ${open ? "rotate-[120deg]" : ""}`} src={CrownWreathSmall} srcSet={`${CrownWreathSmall} 112w, ${CrownWreath} 168w`} sizes="56px" fetchPriority="low" width={168} height={168} alt="" />
      <span className="gold-mark relative size-[25px]" style={{ "--mark": `url(${ArmenianEternity})` } as CSSProperties} />
    </span>
    {/* Փոքր կետ՝ անձնական չատում չկարդացված կա (միայն երկու կողմին)։ */}
    {unread && !open ? <span className="pointer-events-none absolute right-2.5 top-2.5 size-2.5 rounded-full bg-gold-bright" aria-hidden="true" /> : null}
  </button>;
}

// Ինչ է անում այս ֆայլը. նկարում է մենյուի կլոր կոճակը, կանչում է site-nav.tsx-ը։
