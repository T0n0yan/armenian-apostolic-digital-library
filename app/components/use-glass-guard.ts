import { useEffect } from "react";
import { isSlow } from "../utils/glass-speed";

const KEY = "library-glass-off";
const KEPT = 30 * 86_400_000; // որքան է հիշում, հետո նորից է փորձում
const GOOD = 3; // այսքան լավ ոլորումից հետո այլևս չի չափում

const turnOff = () => { document.documentElement.dataset.glass = "off"; };

/** Էկրանին հիմա մեծ կենդանի նկար կա՞ (3D, սլայդեր). այդ դեպքում դանդաղեցնողը ապակին չէ։ Թաքնվածը և էկրանից դուրսը չեն հաշվվում։ */
function bigCanvasOnScreen() {
  return [...document.querySelectorAll("canvas")].some((canvas) => {
    const { width, top, bottom } = canvas.getBoundingClientRect();
    return width >= innerWidth / 2 && bottom > 0 && top < innerHeight && getComputedStyle(canvas).visibility === "visible";
  });
}

/** Ապակու պահապանը. առաջին մի քանի ոլորումը չափում է, և եթե հեռախոսը երկու անգամ չի հասցնում, մշուշն անջատում է (water-glass.css)։ */
export function useGlassGuard() {
  useEffect(() => {
    try { if (Date.now() - Number(localStorage.getItem(KEY)) < KEPT) { turnOff(); return; } } catch { /* գաղտնի ռեժիմ */ }
    let good = 0;
    let bad = 0;
    let frame = 0;
    let scrolled = 0;
    let moving: number[] = [];
    let rest: number[] = [];
    let before = 0;
    const stop = () => { cancelAnimationFrame(frame); frame = 0; window.removeEventListener("scroll", onScroll); };
    const judge = () => {
      const slow = isSlow(moving, rest);
      if (slow === null || bigCanvasOnScreen()) return;
      if (slow) bad += 1; else good += 1;
      if (bad >= 2) { turnOff(); try { localStorage.setItem(KEY, String(Date.now())); } catch { /* գաղտնի ռեժիմ */ } }
      if (bad >= 2 || good >= GOOD) stop();
    };
    const tick = (now: number) => {
      const still = now - scrolled > 200;
      if (before && now - scrolled < 60) moving.push(now - before);
      else if (before && still) rest.push(now - before);
      before = now;
      if (rest.length < 12) { frame = requestAnimationFrame(tick); return; }
      frame = 0;
      judge();
    };
    const onScroll = () => {
      scrolled = performance.now();
      if (frame || bigCanvasOnScreen()) return;
      moving = []; rest = []; before = 0;
      frame = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return stop;
  }, []);
}

// Ինչ է անում այս ֆայլը. դանդաղ հեռախոսում ինքն է անջատում ապակու մշուշը, որ ոլորելը միշտ սահուն լինի. կանչում է menu-button.tsx-ը։
