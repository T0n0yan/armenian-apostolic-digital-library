// v3-ի «ռեժիսորը». մեկ ժամացույցով շարժում է 3D նկարները և HTML-ի անցման գիծը, որ դրանք երբեք իրարից չշեղվեն։
import { layoutFor, type Layout, type Pose } from "./layout";
import { clamp, EASE, mix, smooth, stepSpring, type Spring } from "./motion";
import { depth } from "./path";
import { createRenderer, planeCorners, type DrawLayer, type Plane, type Renderer } from "./renderer";
import type { Decks, View } from "./types";

type Tween = { from: number; to: number; start: number; length: number; ease: (t: number) => number; set: (value: number) => void };
type Scene = { base: View; over: View | null; axis: "x" | "y" };

const WIPE = 1000;
const IDLE_AFTER = 14_000;

export class Director {
  layout: Layout;
  private renderer: Renderer | null = null;
  private scene: Scene;
  private springs = new Map<string, Spring>();
  private tweens: Tween[] = [];
  private frameId = 0;
  private last = 0;
  private cover = 0;
  private pose = 0;
  private teaser = 0;
  private entering = 1;
  private floating = 1;
  private touched = 0;
  private pointer: [number, number] = [-9999, -9999];
  private light = 0;
  private lightTarget = 0;
  private quality = 2;
  private slow = 0;
  private run = 0;
  private cancel: (() => void) | null = null;
  private dragFrom: number | null = null;
  private dead = false;
  private preparing = 0;
  /** Ընթերցելիս հեռախոսի հասցեի տողը թաքնվում է. այդ պահին չափերը չփոխել, որ էջը չցատկի։ */
  frozen = false;
  private arriving: View;

  constructor(private host: HTMLElement, private canvas: HTMLCanvasElement, private decks: Decks, private picture: (id: string, pixels: number) => HTMLCanvasElement | null, view: View, public still: boolean, private onEngine: (gl: boolean) => void) {
    this.scene = { base: view, over: null, axis: "x" };
    this.arriving = view;
    this.layout = layoutFor(host.clientWidth, host.clientHeight);
    this.spring(view.deck).value = this.spring(view.deck).target = view.index;
    this.pose = view.kind === "read" ? 1 : 0;
    this.renderer = createRenderer(canvas, (id) => this.picture(id, this.layout.plane.width * Math.min(2, window.devicePixelRatio || 1) * 1.1));
    onEngine(Boolean(this.renderer));
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    document.addEventListener("visibilitychange", this.wake);
    this.resize();
    if (view.kind === "deck" && !still) {
      this.entering = 0;
      this.tween(0, 1, 1300, EASE.enter, (value) => { this.entering = value; }, 120);
    }
    this.wake();
  }

  private onLost = (event: Event) => { event.preventDefault(); this.onEngine(false); };
  private onRestored = () => {
    if (!this.renderer?.setup()) return;
    this.onEngine(true);
    this.wake();
  };

  private spring(deck: string) {
    let spring = this.springs.get(deck);
    if (!spring) this.springs.set(deck, spring = { value: 0, speed: 0, target: 0 });
    return spring;
  }

