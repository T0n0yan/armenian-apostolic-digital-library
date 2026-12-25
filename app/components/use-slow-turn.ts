import { type RefObject, useEffect } from "react";

const TURN = 80_000; // մեկ լրիվ պտույտը (մվրկ)
const AWAKE = 10_000; // վերջին շարժումից որքան հետո է կանգնում
const SIGNS = ["pointerdown", "pointermove", "touchmove", "wheel", "scroll", "keydown"] as const;

const STEP = 80; // մեկ քայլը (մվրկ)
const EASE = 0.07;

let kept = 0; // պտույտի տեղը (0–1), որ ուրիշ էջ անցնելիս նշանը չցատկի

/** Թույլ սարքում, տվյալների խնայումով և «քիչ շարժում» կարգավորումով չի պտտվում։ */
function still() {
  const { deviceMemory = 8, hardwareConcurrency = 8, connection } = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return deviceMemory <= 3 || hardwareConcurrency <= 2 || connection?.saveData === true || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Դանդաղ պտտում է տարրը, քանի դեռ կայքն օգտագործում են. անգործության ժամանակ մեղմ կանգնում է։
    Շարժվում է վայրկյանում 12 քայլով (քայլը կես պիքսել է, աչքը չի նկատում). 60-ի դեպքում ամեն կադր նորից էր նկարվում և՛ էջը, և՛ կոճակի ապակին։ */
export function useSlowTurn(target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = target.current;
    if (!node || still()) return;
    let used = 0;
    let speed = 0;
    let timer = 0;
    const show = () => { node.style.transform = `rotate(${(kept * 360).toFixed(2)}deg)`; };
    const step = () => {
      const goal = performance.now() - used < AWAKE ? 1 : 0;
      speed = goal ? Math.min(1, speed + EASE) : Math.max(0, speed - EASE); // արագանում և դանդաղում է քիչ-քիչ
      if (!speed) { timer = 0; node.style.willChange = ""; return; }
      kept = (kept + (STEP / TURN) * speed) % 1;
      show();
      timer = window.setTimeout(step, STEP);
    };
    const wake = () => {
      used = performance.now();
      if (timer) return;
      node.style.willChange = "transform"; // առանձին շերտ, որ նկարը նորից չգծվի
      step();
    };
    show();
    for (const sign of SIGNS) window.addEventListener(sign, wake, { passive: true, capture: true });
    wake();
    return () => {
      for (const sign of SIGNS) window.removeEventListener(sign, wake, { capture: true });
      window.clearTimeout(timer);
    };
  }, [target]);
}

// Ինչ է անում այս ֆայլը. դանդաղ պտույտ առանց հեռախոսը ծանրացնելու. օգտագործում է menu-button.tsx-ը։
