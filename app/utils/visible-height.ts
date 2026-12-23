import { useLayoutEffect, type RefObject } from "react";

/** Էկրանի իսկապես երևացող բարձրությունը (առանց ստեղնաշարի) դնում է `--visible`-ում, որ պատուհանը ստեղնաշարի տակ չմնա։ */
export function useVisibleHeight(node: RefObject<HTMLElement | null>, on = true) {
  useLayoutEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    const measure = () => node.current?.style.setProperty("--visible", `${Math.round(view.height)}px`);
    measure();
    view.addEventListener("resize", measure);
    return () => view.removeEventListener("resize", measure);
  }, [node, on]);
}

// Ինչ է անում այս ֆայլը. որոնման պատուհանների համար հաշվում է, թե ստեղնաշարից վերև ինչքան տեղ կա։
