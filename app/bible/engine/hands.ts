// Մատը գրքի վրա. սեղմվող տեղեր և թերթել մատով
import type { Point } from "./stage-view";

type DragHooks = {
  /** Կարո՞ղ ենք այդ կողմ թերթել նույն տեղի ներսում. true՝ սկսվեց մատով թերթելը։ */
  start(dir: number): boolean;
  /** Թերթելու փոխարեն՝ անցում (գլխից գլուխ, կազմի բացվել)։ */
  jump(dir: number): void;
  move(part: number): void;
  end(push: number, speed: number, cancelled: boolean): void;
  touch(): void;
  /** Էջի լայնությունը px-ով։ */
  width(): number;
  /** Մատի ճանապարհը՝ էջի լայնության քանի՞ մասն է ամբողջ թերթումը։ */
  travel(): number;
};

export function createHands(layer: HTMLElement, hooks: DragHooks) {
  let moved = false;
  let hold: { id: number; x: number; lastX: number; lastTime: number; speed: number; dir: number } | null = null;

  const down = (event: PointerEvent) => {
    moved = false;
    if (event.button) return;
    hooks.touch();
    hold = { id: event.pointerId, x: event.clientX, lastX: event.clientX, lastTime: event.timeStamp, speed: 0, dir: 0 };
  };
  const move = (event: PointerEvent) => {
    if (!hold || event.pointerId !== hold.id) return;
    hold.speed = 0.6 * hold.speed + (0.4 * (event.clientX - hold.lastX)) / Math.max(1, event.timeStamp - hold.lastTime);
    hold.lastX = event.clientX;
    hold.lastTime = event.timeStamp;
    const way = event.clientX - hold.x;
    if (hold.dir) {
      hooks.move((-hold.dir * way) / (hooks.width() * hooks.travel()));
      return;
    }
    if (Math.abs(way) < 8) return;
    moved = true;
    const dir = way < 0 ? 1 : -1;
    if (!hooks.start(dir)) {
      hold = null;
      hooks.jump(dir);
      return;
    }
    hold.dir = dir;
    hold.x = event.clientX;
    layer.dataset.drag = "";
  };
  const up = (event: PointerEvent) => {
    if (!hold || event.pointerId !== hold.id) return;
    const { dir, speed } = hold;
    hold = null;
    delete layer.dataset.drag;
    if (dir) hooks.end(-dir * speed, (-dir * speed * 1000) / hooks.width(), event.type === "pointercancel");
  };
  layer.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);

  return {
    clear: () => layer.replaceChildren(),
    /** Թափանցիկ կոճակ գրքի վրա (աշխատում է նաև ստեղնաշարով և ընթերցող ծրագրով)։ */
    spot(a: Point, b: Point, label: string, press: () => void, kind = "", early?: () => void) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.kind = kind;
      button.setAttribute("aria-label", label);
      const box = { left: Math.min(a[0], b[0]), top: Math.min(a[1], b[1]), width: Math.abs(b[0] - a[0]), height: Math.abs(b[1] - a[1]) };
      for (const [name, value] of Object.entries(box)) button.style.setProperty(name, `${value}px`);
      button.addEventListener("click", () => { if (!moved) press(); });
      if (early) button.addEventListener("pointerdown", early);
      layer.appendChild(button);
    },
    destroy() {
      layer.replaceChildren();
      layer.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    },
  };
}

// Ինչ է անում այս ֆայլը. լսում է մատը (սեղմել, թերթել) և դնում թափանցիկ կոճակները գրքի վրա։ Կանչում է book.ts-ը։
