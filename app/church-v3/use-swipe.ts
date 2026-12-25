import { useEffect, useRef, type RefObject } from "react";

/** Մատը տարել է էկրանի այս մասից ավելի, կամ այս արագությամբ (px/մվրկ)՝ անցնում ենք հաջորդին։ */
const FAR = 0.22;
const FAST = 0.45;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Նոր բաժինը գալիս է այն կողմից, որտեղ նրա կոճակն է։ */
export const slideIn = (box: Element | null, way: number) => {
  if (box && !calm()) box.animate([{ transform: `translateX(${way * 28}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.2, .8, .2, 1)" });
};

/** Մատով կողք տանելը. բաժինը գնում է մատի հետ, բաց թողնելիս անցնում է հաջորդին կամ հետ է գալիս իր տեղը։ */
export function useSwipe(area: RefObject<HTMLElement | null>, can: (by: number) => boolean, turn: (by: number) => void) {
  const live = useRef({ can, turn });
  useEffect(() => { live.current = { can, turn }; });
  useEffect(() => {
    const box = area.current;
    if (!box) return;
    let held: { id: number; x: number; y: number; at: number; on: boolean } | null = null;
    let x = 0;
    const move = (to: number) => { x = to; box.style.transform = to ? `translateX(${to.toFixed(1)}px)` : ""; };
    const onDown = (event: PointerEvent) => {
      // Եզրից սկսվող շարժումը հեռախոսի «հետ»-ն է
      const edge = event.clientX < 24 || event.clientX > window.innerWidth - 24;
      if (event.pointerType === "mouse" || !event.isPrimary || edge) return;
      held = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, on: false };
    };
    const onMove = (event: PointerEvent) => {
      if (held?.id !== event.pointerId) return;
      const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
      if (!held.on) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.3 || window.getSelection()?.toString()) { held = null; return; }
        held.on = true;
      }
      move(live.current.can(dx < 0 ? 1 : -1) ? dx : dx * 0.2);
    };
    const onUp = (event: PointerEvent) => {
      if (held?.id !== event.pointerId) return;
      const { on, at } = held;
      held = null;
      if (!on) return;
      const by = x < 0 ? 1 : -1;
      const enough = Math.abs(x) > window.innerWidth * FAR || Math.abs(x) / Math.max(1, event.timeStamp - at) > FAST;
      const from = box.style.transform;
      move(0);
      if (event.type === "pointerup" && enough && live.current.can(by)) live.current.turn(by);
      else if (!calm()) box.animate([{ transform: from }, { transform: "none" }], { duration: 240, easing: "ease-out" });
    };
    box.addEventListener("pointerdown", onDown);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerup", onUp);
    box.addEventListener("pointercancel", onUp);
    return () => {
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerup", onUp);
      box.removeEventListener("pointercancel", onUp);
    };
  }, [area]);
}

// Ինչ է անում այս ֆայլը. թեմայի էջի բաժինները մատով կողք տանելը (միայն transform). կանչում է use-tabs.ts-ը։
