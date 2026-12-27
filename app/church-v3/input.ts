import { useEffect, useRef, type RefObject } from "react";
import { WHEEL_END, wheelPull } from "./wheel";

type Handlers = { step: (by: number) => void; pull: (units: number) => void; land: (by: number) => void; drag: (pixels: number) => void; release: (speed: number) => void; tap: (x: number, y: number) => void; hover: (x: number, y: number, on: boolean) => void };

/** Որոնման դաշտն ու արդյունքները (find.tsx) սլայդերը չեն շարժում. անիվը՝ միայն արդյունքների վրա։ */
const free = (event: Event, where = "[data-free]") => Boolean((event.target as HTMLElement).closest?.(where));

/**
 * Անիվ և trackpad՝ որքան քաշում ես, այնքան նկար (wheel.ts). ստեղներ՝ մեկ-մեկ. մատ՝ կողքի (դեսկթոփում նաև վեր-վար)։
 * `mouse`՝ կարելի է քաշել նաև մկնիկով (նեղ պատուհանում, որտեղ հեռախոսի տեսքն է)։
 */
export function useDeckInput(area: RefObject<HTMLElement | null>, active: boolean, spacing: () => { axis: "x" | "both"; mouse: boolean }, handlers: Handlers) {
  const live = useRef({ handlers, spacing });
  useEffect(() => { live.current = { handlers, spacing }; });

  useEffect(() => {
    const element = area.current;
    if (!element || !active) return;
    const wheel = wheelPull();
    const firefox = navigator.userAgent.includes("Firefox");
    const windows = navigator.platform.includes("Win");
    let quiet = 0;
    const tell = ({ pull, land }: { pull: number; land: number | null }) => {
      if (land !== null) live.current.handlers.land(land); else if (pull) live.current.handlers.pull(pull);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || free(event, ".v3-find-panel")) return; // մասշտաբ կամ որոնման արդյունքներ
      event.preventDefault();
      const old = event as WheelEvent & { wheelDeltaX?: number; wheelDeltaY?: number };
      const [delta, raw] = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? [event.deltaY, old.wheelDeltaY] : [event.deltaX, old.wheelDeltaX];
      if (!delta) return;
      const pixels = firefox && event.deltaMode === 1 ? delta * 50 : windows && raw ? -raw : delta;
      tell(wheel.push(pixels, raw ?? delta * -40, event.timeStamp));
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => tell(wheel.end()), WHEEL_END);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest?.("input, textarea, select, [contenteditable], dialog, [data-free]")) return;
      const by = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1, Home: -99, End: 99 }[event.key];
      if (!by) return;
      event.preventDefault();
      live.current.handlers.step(by);
    };

    let held: { id: number; x: number; y: number; axis: "x" | "y" | null; trail: { at: number; by: number }[] } | null = null;
    let swiped = 0;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && (!live.current.spacing().mouse || event.button)) return;
      if (!event.isPrimary || free(event)) return;
      held = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, trail: [] };
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && !held) { live.current.handlers.hover(event.clientX, event.clientY, true); return; }
      if (!held || held.id !== event.pointerId) return;
      const { axis } = live.current.spacing();
      const dx = event.clientX - held.x;
      const dy = event.clientY - held.y;
      if (!held.axis) {
        if (Math.hypot(dx, dy) < 5) return;
        held.axis = axis === "both" && Math.abs(dy) > Math.abs(dx) ? "y" : "x";
        if (axis === "x" && Math.abs(dy) > Math.abs(dx) * 1.2) { held = null; return; }
        element.setPointerCapture?.(event.pointerId);
      }
      const by = held.axis === "x" ? dx : dy;
      // Վերջին 80 մվրկ-ն է պետք. դրանից է երևում, թե մատն ինչ արագությամբ է պոկվում
      held.trail = [...held.trail.filter(({ at }) => event.timeStamp - at < 80), { at: event.timeStamp, by }];
      live.current.handlers.drag(by);
    };
    const onUp = (event: PointerEvent) => {
      if (!held || held.id !== event.pointerId) return;
      if (held.axis) {
        swiped = event.timeStamp;
        const [first, last] = [held.trail[0], held.trail[held.trail.length - 1]];
        const fresh = event.type === "pointerup" && last && event.timeStamp - last.at < 80 && last.at > first.at;
        live.current.handlers.release(fresh ? (last.by - first.by) / (last.at - first.at) : 0);
      }
      held = null;
    };
    const onClick = (event: MouseEvent) => {
      if (event.timeStamp - swiped < 350) { event.preventDefault(); event.stopPropagation(); return; }
      if ((event.target as HTMLElement).closest("a, button, [data-dial], [data-free]")) return;
      live.current.handlers.tap(event.clientX, event.clientY);
    };
    const onLeave = () => live.current.handlers.hover(0, 0, false);

    element.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onUp);
    element.addEventListener("pointerleave", onLeave);
    element.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(quiet);
      element.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onUp);
      element.removeEventListener("pointerleave", onLeave);
      element.removeEventListener("click", onClick, true);
    };
  }, [area, active]);
}

// Ինչ է անում այս ֆայլը. անիվը, trackpad-ը, մատը և ստեղները հաղորդում է շարժիչին (director.ts)՝ որքան է քաշված և երբ կանգնել։
