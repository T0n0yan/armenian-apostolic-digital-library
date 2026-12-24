import type {ReactNode} from "react";
import {Link, useNavigate} from "react-router";

/** «← բաժին» հղումը. բաժնի էջը վերադառնում է սեղմված նյութի մոտ (use-return-anchor.ts)։ */
const BACK_STATE = { back: true };

/** Պատմության նախորդ քայլը հենց այս հասցե՞ն է (Navigation API. որտեղ չկա՝ ոչ)։ */
function cameFrom(to: string) {
    type Entry = { index: number; url: string | null };
    const history = (window as { navigation?: { currentEntry: Entry | null; entries(): Entry[] } }).navigation;
    const url = history?.entries()[(history.currentEntry?.index ?? 0) - 1]?.url;
    return Boolean(url) && new URL(url!).pathname === new URL(to, window.location.href).pathname;
}

/**
 * «← Ծնող» կոճակը (ամբողջ կայքում). միշտ տանում է այն էջը, որի անունը գրված է վրան (`to`), որտեղից էլ մարդը եկած լինի
 * (տիրոջ որոշում, 2026-12-24)։ Եթե նախորդ էջը հենց դա է, գնում է բրաուզերի «հետ»-ով, որ ոլորման դիրքը վերականգնվի։
 */
export function BackLink({to, className, children, ...rest}: { to: string; className: string; children: ReactNode; "aria-label"?: string }) {
    const navigate = useNavigate();
    return (<Link {...rest} className={className} to={to} state={BACK_STATE} onClick={(event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (cameFrom(to)) { event.preventDefault(); navigate(-1); }
    }}>{children}</Link>);
}

// Ինչ է անում այս ֆայլը. «← հետ» կոճակը՝ միշտ դեպի վրան գրված էջը։ Կանչում են page-layout.tsx-ը (բոլոր էջերի վերնագիրը) և church-v3/head.tsx-ը։
