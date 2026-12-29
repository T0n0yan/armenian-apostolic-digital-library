import { ArrowRight, BookOpen } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";
import { Link } from "react-router";

import { liturgyNow } from "../utils/liturgy-now";
import "./liturgy-today-card.css";

// Սերվերում useLayoutEffect չկա (site-nav.tsx-ի նման)։
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Շաբաթ երեկոյից կիրակի 15:00, նաև մեծ տոներին՝ գլխավոր էջից ուղիղ դեպի Պատարագամատույց։ */
export function LiturgyTodayCard() {
  const [line, setLine] = useState("Այսօր կիրակի է");
  useIsomorphicLayoutEffect(() => {
    const check = () => {
      const now = liturgyNow(new Date());
      if (now) { setLine(now); document.documentElement.dataset.liturgy = "on"; }
      else delete document.documentElement.dataset.liturgy;
    };
    check();
    // Բաց մնացած էջում էլ ժամանակին հայտնվում և անհետանում է։
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, []);
  return <Link className="liturgy-today mx-auto mt-3 min-h-[68px] w-full max-w-[600px] items-center gap-3.5 rounded-card px-4 py-3 no-underline" to="/liturgy">
    <BookOpen className="shrink-0 text-[#ecd49c]" aria-hidden="true" size={26} strokeWidth={1.7} />
    <span className="grid min-w-0 flex-1 gap-0.5">
      <small className="text-[0.8125rem] leading-snug">{line}</small>
      <strong className="font-noto text-[1.0625rem] leading-snug font-semibold">Հետևել Սուրբ Պատարագին</strong>
    </span>
    <ArrowRight className="shrink-0 text-[#ecd49c]" aria-hidden="true" size={19} strokeWidth={1.8} />
  </Link>;
}

// Ինչ է անում այս ֆայլը. Պատարագի օրվա քարտը գլխավոր էջում. կանչում է routes/home.tsx-ը, ժամերը՝ utils/liturgy-now.ts։
