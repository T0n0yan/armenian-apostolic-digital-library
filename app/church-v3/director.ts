// v3-ի «ռեժիսորը». մեկ ժամացույցով շարժում է 3D նկարները և HTML-ի անցման գիծը, որ դրանք երբեք իրարից չշեղվեն։
import { paintArt, type ArtId, type ArtKind } from "./art";
import { CREAM, readPalette, rgb, type Rgb } from "./color";
import { cardPlace, cardSize, layoutFor, RADIUS, titlePlace, titleStyle, type Layout, type Pose } from "./layout";
import { bezier, clamp, EASE, mix, smooth, stepSpring, type Spring } from "./motion";
import { depth } from "./path";
import { createRenderer, planeCorners, type DrawLayer, type Label, type Plane, type Renderer } from "./renderer";
import type { Decks, Slide, View } from "./types";

type Tween = { from: number; to: number; start: number; length: number; ease: (t: number) => number; set: (value: number) => void };
type Scene = { base: View; over: View | null; axis: "x" | "y" };

/** Ինչ է երևում սլայդերի էկրանում հիմա. վերնագիր և քարտ՝ իրենց փոփոխության ընթացքով։ */
type Face = { now: number; before: number | null; way: number; since: number; turns: number; fromAngle: number; sides: [number, number] };

const COMING = bezier(0.2, 0.7, 0.2, 1);
const GOING = bezier(0.5, 0, 0.7, 0.4);
const CHANGE = 1100;
const cream = rgb(CREAM);
const WIPE = 1000;
const IDLE_AFTER = 14_000;

export class Director {
  layout: Layout;
  private renderer: Renderer | null = null;
  private scene: Scene;
  private springs = new Map<string, Spring>();
  private faces = new Map<string, Face>();
  private slides = new Map<string, Slide>();
  private edges: { clip: string; outer: HTMLElement; inner: HTMLElement }[] = [];
  private tweens: Tween[] = [];
  private frameId = 0;
  private last = 0;
  private cover = 0;
  private pose = 0;
  private teaser = 0;
  private entering = 1;
  private floating = 1;
  private touched = 0;
  private stepped = 0;
  /** Հաջորդ կադրում նկարել ամեն ինչ միանգամից (առաջին կադր, չափի փոփոխություն)։ */
  private fill = true;
  private pointer: [number, number] = [-9999, -9999];
  private light = 0;
  private lightTarget = 0;
  private palette = readPalette();
  private ink = rgb(this.palette.ink);
  private fold: HTMLElement | null = null;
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

  constructor(private host: HTMLElement, private canvas: HTMLCanvasElement, private decks: Decks, view: View, public still: boolean, private onEngine: (gl: boolean) => void) {
    this.scene = { base: view, over: null, axis: "x" };
    this.arriving = view;
    for (const slide of Object.values(decks).flat()) this.slides.set(slide.id, slide);
    this.layout = this.measure();
    this.spring(view.deck).value = this.spring(view.deck).target = view.index;
    this.pose = view.kind === "read" ? 1 : 0;
    this.renderer = createRenderer(canvas, (id) => {
      const slide = this.slides.get(id.slice(2));
      return slide ? paintArt(id[0] as ArtKind, slide, this.layout, this.ratio, this.palette) : null;
    });
    onEngine(Boolean(this.renderer));
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    document.addEventListener("visibilitychange", this.wake);
    this.resize();
    // Առաջին էկրանի բոլոր պատկերները պատրաստել հիմա, մինչև առաջին շարժումը
    for (const id of this.needs(view.deck, view.index)) this.renderer?.warm(id);
    if (view.kind === "deck" && !still) {
      this.entering = 0;
      this.tween(0, 1, 1300, EASE.enter, (value) => { this.entering = value; }, 120);
    }
    this.paint(performance.now());
    this.wake();
  }

  private onLost = (event: Event) => { event.preventDefault(); this.onEngine(false); };
  private onRestored = () => {
    if (!this.renderer?.setup()) return;
    this.fill = true;
    this.onEngine(true);
    this.wake();
  };

