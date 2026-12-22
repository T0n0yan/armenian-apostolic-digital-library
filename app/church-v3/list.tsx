import { ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { paintTitle } from "./art";
import { measureLayout } from "./layout";
import { GoLink, Picture, type Go } from "./parts";
import { sectionIndex } from "./path";
import { fontsReady, pictureFonts } from "./placeholder";
import type { Decks, Slide, View } from "./types";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Վերնագիրը՝ նույն պատկերով, ինչ 3D-ում, որ փոխանցումը չերևա. իսկական h1-ը տակն է։ */
function ShelfTitle({ slide }: { slide: Slide }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const stage = document.querySelector<HTMLElement>(".v3-stage");
    if (!stage) return;
    let width = 0;
    let live = true;
    const paint = () => {
      if (!live || !canvas.current) return;
      width = stage.clientWidth;
      const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
      const art = paintTitle(canvas.current, slide, measureLayout(stage), false, ink, Math.min(3, window.devicePixelRatio || 1));
      Object.assign(canvas.current.style, { width: `${art.width}px`, height: `${art.height}px`, left: `${-art.pad}px`, top: `${-art.pad}px` });
      setReady(true);
    };
    if (fontsReady()) paint(); else void pictureFonts().then(paint);
    const observer = new ResizeObserver(() => { if (width && width !== stage.clientWidth) paint(); });
    observer.observe(stage);
    const theme = new MutationObserver(paint);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => { live = false; observer.disconnect(); theme.disconnect(); };
  }, [slide]);
  return <div className="v3-shelf-title"><canvas ref={canvas} aria-hidden="true" /><h1 className="v3-title" data-ghost={ready || undefined}>{slide.title}</h1></div>;
}

/** Բաժնի ներսը՝ գրքի ցանկի պես. նկար, վերնագիր և բոլոր թեմաները։ `onShow`՝ որ թեմայի նկարն է երևում։ */
export function ListContent({ view, decks, go, onShow }: { view: View; decks: Decks; go: Go; onShow?: (id: string | null) => void }) {
  const section = decks[""][sectionIndex(view, decks)];
  const topics = decks[view.deck];
  // Մկնիկի տակի թեմաները, որոնց նկարն արդեն պետք եղել է. վերջինը վերևում է
  const [seen, setSeen] = useState<{ ids: number[]; now: number | null }>({ ids: [], now: null });
  const show = (index: number) => {
    if (!onShow || !matchMedia("(hover: hover) and (min-width: 768px)").matches) return;
    setSeen((old) => ({ ids: old.ids.includes(index) ? old.ids : [...old.ids, index], now: index }));
    onShow(topics[index].id);
  };
  return <div className="v3-list">
    <div className="v3-shelf">
      <div className="v3-shelf-figure">
        <Picture slide={section} />
        {seen.ids.map((index) => <Picture key={index} slide={topics[index]} className="v3-shelf-other" on={index === seen.now} />)}
      </div>
      <ShelfTitle slide={section} />
      <p className="v3-text">{section.text}</p>
    </div>
    <ol className="v3-rows paper-card">
      {topics.map((topic, index) => <li key={topic.id} style={{ "--at": index } as React.CSSProperties} onPointerEnter={() => show(index)} onFocus={() => show(index)}>
        <GoLink className="v3-row" to={{ kind: "read", deck: view.deck, index }} decks={decks} go={go}>
          <b aria-hidden="true">{topic.letter}</b>
          <span><strong>{topic.title}</strong>{topic.text ? <small>{topic.text}</small> : null}</span>
          <ChevronRight aria-hidden="true" size={17} />
        </GoLink>
      </li>)}
    </ol>
  </div>;
}

// Ինչ է անում այս ֆայլը. v3-ի բաժնի ներսի էջը՝ ցանկը։ Սովորական HTML է, 3D-ն աշխատում է միայն մտնելու և դուրս գալու պահին։
