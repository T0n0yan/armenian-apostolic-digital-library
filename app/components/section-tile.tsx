import type { ReactNode } from "react";
import { NavLink } from "react-router";

import { NewBadge } from "./new-badge";

/** Բաժնի սալիկը մենյուում. անունը երբեք չի կտրվում, մեծ տառաչափի դեպքում սալիկը բարձրանում է։ */
export function SectionTile({ to, name, icon, open, onPick, emojiId, hidden = false }: {
  to: string; name: ReactNode; icon: ReactNode; open: boolean; onPick: () => void; emojiId?: string | null; /** Թաքցված թեմա (երևում է միայն տիրոջը)։ */ hidden?: boolean;
}) {
  return <li className="grid min-w-0">
    <NavLink className={({ isActive }) => `menu-tile relative flex min-h-[54px] items-center gap-1.5 rounded-control px-2 py-2 font-noto text-[0.8125rem] leading-[1.3] font-semibold no-underline outline-none focus-visible:ring-3 focus-visible:ring-[rgb(217_181_111/34%)] ${isActive ? "text-gold-bright" : "text-ink"}`}
      to={to} tabIndex={open ? 0 : -1} onClick={onPick}>
      <span className="grid size-5 shrink-0 place-items-center text-gold-bright" data-telegram-emoji-id={emojiId ?? undefined}>{icon}</span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{name}</span>
      {/* «Նոր»-ը տեքստից առանձին է, սալիկի բարձրության մեջտեղում (տիրոջ որոշում, 2026-12-27) */}
      <NewBadge path={to} className="px-1.5" />
      {hidden ? <span className="absolute top-1 right-2 font-sans text-[0.5625rem] text-faint">թաքցված</span> : null}
    </NavLink>
  </li>;
}

// Ինչ է անում այս ֆայլը. մենյուի «Բաժիններ»-ի մեկ սալիկը («Նոր» նշանը՝ աջից, մեջտեղում). կանչում է site-nav.tsx-ը, տեսքը՝ menu-tiles.css։