  private spring(deck: string) {
    let spring = this.springs.get(deck);
    if (!spring) this.springs.set(deck, spring = { value: 0, speed: 0, target: 0 });
    return spring;
  }

  private get ratio() { return Math.min(window.devicePixelRatio || 1, this.quality); }
  private measure() { return layoutFor(this.host.clientWidth, this.host.clientHeight, parseFloat(getComputedStyle(document.documentElement).fontSize) || 16); }

  private face(deck: string) {
    let face = this.faces.get(deck);
    if (!face) {
      const now = this.spring(deck).target;
      this.faces.set(deck, face = { now, before: null, way: 1, since: -1e9, turns: 0, fromAngle: 0, sides: [now, now] });
    }
    return face;
  }

  /** Նոր սլայդ. վերնագիրը և քարտը սկսում են փոխվել այնտեղից, որտեղ հիմա են։ */
  private change(deck: string, index: number) {
    const face = this.face(deck);
    if (face.now === index) return;
    const now = performance.now();
    const past = now - face.since;
    const way = Math.sign(index - face.now);
    const turns = face.turns + way;
    const sides: [number, number] = [...face.sides];
    sides[Math.abs(turns) % 2] = index;
    this.faces.set(deck, {
      now: index, before: face.now, way, since: now,
      turns, fromAngle: mix(face.fromAngle, face.turns * Math.PI, EASE.wipe(clamp(past / 1050))), sides,
    });
  }

