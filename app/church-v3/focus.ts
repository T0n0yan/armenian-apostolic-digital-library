import { useEffect } from "react";

/** Նոր էջում ստեղնաշարը և ընթերցող ծրագիրը սկսում են վերնագրից. կոճակը, որ սեղմել էին, այլևս չկա։ `turn`՝ որերորդ անցումն է (0՝ էջը նոր է բացվել)։ */
export function useTitleFocus(arrived: boolean, turn: number) {
  useEffect(() => {
    if (!turn || !arrived || (document.activeElement && document.activeElement !== document.body)) return;
    const title = document.querySelector<HTMLElement>(".v3-page h1, .v3-slide[data-now] h1");
    if (!title) return;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }, [arrived, turn]);
}

// Ինչ է անում այս ֆայլը. էջից էջ անցնելուց հետո ֆոկուսը դնում է վերնագրի վրա. կանչում են experience.tsx-ը և reading.tsx-ը։
