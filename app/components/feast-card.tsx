import { ArrowRight, BookOpen } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router";

import { feastLiturgyOn, HOME_FEASTS, homeFeastNow } from "../utils/home-feasts";
import "./water-glass.css";
import "./feast-card.css";

/** Տոնի օրը գլխավոր էջից ուղիղ դեպի նրա կարգը (օր.՝ Նռնօրհնեք)։ Մյուս օրերին չի երևում, նկարն էլ չի բեռնվում։ */
export function FeastCard() {
  useEffect(() => {
    const check = () => {
      const feast = homeFeastNow();
      if (feast) document.documentElement.dataset.feast = feast.id;
      else delete document.documentElement.dataset.feast;
      document.documentElement.toggleAttribute("data-feast-liturgy", feastLiturgyOn());
    };
    check();
    // Բաց մնացած էջում էլ ժամանակին հայտնվում և անհետանում է։
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, []);
  return HOME_FEASTS.map(({ id, when, title, note, liturgy, to, image }) => <div key={id} data-id={id} className="feast-card water-glass mx-auto mt-3 w-full max-w-[600px] rounded-card text-ink">
    <Link className="flex items-center gap-3 px-4 py-2.5 text-ink no-underline" to={to}>
      <img className="h-auto shrink-0" src={image.src} width={image.width} height={image.height} alt="" loading="lazy" decoding="async" />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <small className="text-[0.8125rem] leading-snug text-gold">{when}</small>
        <strong className="font-noto text-[1.0625rem] leading-snug font-semibold">{title}</strong>
        {note ? <span className="text-[0.8125rem] leading-snug text-muted">{note}</span> : null}
      </span>
      <ArrowRight className="shrink-0 text-gold" aria-hidden="true" size={19} strokeWidth={1.8} />
    </Link>
    {liturgy ? <Link className="feast-liturgy mx-4 min-h-[46px] items-center gap-3 py-2.5 text-ink no-underline" to="/liturgy">
      <BookOpen className="shrink-0 text-gold" aria-hidden="true" size={20} strokeWidth={1.7} />
      <span className="min-w-0 flex-1 font-noto text-[0.9375rem] leading-snug font-semibold">Հետևել Սուրբ Պատարագին</span>
      <ArrowRight className="shrink-0 text-gold" aria-hidden="true" size={19} strokeWidth={1.8} />
    </Link> : null}
  </div>);
}

// Ինչ է անում այս ֆայլը. տոնի քարտը գլխավոր էջում. կանչում է routes/home.tsx-ը, տոները և ժամերը՝ utils/home-feasts.ts։
