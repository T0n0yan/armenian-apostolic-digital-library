// Պատարագամատույցի նոտաները՝ ABC նոտագրությունից (abcjs-ը բեռնվում է միայն բացելիս)։
// Լայնությունը փոխվելիս նորից է դասավորում. նեղ էկրանին տողը կտրվում է բառերի միջև։
import { useEffect, useRef, useState } from "react";

import { breakable } from "../utils/patarag-book";

type Status = "loading" | "ready" | "error";

export function PataragNotes({ abc, title }: { abc: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const element = box.current;
    const target = paper.current;
    if (!element || !target) return;
    let alive = true;
    let lastWidth = 0;
    let observer: ResizeObserver | null = null;
    let frame = 0;
    const source = breakable(abc);
    import("abcjs").then(({ default: abcjs }) => {
      if (!alive) return;
      const draw = () => {
        const width = Math.floor(element.clientWidth);
        if (!width || Math.abs(width - lastWidth) < 16) return;
        lastWidth = width;
        // responsive՝ SVG-ն ինքն է սեղմվում տարայի լայնությամբ. staffwidth-ը՝ սեղմելուց առաջվա միավորներով
        const scale = width < 520 ? 0.74 : 0.92;
        abcjs.renderAbc(target, source, {
          responsive: "resize",
          staffwidth: Math.floor(width / scale) - 12,
          paddingleft: 0, paddingright: 0, paddingtop: 4, paddingbottom: 4,
          foregroundColor: "currentColor",
          wrap: { minSpacing: 1.25, maxSpacing: 2.1, preferredMeasuresPerLine: 12 },
          format: { vocalfont: "sans-serif 11" },
          add_classes: true,
        });
        target.querySelector("svg")?.setAttribute("aria-hidden", "true");
      };
      draw();
      setStatus("ready");
      // Չափվում է արտաքին տարան (min-w-0, պարունակությունից չի լայնանում)՝ հաջորդ կադրում
      observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); });
      observer.observe(element);
    }).catch(() => { if (alive) setStatus("error"); });
    return () => { alive = false; cancelAnimationFrame(frame); observer?.disconnect(); };
  }, [abc]);

  return (
    <figure className="m-0 grid min-w-0 gap-1" aria-label={`Նոտաներ. ${title}`}>
      {status === "loading" ? <p className="m-0 text-[0.7812rem] text-faint">Նոտաները բեռնվում են…</p> : null}
      {status === "error" ? <p className="m-0 text-[0.7812rem] text-faint">Նոտաները չհաջողվեց բեռնել։</p> : null}
      <div ref={box} className="min-w-0 overflow-hidden text-ink">
        <div ref={paper} className="patarag-notes" />
      </div>
    </figure>
  );
}
