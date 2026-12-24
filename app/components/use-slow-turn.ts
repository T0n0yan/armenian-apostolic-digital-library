import { type RefObject, useEffect } from "react";

const TURN = 80_000; // մեկ լրիվ պտույտը (մվրկ)
const AWAKE = 10_000; // վերջին շարժումից որքան հետո է կանգնում
const SIGNS = ["pointerdown", "pointermove", "touchmove", "wheel", "scroll", "keydown"] as const;

let kept = 0; // պտույտի տեղը, որ ուրիշ էջ անցնելիս նշանը չցատկի

/** Թույլ սարքում, տվյալների խնայումով և «քիչ շարժում» կարգավորումով չի պտտվում։ */
function still() {
  const { deviceMemory = 8, hardwareConcurrency = 8, connection } = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return deviceMemory <= 3 || hardwareConcurrency <= 2 || connection?.saveData === true || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Դանդաղ պտտում է տարրը, քանի դեռ կայքն օգտագործում են. անգործության ժամանակ մեղմ կանգնում է, որ հեռախոսը ոչինչ չնկարի ու չտաքանա։ */
export function useSlowTurn(target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = target.current;
    if (!node?.animate || still()) return;
    const turn = node.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: TURN, iterations: Infinity });
    turn.pause();
    turn.currentTime = kept;
    let used = 0;
    let speed = 0;
    let timer = 0;
    const step = () => {
      const goal = performance.now() - used < AWAKE ? 1 : 0;
      if (speed === goal && goal) { timer = window.setTimeout(step, 1000); return; }
      speed = Math.round((speed + (goal ? 0.1 : -0.1)) * 10) / 10; // արագանում և դանդաղում է քիչ-քիչ
      if (speed <= 0) { speed = 0; timer = 0; turn.pause(); return; }
      if (turn.playState === "paused") turn.play();
      turn.updatePlaybackRate(speed);
      timer = window.setTimeout(step, 120);
    };
    const wake = () => { used = performance.now(); if (!timer) step(); };
    for (const sign of SIGNS) window.addEventListener(sign, wake, { passive: true, capture: true });
    wake();
    return () => {
      for (const sign of SIGNS) window.removeEventListener(sign, wake, { capture: true });
      window.clearTimeout(timer);
      kept = Number(turn.currentTime ?? 0) % TURN;
      turn.cancel();
    };
  }, [target]);
}

// Ինչ է անում այս ֆայլը. դանդաղ պտույտ առանց հեռախոսը ծանրացնելու. օգտագործում է menu-button.tsx-ը։
