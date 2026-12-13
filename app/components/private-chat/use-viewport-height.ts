import { useEffect, useState } from "react";

/** Էկրանի իրական բարձրությունը (հեռախոսի ստեղնաշարը բացվելիս փոքրանում է)։ */
export function useViewportHeight() {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setHeight(viewport.height);
    update();
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);
  return height;
}

// Ինչ է անում այս ֆայլը. տալիս է էկրանի իրական բարձրությունը (ստեղնաշարի հետ), անձնական չատի համար (private-chat.tsx)։