  resize() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height || (this.frozen && width === this.layout.width)) return;
    this.layout = layoutFor(width, height);
    const { plane, flat, bar, top, upright } = this.layout;
    const page = this.host.parentElement ?? this.host;
    const css = { "--w": width, "--h": height, "--pw": plane.width, "--ph": plane.height, "--fy": height / 2 - flat.y, "--bar": bar, "--picture-top": top };
    for (const [name, value] of Object.entries(css)) page.style.setProperty(name, `${value}px`);
    page.dataset.upright = String(upright);
    this.renderer?.resize(this.layout, Math.min(window.devicePixelRatio || 1, this.quality));
    this.cover = this.scene.over ? this.cover : 0;
    this.wake();
  }

  /** Սլայդը փոխել (զսպանակով)։ */
  goTo(deck: string, index: number) {
    this.spring(deck).target = index;
    this.dragFrom = null;
    this.touch();
    if (this.still) this.spring(deck).value = index;
  }

  drag(deck: string, slides: number) {
    const spring = this.spring(deck);
    this.dragFrom ??= spring.target;
    const last = this.decks[deck].length - 1;
    const wanted = this.dragFrom - slides;
    const inside = clamp(wanted, 0, last);
    spring.target = inside + (wanted - inside) * 0.28;
    spring.value = mix(spring.value, spring.target, 0.55);
    spring.speed = 0;
    this.touch();
  }

  point(x: number, y: number, on: boolean) {
    if (on) this.pointer = [x, y];
    this.lightTarget = on ? 0.09 : 0;
    this.touch();
  }

  /** Ո՞ր նկարի վրա է մատը (սլայդի համարը կամ null)։ */
  hit(x: number, y: number) {
    if (this.scene.over || !this.renderer) return null;
    for (const [index, plane] of this.ribbon(this.scene.base).entries()) {
      if (!plane) continue;
      const corners = planeCorners(this.layout, plane);
      const inside = corners.every(([ax, ay], at) => {
        const [bx, by] = corners[(at + 1) % 4];
        return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
      });
      if (inside) return index;
    }
    return null;
  }

  /** Անցում մի էկրանից մյուսը։ Promise-ը ավարտվում է, երբ ամեն ինչ տեղում է։ */
  transition(from: View, to: View): Promise<boolean> {
    this.cancel?.();
    const run = ++this.run;
    this.tweens = [];
    this.entering = 1;
    this.arriving = to;
    const goingIn = depth(to) > depth(from);
    const next = from.kind === "read" && to.kind === "read";
    const landing = this.spring(to.deck);
    if (from.deck !== to.deck || from.kind === "read") { landing.value = landing.target = to.index; landing.speed = 0; }
    else landing.target = to.index;
    const over = goingIn || next ? to : from;
    this.scene = { base: next || goingIn ? from : to, over, axis: next ? "y" : "x" };
    const start = next ? 0 : this.layout.bar / this.layout.width;
    const [a, b] = over === to ? [start, 1] : [1, start];
    this.cover = a;
    this.teaser = next ? 1 : 0;
    this.pose = from.kind === "read" ? 1 : 0;
    this.touch();

    return new Promise((resolve) => {
      const finish = (done: boolean) => {
        this.cancel = null;
        if (done) {
          this.scene = { base: to, over: null, axis: "x" };
          this.cover = 0;
          this.teaser = 0;
          this.pose = to.kind === "read" ? 1 : 0;
          this.entering = 1;
          this.renderer?.keep((id) => this.decks[to.deck].some((slide) => slide.id === id) || !id.includes("/"));
        }
        resolve(done);
      };
      if (this.still) { this.apply(); finish(true); this.wake(); return; }
      this.cancel = () => finish(false);
      this.tween(a, b, WIPE, EASE.wipe, (value) => { this.cover = value; });
      if (next) this.tween(1, 0, 900, EASE.plane, (value) => { this.teaser = value; }, 100);
      else if (to.kind === "read" || from.deck === to.deck) this.tween(this.pose, to.kind === "read" ? 1 : 0, 900, EASE.plane, (value) => { this.pose = value; }, goingIn ? 130 : 60);
      if (to.kind === "deck" && from.deck !== to.deck) {
        this.entering = 0;
        this.tween(0, 1, 1150, EASE.enter, (value) => { this.entering = value; }, 240);
      }
      const end = Math.max(...this.tweens.map((tween) => tween.start + tween.length)) - performance.now();
      // Ժամաչափ, ոչ թե կադր. եթե ներդիրը թաքնված է, անցումը միևնույն է կավարտվի։
      window.setTimeout(() => { if (run === this.run && !this.dead) { this.tweens = []; finish(true); this.wake(); } }, end + 30);
      this.apply();
      this.paint(performance.now());
      this.wake();
    });
  }

  /** Տառատեսակը բեռնվեց՝ նկարները նորից։ */
  repaint() {
    this.renderer?.keep(() => false);
    this.wake();
  }

  /** Հնարավոր հաջորդ նկարները պատրաստել նախապես, հատ-հատ, երբ էկրանը հանգիստ է (որ բացելիս ցնցում չլինի)։ */
  prepare(ids: string[]) {
    window.clearTimeout(this.preparing);
    const next = () => {
      const id = ids.shift();
      if (!id || this.dead) return;
      if (!this.scene.over && !this.tweens.length) this.renderer?.warm(id); else ids.unshift(id);
      this.preparing = window.setTimeout(next, 90);
    };
    this.preparing = window.setTimeout(next, 350);
  }

  destroy() {
    window.clearTimeout(this.preparing);
    this.dead = true;
    cancelAnimationFrame(this.frameId);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    document.removeEventListener("visibilitychange", this.wake);
    this.renderer?.destroy();
  }

  private touch() { this.touched = performance.now(); this.wake(); }

  private tween(from: number, to: number, length: number, ease: Tween["ease"], set: Tween["set"], delay = 0) {
    set(from);
    this.tweens.push({ from, to, start: performance.now() + delay, length, ease, set });
  }

  private wake = () => {
    if (this.dead || this.frameId || document.hidden) return;
    this.last = performance.now();
    this.frameId = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    this.frameId = 0;
    if (document.hidden) return;
    const passed = now - this.last;
    const seconds = clamp(passed / 1000, 0.001, 1 / 20);
    this.last = now;
    this.watchSpeed(passed);

    this.tweens = this.tweens.filter((tween) => {
      const t = clamp((now - tween.start) / tween.length);
      tween.set(mix(tween.from, tween.to, tween.ease(t)));
      return t < 1;
    });
    let moving = this.tweens.length > 0;
    for (const spring of this.springs.values()) moving = stepSpring(spring, seconds) || moving;
    this.light = mix(this.light, this.lightTarget, 1 - Math.exp(-seconds * 6));
    if (Math.abs(this.light - this.lightTarget) > 0.002) moving = true;
    const awake = !this.still && now - this.touched < IDLE_AFTER;
    this.floating = mix(this.floating, awake ? 1 : 0, 1 - Math.exp(-seconds * 1.6));
    if (awake || this.floating > 0.01) moving = true;

    this.apply();
    this.paint(now);
    const resting = !this.scene.over && this.scene.base.kind === "read";
    if (moving && !(resting && !this.tweens.length)) this.frameId = requestAnimationFrame(this.tick);
  };

  /** Թույլ սարք. եթե կադրերը ուշանում են, նկարում ենք ավելի քիչ կետով (տեսքը նույնն է)։ */
  private watchSpeed(passed: number) {
    if (passed > 200) return;
    this.slow = clamp(this.slow + (passed > 24 ? 1 : -0.5), 0, 30);
    if (this.slow < 14 || this.quality <= 1) return;
    this.slow = 0;
    this.quality = Math.max(1, Math.min(this.quality, window.devicePixelRatio || 1) - 0.5);
    this.renderer?.resize(this.layout, this.quality);
  }

  /** HTML-ի համար՝ նույն թվերը CSS փոփոխականներով։ */
  private apply() {
    this.host.style.setProperty("--cover", this.cover.toFixed(5));
    this.host.style.setProperty("--pose", this.pose.toFixed(5));
  }

  private paint(now: number) {
    if (!this.renderer) return;
    const { base, over, axis } = this.scene;
    const layers: DrawLayer[] = [];
    const planes = (view: View) => this.ribbon(view, now).filter((plane): plane is Plane => Boolean(plane)).reverse();
    if (!over) layers.push({ planes: planes(base), clip: "all" });
    else if (axis === "y") layers.push({ planes: planes(over), clip: "all" });
    else layers.push({ planes: planes(base), clip: "rest" }, { planes: planes(over), clip: "covered" });
    this.renderer.draw(this.layout, { layers, cover: this.cover, axis, pointer: this.pointer, light: this.light });
  }

  private ribbon(view: View, now = performance.now()): (Plane | null)[] {
    const { layout } = this;
    const deck = this.decks[view.deck];
    const spring = this.spring(view.deck);
    const reading = view.kind === "read";
    // Ուղղվում է միայն այն ժապավենը, որից բացվել է էջը
    const shared = this.scene.over?.kind === "read" && this.scene.over.deck === view.deck;
    const pose = reading || shared ? this.pose : 0;
    // Սկզբնական թռիչքը՝ միայն այն ժապավենին, որը հիմա գալիս է
    const enter = view === this.arriving ? this.entering : 1;
    const sway = Math.sin(now * 0.0011) * this.floating * (1 - pose);
    const from = blend(layout.start, layout.rest, enter);
    const group = blend(from, layout.flat, pose);
    return deck.map((slide, index) => {
      const away = index - spring.value;
      const far = Math.abs(away);
      if (reading ? index !== view.index : far > 2.6) return null;
      const focus = reading ? 1 : 1 - smooth(0.12, 0.8, far);
      const gap = layout.gap * (1 + (1 - enter) * 0.5);
      const drift = sway * layout.plane.height * 0.016;
      return {
        id: slide.id,
        pose: this.teaser ? { ...group, scale: group.scale * mix(1, 0.85, this.teaser) } : group,
        along: layout.upright ? [away * gap, drift] : [0, -away * gap + drift],
        turn: this.teaser * 0.1,
        color: focus * (1 - this.teaser),
        alpha: mix(0.5, 1, focus) * smooth(0, 0.35, enter),
        zoom: mix(1.09, 1, pose) + (1 - focus) * 0.03,
        float: sway * 0.012,
      };
    });
  }
}

function blend(a: Pose, b: Pose, t: number): Pose {
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), rx: mix(a.rx, b.rx, t), ry: mix(a.ry, b.ry, t), rz: mix(a.rz, b.rz, t), bend: mix(a.bend, b.bend, t), scale: mix(a.scale, b.scale, t) };
}

// Ինչ է անում այս ֆայլը. կառավարում է v3-ի բոլոր շարժումները (սլայդներ, բացվել/փակվել, հաջորդ էջ), դադարում է, երբ շարժում չկա։
