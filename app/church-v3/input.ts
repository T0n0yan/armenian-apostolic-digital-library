import { useEffect, useRef, type RefObject } from "react";

type Handlers = { step: (by: number) => void; drag: (slides: number) => void; release: (slides: number, speed: number) => void; tap: (x: number, y: number) => void; hover: (x: number, y: number, on: boolean) => void };

/**
 * Մկնիկի անիվ, trackpad, մատ, ստեղնաշար՝ մեկ քայլ = մեկ սլայդ։
 * Trackpad-ի իներցիան երկար է ուղարկում փոքր հրումներ. դրանք նոր քայլ չեն համարվում։
 */
export function useDeckInput(area: RefObject<HTMLElement | null>, active: boolean, spacing: () => { axis: "x" | "y" | "both"; size: number }, handlers: Handlers) {
  const live = useRef({ handlers, spacing });
  useEffect(() => { live.current = { handlers, spacing }; });

  useEffect(() => {
    const element = area.current;
    if (!element || !active) return;
    let lockedUntil = 0;
    let previous = 0;
    let previousAt = 0;
    let sum = 0;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // մասշտաբ
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 400 : 1;
      const delta = (Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * unit;
      const now = event.timeStamp;
      const paused = now - previousAt > 160;
      const fresh = paused || Math.abs(delta) > Math.abs(previous) * 1.6 + 12;
      previous = delta;
      previousAt = now;
      if (paused) sum = 0;
      if (now < lockedUntil && !(fresh && now > lockedUntil - 350)) return;
      if (now >= lockedUntil && !fresh && sum === 0 && Math.abs(delta) < 6) return;
      sum += delta;
      if (Math.abs(sum) < 18) return;
      live.current.handlers.step(Math.sign(sum));
      sum = 0;
      lockedUntil = now + 780;
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest?.("input, textarea, select, [contenteditable], dialog")) return;
      const by = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1, Home: -99, End: 99 }[event.key];
      if (!by) return;
      event.preventDefault();
      live.current.handlers.step(by);
    };

    let held: { id: number; x: number; y: number; at: number; axis: "x" | "y" | null; last: number; lastAt: number; speed: number } | null = null;
    let swiped = 0;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" || !event.isPrimary) return;
      held = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, axis: null, last: 0, lastAt: event.timeStamp, speed: 0 };
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") { live.current.handlers.hover(event.clientX, event.clientY, true); return; }
      if (!held || held.id !== event.pointerId) return;
      const { axis, size } = live.current.spacing();
      const dx = event.clientX - held.x;
      const dy = event.clientY - held.y;
      if (!held.axis) {
        if (Math.hypot(dx, dy) < 9) return;
        held.axis = axis === "both" ? (Math.abs(dx) > Math.abs(dy) ? "x" : "y") : axis;
        element.setPointerCapture?.(event.pointerId);
      }
      const moved = (held.axis === "x" ? dx : dy) / size;
      const elapsed = Math.max(1, event.timeStamp - held.lastAt);
      held.speed = held.speed * 0.6 + ((moved - held.last) / elapsed) * 0.4;
      held.last = moved;
      held.lastAt = event.timeStamp;
      live.current.handlers.drag(moved);
    };
    const onUp = (event: PointerEvent) => {
      if (!held || held.id !== event.pointerId) return;
      if (held.axis) {
        swiped = event.timeStamp;
        const stale = event.timeStamp - held.lastAt > 90;
        live.current.handlers.release(held.last, stale ? 0 : held.speed);
      }
      held = null;
    };
    const onClick = (event: MouseEvent) => {
      if (event.timeStamp - swiped < 350) { event.preventDefault(); event.stopPropagation(); return; }
      if ((event.target as HTMLElement).closest("a, button")) return;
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

// Ինչ է անում այս ֆայլը. անիվը, trackpad-ը, մատը և ստեղները դարձնում է «հաջորդ / նախորդ սլայդ»։
