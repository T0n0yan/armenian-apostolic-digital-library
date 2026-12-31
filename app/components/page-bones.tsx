import type { ReactNode } from "react";

/** Մեկ փայլող ձև։ */
export function Bone({ className = "" }: { className?: string }) {
  return <span className={`page-bone block ${className}`} />;
}

export function repeat(count: number, draw: (index: number) => ReactNode) {
  return Array.from({ length: count }, (_, index) => draw(index));
}

/** Տեքստի տողեր, վերջինը՝ կարճ։ */
export function Lines({ count, className = "h-3.5", gap = "gap-2.5", last = "w-3/5", center = false }: { count: number; className?: string; gap?: string; last?: string; center?: boolean }) {
  return (
    <span className={`grid w-full ${gap} ${center ? "justify-items-center" : ""}`}>
      {repeat(count, (index) => <Bone key={index} className={`${className} rounded-full ${index === count - 1 ? last : "w-full"}`} />)}
    </span>
  );
}

// Ինչ է անում այս ֆայլը. կմախքների ընդհանուր կտորները (փայլող ձև, տեքստի տողեր). կանչում են page-skeleton.tsx-ը և church-topic-skeleton.tsx-ը։
