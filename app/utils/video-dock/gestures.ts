/** Անկյան պատուհանի մատով/մկնիկով կառավարումը՝ քաշել, անկյունից կամ երկու մատով չափը փոխել, սեղմել։ */

import { applyLayout, EDGE, MIN_WIDTH, saveLayout, type Layout } from "./layout";

const CORNER = 30;

type Gesture =
  | { mode: "move" | "corner"; x: number; y: number; layout: Layout; ratio: number; sx: number; sy: number; moved: boolean }
  | { mode: "pinch"; distance: number; layout: Layout; ratio: number; moved: true };

/**
 * Մեկ մատով քաշել՝ տեղաշարժում է, ցանկացած անկյունից քաշել կամ երկու մատով՝ փոխում է չափը։
 * Կարճ սեղմում. կոճակները թաքնված են՝ ցույց է տալիս, երևում են՝ բացում է տեսանյութի էջը։
 */
export function makeInteractive(box: HTMLElement, surface: HTMLElement, ui: { show: () => void; visible: () => boolean }, open: () => void) {
  const points = new Map<number, { x: number; y: number }>();
  let gesture: Gesture | null = null;
  const current = (): Layout => {
    const rect = box.getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: rect.width };
  };
  const ratioOf = (layout: Layout) => box.offsetHeight / Math.max(1, layout.width);
  const pinchDistance = () => {
    const [a, b] = Array.from(points.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const begin = (event: PointerEvent) => {
    const layout = current();
    const ratio = ratioOf(layout);
    if (points.size >= 2) {
      gesture = { mode: "pinch", distance: Math.max(1, pinchDistance()), layout, ratio, moved: true };
      return;
    }
    const rect = box.getBoundingClientRect();
    const nearLeft = event.clientX - rect.left < CORNER;
    const nearRight = rect.right - event.clientX < CORNER;
    const nearTop = event.clientY - rect.top < CORNER;
    const nearBottom = rect.bottom - event.clientY < CORNER;
    const corner = (nearLeft || nearRight) && (nearTop || nearBottom);
    gesture = {
      mode: corner ? "corner" : "move",
      x: event.clientX,
      y: event.clientY,
      layout,
      ratio,
      sx: nearLeft ? -1 : 1,
      sy: nearTop ? -1 : 1,
      moved: false,
    };
  };
  const down = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    surface.setPointerCapture(event.pointerId);
    points.set(event.pointerId, { x: event.clientX, y: event.clientY });
    begin(event);
    box.dataset.active = "";
  };
  const move = (event: PointerEvent) => {
    if (!points.has(event.pointerId) || !gesture) return;
    points.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const { layout, ratio } = gesture;
    if (gesture.mode === "pinch") {
      if (points.size < 2) return;
      const width = layout.width * pinchDistance() / gesture.distance;
      const grow = width - layout.width;
      applyLayout(box, { left: layout.left - grow / 2, top: layout.top - grow * ratio / 2, width });
      ui.show();
      return;
    }
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.moved && Math.hypot(dx, dy) < 8) return;
    gesture.moved = true;
    ui.show();
    if (gesture.mode === "move") {
      applyLayout(box, { ...layout, left: layout.left + dx, top: layout.top + dy });
      return;
    }
    // Անկյունից. հակառակ անկյունը մնում է տեղում։
    const { sx, sy } = gesture;
    const wanted = layout.width + Math.max(sx * dx, (sy * dy) / Math.max(ratio, 0.1));
    const width = Math.min(Math.max(wanted, MIN_WIDTH), window.innerWidth - EDGE * 2);
    const grow = width - layout.width;
    applyLayout(box, {
      left: sx < 0 ? layout.left - grow : layout.left,
      top: sy < 0 ? layout.top - grow * ratio : layout.top,
      width,
    });
  };
  const up = (event: PointerEvent) => {
    if (!points.delete(event.pointerId) || !gesture) return;
    const finished = gesture;
    if (points.size > 0) {
      // Մի մատը բարձրացավ. մյուսով շարունակում է տեղաշարժել։
      const [point] = Array.from(points.values());
      gesture = { mode: "move", x: point.x, y: point.y, layout: current(), ratio: ratioOf(current()), sx: 1, sy: 1, moved: true };
      return;
    }
    gesture = null;
    delete box.dataset.active;
    if (finished.moved) { saveLayout(current()); return; }
    if (event.type === "pointercancel") return;
    if (ui.visible()) open();
    else ui.show();
  };
  surface.addEventListener("pointerdown", down);
  surface.addEventListener("pointermove", move);
  surface.addEventListener("pointerup", up);
  surface.addEventListener("pointercancel", up);
  const onResize = () => { if (box.style.left) applyLayout(box, current()); };
  window.addEventListener("resize", onResize);
  return () => window.removeEventListener("resize", onResize);
}

// Ինչ է անում այս ֆայլը. անկյան պատուհանը քաշելու, չափը փոխելու և կարճ սեղմման (կոճակներ/էջը բացել) տրամաբանությունը։
// Կանչում է `dock.ts`-ի `dockVideo`-ն։