  resize() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height || (this.frozen && width === this.layout.width)) return;
    const before = this.layout;
    this.layout = this.measure();
    if (before.width !== width || before.height !== height || before.rem !== this.layout.rem) this.renderer?.keep((id) => id[0] === "p" && before.plane.width === this.layout.plane.width);
    this.fill = true;
    const { plane, flat, side, top, upright } = this.layout;
    const page = this.host.parentElement ?? this.host;
    const title = titleStyle(this.layout);
    const css = { "--w": width, "--h": height, "--pw": plane.width, "--ph": plane.height, "--fy": height / 2 - flat.y, "--side": side, "--tw": title.width, "--size": title.size, "--picture-top": top };
    for (const [name, value] of Object.entries(css)) page.style.setProperty(name, `${value}px`);
    page.dataset.upright = String(upright);
    this.renderer?.resize(this.layout, this.ratio);
    this.cover = this.scene.over ? this.cover : 0;
    this.wake();
  }

  /** Թեման փոխվեց (բաց/մութ). նոր գույներով նկարել։ */
  recolor() {
    this.palette = readPalette();
    this.ink = rgb(this.palette.ink);
    this.renderer?.keep((id) => id[0] !== "c");
    this.fill = true;
    this.wake();
  }

  /** Սլայդը փոխել (զսպանակով)։ */
  goTo(deck: string, index: number) {
    this.change(deck, index);
    this.spring(deck).target = index;
    this.dragFrom = null;
    this.touch();
    if (this.still) this.spring(deck).value = index;
  }

  drag(deck: string, slides: number) {
    const spring = this.spring(deck);
    this.dragFrom ??= spring.target;
    const last = this.decks[deck].length - 1;
    // Մեկ քաշելով՝ ամենաշատը մեկ սլայդ. դրանից հետո նկարը դիմադրում է
    const one = clamp(slides, -1, 1);
    const wanted = this.dragFrom - one - (slides - one) * 0.12;
    const inside = clamp(wanted, 0, last);
    spring.target = inside + (wanted - inside) * 0.28;
    spring.value = mix(spring.value, spring.target, 0.55);
    spring.speed = 0;
    this.touch();
  }

  point(x: number, y: number, on: boolean) {
    if (on) this.pointer = [x, y];
    this.lightTarget = on ? 0.09 : 0;
    // Մկնիկի շարժումը չի խանգարում նախապես պատրաստելուն (տես calm)
    this.touched = performance.now();
    this.wake();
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
    if (this.face(to.deck).now !== to.index) this.faces.delete(to.deck);
    this.edges = [...this.host.querySelectorAll<HTMLElement>("[data-edge]")].map((outer) => ({ clip: outer.dataset.edge!, outer, inner: outer.firstElementChild as HTMLElement }));
    this.fold = this.host.querySelector<HTMLElement>("[data-fold]");
    const over = goingIn || next ? to : from;
    this.scene = { base: next || goingIn ? from : to, over, axis: next ? "y" : "x" };
    const [a, b] = over === to ? [0, 1] : [1, 0];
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
          this.renderer?.keep((id) => this.decks[to.deck].some((slide) => slide.id === id.slice(2)) || !id.includes("/"));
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

  /** Սլայդի և նրա հարևանների բոլոր պատկերները։ */
  needs(deck: string, index: number, reach = 2): ArtId[] {
    const order = Array.from({ length: reach * 2 + 1 }, (_, at) => index + (at % 2 ? (at + 1) / 2 : -at / 2));
    return order.flatMap((at) => this.decks[deck][at]?.id ?? []).flatMap((id): ArtId[] => [`p:${id}`, `s:${id}`, `o:${id}`, `c:${id}`]);
  }

  /** Հնարավոր հաջորդ նկարները պատրաստել նախապես, հատ-հատ, երբ էկրանը հանգիստ է (որ բացելիս ցնցում չլինի)։ */
  prepare(ids: ArtId[]) {
    window.clearTimeout(this.preparing);
    const queue = ids.filter((id) => !this.renderer?.has(id));
    const next = () => {
      if (this.dead || !queue.length) return;
      if (this.calm) this.renderer?.warm(queue.shift()!);
      this.preparing = window.setTimeout(next, this.calm ? 40 : 160);
    };
    this.preparing = window.setTimeout(next, 200);
  }

  /** Ոչինչ չի շարժվում (թեթև լողալուց բացի)՝ կարելի է գործ անել։ */
  private get calm() {
    if (this.scene.over || this.tweens.length || this.dragFrom !== null || performance.now() - this.stepped < 250) return false;
    return [...this.springs.values()].every((spring) => Math.abs(spring.target - spring.value) < 0.002) && [...this.faces.values()].every((face) => performance.now() - face.since > CHANGE);
  }

  destroy() {
    window.clearTimeout(this.preparing);
    this.dead = true;
    cancelAnimationFrame(this.frameId);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    document.removeEventListener("visibilitychange", this.wake);
    this.renderer?.keep(() => false);
  }

  private touch() { this.touched = this.stepped = performance.now(); this.wake(); }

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
    for (const face of this.faces.values()) if (now - face.since < CHANGE) moving = true;

    this.apply();
    this.paint(now);
    const resting = !this.scene.over && this.scene.base.kind === "read";
    if (moving && !(resting && !this.tweens.length)) this.frameId = requestAnimationFrame(this.tick);
  };

  /** Թույլ սարք. եթե կադրերը ուշանում են, նկարում ենք ավելի քիչ կետով (տեսքը նույնն է)։ */
  private watchSpeed(passed: number) {
    if (passed > 200) return;
    this.slow = clamp(this.slow + (passed > 24 ? 1 : -0.25), 0, 30);
    // Չափը փոխել միայն հանգիստ պահին. շարժման մեջ դա ինքը կանգ կտար
    if (this.slow < 14 || this.quality <= 1 || !this.calm) return;
    this.slow = 0;
    this.quality = Math.max(1, this.ratio - 0.5);
    this.renderer?.resize(this.layout, this.ratio);
  }

  /**
   * HTML տեքստը կտրել անցման գծով. պատուհանը գնում է մի կողմ, ներսը՝ նույնքան հակառակ։
   * Միայն transform է, այդ պատճառով բրաուզերը ոչինչ նորից չի նկարում (clip-path-ը ամեն կադր նորից էր նկարում)։
   */
  private apply() {
    if (!this.scene.over) return;
    const { width, height } = this.layout;
    const sideways = this.scene.axis === "x";
    for (const { clip, outer, inner } of this.edges) {
      const move = sideways ? (clip === "covered" ? this.cover - 1 : this.cover) * width : (clip === "covered" ? 1 - this.cover : -this.cover) * height;
      const axis = sideways ? "X" : "Y";
      outer.style.transform = `translate${axis}(${move}px)`;
      inner.style.transform = `translate${axis}(${-move}px)`;
    }
    if (this.fold) {
      this.fold.style.transform = sideways ? `translateX(${this.cover * width}px)` : `translateY(${(1 - this.cover) * height}px)`;
      this.fold.style.opacity = String(clamp(Math.min(this.cover, 1 - this.cover) * 14));
    }
    if (!this.renderer) this.host.style.setProperty("--cover", this.cover.toFixed(4));
  }

  private paint(now: number) {
    if (!this.renderer) return;
    this.renderer.allow(this.fill || this.calm ? Infinity : 1);
    this.fill = false;
    const { base, over, axis } = this.scene;
    const layers: DrawLayer[] = [];
    if (!over) layers.push(this.layer(base, "all", now));
    else if (axis === "x") layers.push(this.layer(base, "rest", now), this.layer(over, "covered", now));
    else {
      // «Հաջորդը». նոր էջը բարձրանում է ներքևից, նկարը մեկն է երկուսի վրա
      layers.push({ ...this.layer(over, "covered", now), planesClip: "all" });
    }
    this.renderer.draw(this.layout, { layers, cover: this.cover, axis, pointer: this.pointer, light: this.light });
  }

  private layer(view: View, clip: DrawLayer["clip"], now: number): DrawLayer {
    const planes = this.ribbon(view, now).filter((plane): plane is Plane => Boolean(plane)).reverse();
    if (view.kind === "read") {
      const slide = this.decks[view.deck][view.index];
      return { clip, under: [this.title("s", slide, this.ink, 0)], planes, over: [this.title("o", slide, cream, 0)] };
    }
    const face = this.face(view.deck);
    const deck = this.decks[view.deck];
    const past = this.still ? 1e9 : now - face.since;
    const titles = (kind: "s" | "o") => {
      const color = kind === "s" ? this.ink : cream;
      const list = [this.title(kind, deck[face.now], color, face.before === null ? 0 : -face.way * (1 - COMING(clamp((past - 160) / 720))))];
      if (face.before !== null && past < 450) list.push(this.title(kind, deck[face.before], color, face.way * GOING(clamp(past / 450))));
      return list;
    };
    planes.push(...this.card(view.deck, face, past));
    return { clip, under: titles("s"), planes, over: titles("o") };
  }

  private title(kind: "s" | "o", slide: Slide, color: Rgb, shift: number): Label {
    const id: ArtId = `${kind}:${slide.id}`;
    const { size } = titleStyle(this.layout);
    const place = titlePlace(this.layout, this.renderer?.tall(id) ?? size, size);
    return { id, left: place.left, top: mix(place.deck, place.hero, this.pose), color, shift: -shift };
  }

  private card(deck: string, face: Face, past: number): Plane[] {
    const place = cardPlace(this.layout);
    if (!place) return [];
    const angle = mix(face.fromAngle, face.turns * Math.PI, EASE.wipe(clamp(past / 1050)));
    const side = Math.abs(Math.round(angle / Math.PI)) % 2;
    const pose: Pose = { x: place.x, y: place.y, z: 0, rx: -(angle - Math.round(angle / Math.PI) * Math.PI), ry: 0, rz: 0, bend: 0, scale: 1 };
    return [{ id: `c:${this.decks[deck][face.sides[side]].id}`, size: cardSize(this.layout), pose, along: [0, 0], turn: 0, color: 1, alpha: 1, zoom: 1, float: 0, lit: 0, radius: RADIUS }];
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
        id: `p:${slide.id}`,
        size: layout.plane,
        lit: 1,
        radius: RADIUS,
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
