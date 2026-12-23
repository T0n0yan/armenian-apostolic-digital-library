import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLocation, useNavigation } from "react-router";

import { isPsalmPagePath } from "../utils/material-path";
import { useRevisit, useWarmRoutes } from "../utils/revisit";

/**
 * A thin gold bar at the top while a page is loading, so a tap always shows that something is
 * happening, even on a slow connection. It creeps toward the end and finishes when the page is in.
 * Going to another page that takes more than a moment also shows that page's outline (its
 * skeleton) in the page's own colours until it arrives.
 */
// Կմախքները առանձին ֆայլում են (հիմնական ֆայլը չծանրանա), բեռնվում են էջը բացվելուց հետո։
const loadSkeleton = () => import("./page-skeleton");
const PageSkeleton = lazy(loadSkeleton);

export function NavigationProgress() {
  const navigation = useNavigation();
  const location = useLocation();
  const busy = navigation.state !== "idle";
  useRevisit();
  useWarmRoutes();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  // Only a move to another page (not a search on the same one, not sending a form) gets the outline.
  // Սաղմոսից սաղմոս՝ առանց կմախքի. էջը մնում է, միայն տեքստն է թարմանում (material.tsx)։
  const moving = navigation.state === "loading" && !navigation.formMethod && navigation.location.pathname !== location.pathname;
  const target = moving && !(isPsalmPagePath(location.pathname) && isPsalmPagePath(navigation.location.pathname)) ? navigation.location.pathname + navigation.location.search : null;
  const [skeleton, setSkeleton] = useState<string | null>(null);
  // «Հետ» (բրաուզերի, Telegram-ի). էջը վերադառնում է իր նախկին դիրքին, իսկ կմախքը միշտ վերևն է ցույց տալիս.
  // կմախքը այդ դեպքում չի ցուցադրվում, որ էջը չցատկի վերևից ներքև։
  const back = useRef(false);
  useEffect(() => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => void loadSkeleton());
    else setTimeout(() => void loadSkeleton(), 1500);
    const onPop = () => { back.current = true; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (!busy) back.current = false;
  }, [busy]);
  useEffect(() => {
    if (!target || back.current) { setSkeleton(null); return; }
    // Արագ եկող էջի համար (հեռախոսի cache) կմախք չկա. դանդաղի համար այն երևում է արագ և առանց երկար անցման։
    const timer = window.setTimeout(() => setSkeleton(target), 160);
    return () => window.clearTimeout(timer);
  }, [target]);

  // Կմախքը ծածկում է էկրանը, բայց տակի հին էջը շարունակում էր ոլորվել։ Կմախքի ժամանակ ոլորումն անջատված է.
  // դիրքը չի փոխվում (նոր էջը ինքն է որոշում իր դիրքը), ոլորման գծի տեղը մնում է, որ էջը կողքի չցատկի։
  useEffect(() => {
    if (!skeleton) return;
    const html = document.documentElement;
    const before = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
    html.style.overflow = "hidden";
    html.style.scrollbarGutter = "stable";
    // iPhone-ի Safari-ն overflow-ը միշտ չի հարգում մատով ոլորելիս, անիվը՝ որոշ բրաուզերներում։
    const stop = (event: Event) => { if (event.cancelable) event.preventDefault(); };
    window.addEventListener("touchmove", stop, { passive: false });
    window.addEventListener("wheel", stop, { passive: false });
    return () => {
      html.style.overflow = before.overflow;
      html.style.scrollbarGutter = before.gutter;
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("wheel", stop);
    };
  }, [skeleton]);

  useEffect(() => {
    if (busy) {
      setVisible(true);
      setProgress(0.08);
      const timer = window.setInterval(() => setProgress((value) => value + (0.9 - value) * 0.08), 200);
      return () => window.clearInterval(timer);
    }
    if (!visible) return;
    setProgress(1);
    const hide = window.setTimeout(() => { setVisible(false); setProgress(0); }, 350);
    return () => window.clearTimeout(hide);
  }, [busy]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {skeleton ? <Suspense fallback={null}><PageSkeleton pathname={skeleton} /></Suspense> : null}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[2010] h-[3px]" aria-hidden="true" style={{ opacity: visible ? 1 : 0, transition: "opacity 300ms" }}>
        <div className="h-full bg-[linear-gradient(90deg,#b07d2e,#f0d397,#b07d2e)] shadow-[0_0_10px_rgb(240_211_151/80%)]" style={{ width: `${progress * 100}%`, transition: "width 250ms ease-out" }} />
      </div>
    </>
  );
}

// Ինչ է անում այս ֆայլը. էջը բեռնվելիս վերևի ոսկե գիծը և դանդաղ էջի կմախքը (այդ ժամանակ էջը չի ոլորվում)։
// Կանչում է app/root.tsx-ը (ամեն էջում)։
