// Ամբողջ էկրանում՝ նախորդ / հաջորդ առարկան, առանց լիէկրանից դուրս գալու (տիրոջ խնդրանքը, 2026-12-23)։
import { useEffect, useRef, type RefObject } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { canvasButton } from "../church3d/canvas-tools";

type Step = -1 | 1;
const isFull = (element: HTMLElement | null) => Boolean(element) && (document.fullscreenElement === element || element!.classList.contains("church3d-full"));

export function StageNav({ target, title, note, at, count, onStep }: {
  target: RefObject<HTMLElement | null>; title: string; note?: string; at: number; count: number; onStep: (step: Step) => void;
}) {
  // Ստեղնաշարի ← և →. միայն ամբողջ էկրանում, որ էջում ուրիշ բան չփոխեն
  const step = useRef(onStep);
  step.current = onStep;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const by = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (!by || !isFull(target.current)) return;
      event.preventDefault();
      step.current(by);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [target]);
  const button = (by: Step, label: string, Icon: typeof ChevronLeft) => (
    <button type="button" className={`${canvasButton} vessel-step`} data-side={by < 0 ? "left" : "right"} aria-label={label} title={label} onClick={() => onStep(by)}>
      <Icon aria-hidden="true" size={22} />
    </button>
  );
  return (
    <div className="vessel-nav">
      <p className="vessel-name" aria-live="polite">
        <b>{title}</b>
        {note ? <span>{note}</span> : null}
        <small>{at + 1} / {count}</small>
      </p>
      {button(-1, "Նախորդ առարկան", ChevronLeft)}
      {button(1, "Հաջորդ առարկան", ChevronRight)}
    </div>
  );
}

// Ինչ է անում այս ֆայլը. լիէկրանի սլաքները, անունն ու համարը 3D ցուցափեղկում. կանչում է gallery.tsx-ը։
