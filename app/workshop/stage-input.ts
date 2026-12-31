// Մատը և մկնիկը 3D էկրանին. սեղմել՝ ընտրել, ընտրվածը քաշել՝ տեղափոխել, դատարկ տեղը քաշել՝ պտտել տեսքը։
import { Plane, Raycaster, Vector2, Vector3 } from "three";
import { itemOf } from "./catalog";
import { family, moveBy } from "./place";
import { slide, wallAt } from "./snap";
import type { Stage } from "./stage";
import { store } from "./store";
import type { P2, V3 } from "./types";

type Hold = { x: number; y: number; moved: boolean; part?: string; plane?: Plane; grab?: Vector3; at?: V3; dx?: number; dy?: number; turn?: [number, number] };

export class Input {
  private ray = new Raycaster();
  private hold: Hold | null = null;
  private fingers = new Set<number>();
  constructor(private stage: Stage) {
    const { canvas } = stage;
    canvas.addEventListener("pointerdown", this.down, { capture: true });
    window.addEventListener("pointermove", this.move);
    window.addEventListener("pointerup", this.up);
    window.addEventListener("pointercancel", this.up);
  }
  dispose() { this.stage.canvas.removeEventListener("pointerdown", this.down, { capture: true }); window.removeEventListener("pointermove", this.move); window.removeEventListener("pointerup", this.up); window.removeEventListener("pointercancel", this.up); }

  private aim(x: number, y: number) { const { left, top, width, height } = this.stage.canvas.getBoundingClientRect(); this.ray.setFromCamera(new Vector2(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2), this.stage.camera); return this.ray; }
  private under(x: number, y: number) { const hit = this.aim(x, y).intersectObjects(this.stage.parts.children, true)[0]; return hit ? { id: hit.object.userData.part as string, point: hit.point } : null; }
  private ground(x: number, y: number, height = 0) { return this.aim(x, y).ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -height), new Vector3()); }

  private down = (event: PointerEvent) => {
    this.fingers.add(event.pointerId);
    const { stage } = this, { mode, selected } = store.state;
    stage.controls.enabled = mode !== "walk";
    if (this.fingers.size > 1 || event.button > 0) { this.hold = null; return; }
    this.hold = { x: event.clientX, y: event.clientY, moved: false };
    if (mode === "walk") { this.hold.turn = [stage.walk.turn, stage.walk.tilt]; return; }
    if (mode !== "build" || !selected) return;
    const hit = this.under(event.clientX, event.clientY), part = store.part();
    if (!part) return;
    const center = new Vector3(part.at[0], part.at[1] + part.size[1] / 2, part.at[2]), mid = center.clone().project(stage.camera), box = stage.canvas.getBoundingClientRect();
    const dx = box.left + ((mid.x + 1) / 2) * box.width - event.clientX, dy = box.top + ((1 - mid.y) / 2) * box.height - event.clientY;
    // Բռնել կարելի է ընտրվածը, նրա վրա նստածը, կամ մատով մոտիկից, եթե մասը փոքր է
    const mine = hit && family(store.parts, part.id).has(hit.id);
    if (!mine && Math.hypot(dx, dy) > 30) return;
    stage.controls.enabled = false;
    const grab = mine ? hit.point : center;
    Object.assign(this.hold, { part: part.id, at: part.at, grab, plane: new Plane(new Vector3(0, 1, 0), -grab.y), dx, dy });
  };

  private move = (event: PointerEvent) => {
    const { hold, stage } = this;
    if (!hold || this.fingers.size > 1) return;
    if (!hold.moved) { if (Math.hypot(event.clientX - hold.x, event.clientY - hold.y) < 7) return; hold.moved = true; if (hold.part) store.mark(); }
    if (hold.turn) return stage.look(hold.turn[0] + (event.clientX - hold.x) * 0.22, hold.turn[1] + (event.clientY - hold.y) * 0.18);
    const part = hold.part && store.part(hold.part);
    if (!part) return;
    if (itemOf(part.space, part.type)?.seat === "wall") {
      const { origin, direction } = this.aim(event.clientX + hold.dx!, event.clientY + hold.dy!).ray, found = wallAt(store.parts, part, { from: origin.toArray(), way: direction.toArray() });
      if (found) store.patch(part.id, { at: found.at, rot: found.rot, on: found.host.id });
      return;
    }
    const point = this.aim(event.clientX, event.clientY).ray.intersectPlane(hold.plane!, new Vector3());
    if (!point || point.distanceTo(stage.camera.position) > 300) return;
    const { at, on } = slide(store.parts, part, hold.at![0] + point.x - hold.grab!.x, hold.at![2] + point.z - hold.grab!.z);
    store.change(moveBy(store.parts, part.id, at[0] - part.at[0], at[1] - part.at[1], at[2] - part.at[2]).map((other) => (other.id === part.id ? { ...other, on } : other)));
  };

  private up = (event: PointerEvent) => {
    const { hold } = this, known = this.fingers.delete(event.pointerId);
    if (!this.fingers.size) { this.hold = null; this.stage.controls.enabled = store.state.mode !== "walk"; }
    if (known && hold && !hold.moved && event.type === "pointerup") this.tap(event.clientX, event.clientY);
  };

  private tap(x: number, y: number) {
    const { stage } = this, { mode, space, line } = store.state;
    if (mode === "build") return store.set({ selected: this.under(x, y)?.id ?? null, sheet: null });
    if (mode === "walk") { const hit = this.under(x, y), floor = hit?.point ?? this.ground(x, y); if (floor && floor.y < 2.4) stage.step(floor); return; }
    if (mode === "draw") {
      const point = this.ground(x, y);
      if (!point) return;
      const next: P2 = [Math.round(point.x * 10) / 10, Math.round(point.z * 10) / 10], last = line.at(-1);
      if (line.length > 2 && Math.hypot(next[0] - line[0][0], next[1] - line[0][1]) < stage.reach(24)) return stage.finish();
      // Գրեթե ուղիղ գիծը դառնում է ուղիղ
      if (last) { const dx = Math.abs(next[0] - last[0]), dz = Math.abs(next[1] - last[1]); if (dx < dz * 0.16) next[0] = last[0]; else if (dz < dx * 0.16) next[1] = last[1]; }
      return store.set({ line: [...line, next] });
    }
    const spot = stage.scan.hit(this.aim(x, y)), need = mode === "measure" ? 2 : 3;
    if (!spot) return store.say(`Սեղմիր սկանի վրա (${space === "out" ? "դուրսը" : "ներսը"})`);
    if (store.state.picks.length < need) store.set({ picks: [...store.state.picks, spot] });
  }
}

// Ինչ է անում այս ֆայլը. մատի և մկնիկի շարժումները դարձնում է գործողություններ. կանչում է stage.ts-ը։
