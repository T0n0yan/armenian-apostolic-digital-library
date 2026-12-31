// Բաց եկեղեցու վիճակը՝ մասերը, ընտրվածը, «հետ» և «առաջ» քայլերը, ինքնուրույն պահելը։
import { useSyncExternalStore } from "react";
import { itemOf } from "./catalog";
import { add, limit, moveBy, remove, resize, turnTo } from "./place";
import { Problem, server } from "./server";
import type { Job, P2, Part, Project, Scan, Space, V3 } from "./types";

export type Mode = "build" | "draw" | "walk" | "measure" | "level";
export type Sheet = "add" | "steps" | "scan" | "save" | "phone" | null;
export type State = { project: Project | null; space: Space; selected: string | null; mode: Mode; sheet: Sheet; group: string; toast: string; saving: "saved" | "saving" | "error"; line: P2[]; /** Սկանի վրա սեղմած կետերը՝ չափելիս կամ ուղղելիս։ */ picks: V3[]; drawType: string; ghost: number; past: number; future: number; local: boolean; help: boolean; job: Job };

const first: State = { project: null, space: "out", selected: null, mode: "build", sheet: null, group: "walls", toast: "", saving: "saved", line: [], picks: [], drawType: "free", ghost: 0.55, past: 0, future: 0, local: false, help: false, job: {} };
type Shot = { parts: Part[]; scans: Project["scans"] };

class Store {
  state = first;
  /** Որ կողմից է նայում մարդը (աստիճան), դնում է stage.ts-ը։ */
  view = 0;
  /** Տեսքը փոխելու խնդրանքը stage.ts-ին («վերևից», «ամբողջը»)։ */
  look: (way: "all" | "front" | "side" | "top") => void = () => undefined;
  private listeners = new Set<() => void>();
  private past: Shot[] = [];
  private future: Shot[] = [];
  private timer = 0;
  private busy = false;
  private dirty = false;
  private quiet = 0;

  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  set(change: Partial<State>) { this.state = { ...this.state, ...change }; for (const listener of this.listeners) listener(); }
  say(toast: string) { this.set({ toast }); window.clearTimeout(this.quiet); this.quiet = window.setTimeout(() => this.set({ toast: "" }), 4200); }
  get parts() { return this.state.project?.parts ?? []; }
  part(id = this.state.selected) { return this.parts.find((part) => part.id === id); }

  // ---------- բացել, պահել ----------
  open(project: Project) {
    this.past = []; this.future = []; this.dirty = false;
    let seen = true; try { seen = localStorage.getItem("workshop-help") === "1"; } catch { /* առանց հիշողության՝ չենք խանգարում */ }
    this.set({ ...first, local: this.state.local, project, help: !seen });
  }
  async close() { await this.flush(); this.set({ ...first, local: this.state.local }); }
  private later() { this.dirty = true; this.set({ saving: "saving" }); window.clearTimeout(this.timer); this.timer = window.setTimeout(() => void this.flush(), 700); }
  async flush() {
    window.clearTimeout(this.timer);
    const { project } = this.state;
    if (!project || !this.dirty || this.busy) return;
    this.busy = true; this.dirty = false;
    try {
      const { rev } = await server.save(project);
      if (this.state.project?.id === project.id) this.set({ project: { ...this.state.project, rev }, saving: this.dirty ? "saving" : "saved" });
    } catch (error) {
      if (error instanceof Problem && error.status === 409) await this.reload("Ուրիշ սարքից փոխվել էր. բերեցի վերջին տարբերակը");
      else { this.dirty = true; this.set({ saving: "error" }); if (error instanceof Problem) this.say(error.message); this.timer = window.setTimeout(() => void this.flush(), 4000); }
    } finally { this.busy = false; }
    if (this.dirty && this.state.saving !== "error") this.later();
  }
  private async reload(text: string) { const { project } = this.state; if (!project) return; const fresh = await server.open(project.id); this.past = []; this.future = []; this.dirty = false; this.set({ project: fresh, past: 0, future: 0, saving: "saved", selected: fresh.parts.some((part) => part.id === this.state.selected) ? this.state.selected : null }); this.say(text); }
  /** Հեռախոսից արված փոփոխությունը երևում է Mac-ում, և հակառակը։ */
  async sync() { const { project } = this.state; if (!project || this.dirty || this.busy) return; const { rev } = await server.rev(project.id).catch(() => ({ rev: project.rev })); if (rev > (this.state.project?.rev ?? rev) && !this.dirty && !this.busy) await this.reload("Թարմացվեց ուրիշ սարքից"); }

  // ---------- փոխել ----------
  /** Հիշում է վիճակը «հետ»-ի համար. քաշելուց կամ սահեցնելուց առաջ՝ մեկ անգամ։ */
  mark() { const { project } = this.state; if (!project) return; this.past = [...this.past.slice(-79), { parts: project.parts, scans: project.scans }]; this.future = []; this.set({ past: this.past.length, future: 0 }); }
  change(parts: Part[]) { const { project } = this.state; if (!project) return; this.set({ project: { ...project, parts } }); this.later(); }
  do(parts: Part[], selected: string | null = this.state.selected) { this.mark(); this.change(parts); this.set({ selected }); }
  private jump(from: Shot[], to: Shot[]) { const { project } = this.state, shot = from.pop(); if (!shot || !project) return; to.push({ parts: project.parts, scans: project.scans }); this.set({ project: { ...project, ...shot }, past: this.past.length, future: this.future.length, selected: shot.parts.some((part) => part.id === this.state.selected) ? this.state.selected : null }); this.later(); }
  undo = () => this.jump(this.past, this.future);
  redo = () => this.jump(this.future, this.past);

  add(type: string, more: Partial<Part> = {}) {
    const { space } = this.state, item = itemOf(space, type);
    if (!item) return;
    const made = add(this.parts, space, type, this.view, this.state.selected ?? undefined, more);
    this.do(made.parts, made.id);
    this.set({ sheet: null, mode: "build", line: [] });
    this.say(`${item.name}՝ դրված է։ Քաշիր՝ տեղափոխելու համար։`);
  }
  patch(id: string, change: Partial<Part>) { this.change(this.parts.map((part) => (part.id === id ? { ...part, ...change } : part))); }
  size(id: string, size: V3) { const part = this.part(id); if (part) this.change(resize(this.parts, id, limit(this.parts, part, size))); }
  turn(id: string, rot: number) { this.change(turnTo(this.parts, id, rot)); }
  lift(id: string, y: number) { const part = this.part(id); if (part) this.change(moveBy(this.parts, id, 0, y - part.at[1], 0)); }
  remove(id: string) { const part = this.part(id); this.do(remove(this.parts, id), null); if (part) this.say(`${itemOf(part.space, part.type)?.name ?? "Մասը"}՝ ջնջված է։ «Հետ»-ը կվերադարձնի։`); }
  apply(step: { parts: Part[]; id: string } | null, fail: string) { if (step) this.do(step.parts, step.id); else this.say(fail); }
  scan(space: Space, scan: Scan | undefined) { const { project } = this.state; if (!project) return; this.set({ project: { ...project, scans: { ...project.scans, [space]: scan } } }); this.later(); }
  rename(name: string) { const { project } = this.state; if (!project) return; this.set({ project: { ...project, name } }); this.later(); }
}

export const store = new Store();
export const useStore = () => useSyncExternalStore(store.subscribe, () => store.state);

// Ինչ է անում այս ֆայլը. պահում է բաց եկեղեցու վիճակը. կանչում են բոլոր էկրանները և stage.ts-ը։
