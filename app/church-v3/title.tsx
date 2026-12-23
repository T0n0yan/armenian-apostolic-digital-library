import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { paintTitle } from "./art";
import { onTheme } from "./color";
import { measureLayout } from "./layout";
import { fontsReady, pictureFonts } from "./placeholder";
import type { Slide } from "./types";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Ցանկի և ընթերցման էջի վերնագիրը՝ նույն պատկերով, ինչ 3D-ում, որ փոխանցումը չերևա. իսկական h1-ը տակն է։
 * Տեղը պատկերի բարձրությամբ է. եթե HTML-ը տողերը ուրիշ տեղում կտրի, ենթավերնագիրը միևնույնն է տակն է մնում։
 */
export function PaintedTitle({ slide }: { slide: Slide }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tall, setTall] = useState(0);
  useIsomorphicLayoutEffect(() => {
    const stage = document.querySelector<HTMLElement>(".v3-stage");
    if (!stage) return;
    let width = 0;
    let live = true;
    const paint = () => {
      if (!live || !canvas.current) return;
      width = stage.clientWidth;
      const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
      const art = paintTitle(canvas.current, slide, measureLayout(stage), ink, Math.min(3, window.devicePixelRatio || 1));
      Object.assign(canvas.current.style, { width: `${art.width}px`, height: `${art.height}px`, left: `${-art.pad}px`, top: `${-art.pad}px` });
      setTall(art.height - art.pad * 2);
    };
    if (fontsReady()) paint(); else void pictureFonts().then(paint);
    const observer = new ResizeObserver(() => { if (width && width !== stage.clientWidth) paint(); });
    observer.observe(stage);
    const stop = onTheme(paint);
    return () => { live = false; observer.disconnect(); stop(); };
  }, [slide]);
  return <div className="v3-painted" style={tall ? { minHeight: tall } : undefined}><canvas ref={canvas} aria-hidden="true" /><h1 className="v3-title" data-ghost={tall > 0 || undefined}>{slide.title}</h1></div>;
}

// Ինչ է անում այս ֆայլը. էջի վերնագիրը՝ canvas-ով նկարված, կետ առ կետ նույնը, ինչ 3D շարժիչինը (art.ts, paintTitle)։
