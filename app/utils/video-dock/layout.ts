/** Անկյան պատուհանի տեղը և չափը. կարդալ/պահել localStorage-ում և պահել էկրանի ներսում։ */

const LAYOUT_KEY = "video-dock-layout";
export const MIN_WIDTH = 160;
export const EDGE = 8;

export type Layout = { left: number; top: number; width: number };

export function readLayout(): Layout | null {
  try {
    const value = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? "null") as Layout | null;
    return value && [value.left, value.top, value.width].every(Number.isFinite) ? value : null;
  } catch {
    return null;
  }
}

export function saveLayout(layout: Layout) {
  try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch { /* գաղտնի ռեժիմ */ }
}

/** Պատուհանը միշտ մնում է էկրանի ներսում։ */
export function applyLayout(box: HTMLElement, layout: Layout) {
  const maxWidth = Math.max(MIN_WIDTH, window.innerWidth - EDGE * 2);
  const width = Math.min(Math.max(layout.width, MIN_WIDTH), maxWidth);
  box.style.width = `${width}px`;
  const height = box.offsetHeight || width * 9 / 16;
  const left = Math.min(Math.max(layout.left, EDGE), window.innerWidth - width - EDGE);
  const top = Math.min(Math.max(layout.top, EDGE), window.innerHeight - height - EDGE);
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
  box.style.bottom = "auto";
  return { left, top, width };
}

// Ինչ է անում այս ֆայլը. անկյան տեսանյութի պատուհանի տեղը/չափը հիշում է (localStorage) և պահում էկրանի ներսում։
// Կանչում են `dock.ts`-ը (բացելիս) և `gestures.ts`-ը (քաշելիս, չափը փոխելիս)։
