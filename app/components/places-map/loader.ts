import { useEffect, useRef, useState } from "react";

/** Քարտեզի բեռնման նկարը և ուշ բեռնումը (մանր քարտեզը՝ միայն էկրանին մոտենալիս)։ Hook-երի հերթականությունը՝ նույնը, ինչ PlacesMap-ում էր։ */
export function useMapLoader(ready: boolean, focus: string | undefined) {
  // Բեռնման նկարը (անվերջ փայլով) հանվում է, երբ քարտեզը երևաց. թաքնված էլ էր պրոցեսոր ծախսում։
  const [loaderGone, setLoaderGone] = useState(false);
  // Մարումը (.45 վ) ավարտվելուց հետո։
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setLoaderGone(true), 600);
    return () => window.clearTimeout(timer);
  }, [ready]);
  const frame = useRef<HTMLDivElement>(null);
  const [loadMap, setLoadMap] = useState(!focus);
  // Detail maps are often below long text/photos: download MapLibre and tiles near the viewport.
  useEffect(() => {
    if (loadMap) return;
    if (!("IntersectionObserver" in window) || !frame.current) { setLoadMap(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setLoadMap(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [loadMap]);
  return { loaderGone, frame, loadMap };
}

// Ինչ է անում այս ֆայլը. սրբավայրերի քարտեզի բեռնման վիճակը. երբ հանել բեռնման նկարը և երբ սկսել քարտեզի ներբեռնումը։
// Կանչում է places-map.tsx-ը։
