// Ընտրված մասի չորս բռնակը՝ լայնություն, երկարություն, բարձրություն, պտույտ։ Մեծ են, որ մատով բռնվեն։
import { Vector3, type PerspectiveCamera } from "three";
import { itemOf } from "./catalog";
import { store } from "./store";
import type { Part, V3 } from "./types";

const ROUND = new Set(["drum", "cone", "umbrella", "belfry", "round", "dome", "chandelier", "candlestick", "font", "column", "bell"]);
export const isRound = (part: Part) => ROUND.has(part.type) && Math.abs(part.size[0] - part.size[2]) < 0.02;
const ICONS = { w: "M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4", d: "M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4", h: "M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4", turn: "M19 8a8 8 0 1 0 1 6M19 3v5h-5" } as const;
const NAMES = { w: "Լայնությունը", d: "Երկարությունը", h: "Բարձրությունը", turn: "Պտտել" } as const;
type Name = keyof typeof ICONS;
const NAMES_LIST = Object.keys(ICONS) as Name[];

export class Handles {
  private dots = {} as Record<Name, HTMLButtonElement>;
  private drag: { name: Name; id: string; x: number; y: number; size: V3; ax: number; ay: number; cx: number; cy: number; rot: number; from: number } | null = null;

  constructor(private host: HTMLElement, private camera: PerspectiveCamera) {
    for (const name of NAMES_LIST) {
      const dot = document.createElement("button");
      dot.type = "button"; dot.className = `dot dot-${name}`; dot.hidden = true; dot.tabIndex = -1; // ստեղնաշարով նույնն անում են վահանակի սահիչները
      dot.setAttribute("aria-label", NAMES[name]);
      dot.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
      dot.addEventListener("pointerdown", (event) => this.start(name, event));
      dot.addEventListener("pointermove", (event) => this.move(event));
      for (const end of ["pointerup", "pointercancel"] as const) dot.addEventListener(end, () => { this.drag = null; });
      this.dots[name] = dot;
      host.appendChild(dot);
    }
  }
  private screen(point: Vector3) { const p = point.clone().project(this.camera), { clientWidth: w, clientHeight: h } = this.host; return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, behind: p.z > 1 }; }
  private spot(part: Part, x: number, y: number, z: number) { return new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), (part.rot * Math.PI) / 180).add(new Vector3(...part.at)); }
  /** Բռնակը դրվում է այն կողմում, որ մարդը տեսնում է։ */
  private spots(part: Part): Record<Name, Vector3> {
    const [w, h, d] = part.size, near = (x: number, z: number) => this.spot(part, x, 0, z).distanceTo(this.camera.position) < this.spot(part, -x, 0, -z).distanceTo(this.camera.position) ? 1 : -1, sx = near(w, 0), sz = near(0, d);
    return { w: this.spot(part, (sx * w) / 2, h * 0.5, 0), d: this.spot(part, 0, h * 0.35, (sz * d) / 2), h: this.spot(part, 0, h, 0), turn: this.spot(part, (sx * w) / 2, 0, (sz * d) / 2) };
  }
  private start(name: Name, event: PointerEvent) {
    const part = store.part();
    if (!part) return;
    event.preventDefault(); event.stopPropagation();
    this.dots[name].setPointerCapture(event.pointerId);
    store.mark();
    const spot = this.spots(part)[name], a = this.screen(spot), base = this.screen(this.spot(part, 0, 0, 0));
    const axis = name === "h" ? new Vector3(0, 1, 0) : spot.clone().sub(this.spot(part, 0, name === "w" ? part.size[1] * 0.5 : part.size[1] * 0.35, 0)).normalize(), b = this.screen(spot.clone().add(axis));
    this.drag = { name, id: part.id, x: event.clientX, y: event.clientY, size: part.size, ax: b.x - a.x, ay: b.y - a.y, cx: base.x, cy: base.y, rot: part.rot, from: this.angle(event, base.x, base.y) };
  }
  private angle(event: PointerEvent, cx: number, cy: number) { const { left, top } = this.host.getBoundingClientRect(); return (Math.atan2(event.clientY - top - cy, event.clientX - left - cx) * 180) / Math.PI; }
  private move(event: PointerEvent) {
    const { drag } = this, part = store.part();
    if (!drag || part?.id !== drag.id) return;
    if (drag.name === "turn") { const raw = drag.rot - (this.angle(event, drag.cx, drag.cy) - drag.from), even = Math.round(raw / 45) * 45; return store.turn(part.id, Math.abs(raw - even) < 6 ? even : Math.round(raw)); }
    const long = Math.max(60, drag.ax ** 2 + drag.ay ** 2), meters = ((event.clientX - drag.x) * drag.ax + (event.clientY - drag.y) * drag.ay) / long;
    const size = [...drag.size] as V3, k = { w: 0, h: 1, d: 2 }[drag.name], limit = (v: number) => Math.min(120, Math.max(0.1, Math.round(v * 20) / 20));
    size[k] = limit(drag.size[k] + meters * (k === 1 ? 1 : 2));
    if (k === 0 && isRound(part)) size[2] = size[0];
    store.size(part.id, size);
  }
  /** Ամեն կադրից հետո՝ բռնակները իրենց տեղում։ */
  place() {
    const { mode, selected } = store.state, part = mode === "build" && selected ? store.part() : undefined;
    if (!part) { for (const name of NAMES_LIST) this.dots[name].hidden = true; return; }
    const seat = itemOf(part.space, part.type)?.seat, spots = this.spots(part), hide: Record<Name, boolean> = { w: false, h: part.type === "plan" || part.type === "rug", d: seat === "wall" || part.type === "photo" || isRound(part), turn: seat === "wall" };
    const put: { x: number; y: number }[] = [], mid = this.screen(this.spot(part, 0, part.size[1] / 2, 0));
    for (const name of NAMES_LIST) {
      const { x: ex, y: ey, behind } = this.screen(spots[name]), dot = this.dots[name];
      // Բռնակը մասից դուրս է, որ փոքր մասը չծածկի և այն էլ հնարավոր լինի բռնել
      const long = Math.hypot(ex - mid.x, ey - mid.y) || 1, far = Math.max(long + 24, 62) / long, x = mid.x + (ex - mid.x) * far, y = mid.y + (ey - mid.y) * far;
      dot.hidden = behind || hide[name];
      if (dot.hidden) continue;
      let top = y;
      while (put.some((p) => Math.hypot(p.x - x, p.y - top) < 42)) top += 14; // իրար վրա չընկնեն
      put.push({ x, y: top });
      dot.style.transform = `translate(${Math.round(x - 22)}px, ${Math.round(top - 22)}px)`;
    }
  }
}

// Ինչ է անում այս ֆայլը. ընտրված մասը ձգելու և պտտելու կոճակները. կանչում է stage.ts-ը։
