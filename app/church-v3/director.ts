// v3-ի «ռեժիսորը». մեկ ժամացույցով շարժում է նկարները, վերնագիրը, տեքստը, քարտը և կետերը, որ դրանք երբեք իրարից չշեղվեն։
import { paintArt, type ArtId, type ArtKind } from "./art";
import { bandAt, bandRows, ROWS } from "./band";
import { CREAM, luminance, readPalette, rgb, type Rgb } from "./color";
import { cardPlace, cardSize, measureLayout, RADIUS, titlePlace, titleStyle, wheelStep, type Layout, type Pose } from "./layout";
import { changeWords, clamp, EASE, mix, reveal, smooth, stepSpring, wordAt, type Spring, type Word } from "./motion";
import { depth, sectionIndex } from "./path";
import { createRenderer, planeCorners, type Label, type Plane, type Renderer, type Scene } from "./renderer";
import type { Glass, Strip } from "./ribbon";
import type { Decks, Slide, View } from "./types";

type Tween = { from: number; to: number; start: number; length: number; ease: (t: number) => number; set: (value: number) => void };
const cream = rgb(CREAM);
/** Էջից էջ. հին տեքստը մարում է, նկարը թռչում է իր նոր տեղը, նոր տեքստը հայտնվում է (v3.css-ում՝ նույն ժամերը)։ */
const FLY = 900;
const FADE_OUT = 260;
const FADE_IN = [340, 480] as const;
const FLIP = 1100;
const IDLE_AFTER = 14_000;

export class Director {
  layout: Layout;
  private renderer: Renderer | null = null;
  /** Ինչ է երևում, իսկ անցման պահին՝ նաև որտեղից ենք գալիս։ */
  private view: View;
  private from: View | null = null;
  private springs = new Map<string, Spring>();
  private slides = new Map<string, Slide>();
  /** HTML-ի մասերը, որոնք գնում են սլայդի հետ (տեքստեր, կետեր)։ */
  private texts: { node: HTMLElement; index: number; look: string }[] = [];
  private dots: HTMLElement[] = [];
  private tweens: Tween[] = [];
  private frameId = 0;
  private last = 0;
  /** Անցման պահին՝ որքան են երևում հին և նոր էկրանները։ */
  private gone = 1;
  private come = 1;
  /** 0՝ էջը ոլորված էր և նկարը չէր երևում. այն մեղմ հայտնվում է, ոչ թե ցատկում։ */
  private appear = 1;
  private pose = 0;
  /** Գլխավորի սլայդից բաժնի ցանկ. 0՝ թեք սլայդ, 1՝ նկարը ուղիղ կանգնած ցանկի էջում։ */
  private open = 0;
  /** Ցանկի էջի ոլորումը. նկարը պիտի թռչի հենց այնտեղից, որտեղ երևում է։ */
  scroll = 0;
  /** Ցանկում մկնիկի տակի թեման (նրա նկարն է երևում), չկա՝ բաժնինը։ */
  shown: string | null = null;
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
  private quality = 2;
  private slow = 0;
  private run = 0;
  private cancel: (() => void) | null = null;
  /** Որ սլայդի վրա ենք կանգնած (կամ դեպի որն ենք գնում). քաշելիս չի փոխվում, մինչև բաց չթողնես։ */
  private index = 0;
  private pulling = false;
  /** Դեսկթոփի տեքստերը (motion.ts, changeWords)։ */
  private words: Word[] = [];
  /** Դեսկթոփի շրջվող քարտը. ամեն փոփոխությունը կես պտույտ է։ */
  private flip = { turns: 0, from: 0, at: -1e9, sides: [0, 0] };
  private dead = false;
  private preparing = 0;
  /** Ընթերցելիս հեռախոսի հասցեի տողը թաքնվում է. այդ պահին չափերը չփոխել, որ էջը չցատկի։ */
  frozen = false;
  private arriving: View;
  /** Ցանկ ↔ թեմա նույն բաժնում. նույն նկարը երկու էկրաններինն է։ */
  private shared = false;
  /** Սլայդ ↔ ցանկ (տես `open`)։ */
  private glide = false;
  /** Թեմայի վերջից՝ հաջորդ թեման. նկարն արդեն էկրանին է, միայն ուղղվում է։ */
  private next = false;
  /** Անցման ուղղությունը. 1՝ ներս, -1՝ հետ։ */
  private way = 1;

  constructor(private host: HTMLElement, private canvas: HTMLCanvasElement, private decks: Decks, view: View, public still: boolean, private onEngine: (gl: boolean) => void) {
    this.view = view;
    this.arriving = view;
    for (const slide of Object.values(decks).flat()) this.slides.set(slide.id, slide);
    this.layout = this.measure();
    this.spring(view.deck).value = this.spring(view.deck).target = view.index;
    this.stand(view.deck ? 0 : view.index);
    this.pose = view.kind === "read" ? 1 : 0;
    this.open = view.kind === "list" ? 1 : 0;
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
    for (const id of this.needs(view)) this.renderer?.warm(id);
    if (view.kind === "deck" && !still) {
      this.entering = 0;
      this.tween(0, 1, 1300, EASE.enter, (value) => { this.entering = value; }, 120);
    }
    this.sync();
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
  private measure() { return measureLayout(this.host); }

  /** React-ը փոխեց HTML-ը. նորից գտնել տեքստերն ու կետերը և դնել իրենց տեղը։ */
  sync() {
    this.texts = [...this.host.querySelectorAll<HTMLElement>("[data-slide]")].map((node) => ({ node, index: Number(node.dataset.slide), look: "?" }));
    this.dots = [...this.host.querySelectorAll<HTMLElement>("[data-dot]")];
    this.apply();
  }

  resize() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height || (this.frozen && width === this.layout.width)) return;
    const before = this.layout;
    this.layout = this.measure();
    if (before.width !== width || before.height !== height || before.rem !== this.layout.rem) this.renderer?.keep((id) => id[0] === "p" && before.plane.width === this.layout.plane.width);
    this.fill = true;
    const { plane, flat, side, top, upright, shelf, panel } = this.layout;
    const page = this.host.parentElement ?? this.host;
    const title = titleStyle(this.layout);
    const glass = titleStyle(this.layout, true);
    const css = { "--w": width, "--h": height, "--pw": plane.width, "--ph": plane.height, "--fy": height / 2 - flat.y, "--side": side, "--tw": title.width, "--size": title.size, "--head-end": top,
      "--lx": shelf.left, "--ly": shelf.top, "--lw": shelf.width, "--lh": shelf.height, "--lc": shelf.column, "--gx": panel.left, "--gy": panel.top, "--gw": panel.width, "--gh": panel.height, "--gp": panel.pad, "--gtw": glass.width, "--gsize": glass.size, "--mid": height / 2 - this.layout.rest.y };
    for (const [name, value] of Object.entries(css)) page.style.setProperty(name, `${value}px`);
    page.dataset.upright = String(upright);
    this.renderer?.resize(this.layout, this.ratio);
    if (before.upright !== this.layout.upright) this.stand(this.index);
    this.apply();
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

  /** Սլայդը, որի վրա կանգնած ենք կամ դեպի որը գնում ենք։ */
  get at() { return this.index; }

  /** Տեքստն ու քարտը միանգամից դնել այս սլայդի վրա, առանց շարժման։ */
  private stand(index: number) {
    this.index = index;
    this.words = [{ index, way: "in", at: -1e9, alpha: 1, y: 0, end: 0 }];
    this.flip = { turns: 0, from: 0, at: -1e9, sides: [index, index] };
  }

  /** Սլայդը փոխել. նկարները գնում են զսպանակով, տեքստը և քարտը փոխվում են մեկ անգամ՝ միանգամից վերջնականին։ */
  goTo(index: number) {
    const spring = this.spring("");
    spring.target = index;
    this.pulling = false;
    if (index !== this.index) {
      const now = performance.now();
      const sides = [...this.flip.sides];
      const turns = this.flip.turns + Math.sign(index - this.index);
      sides[Math.abs(turns) % 2] = index;
      this.flip = { turns, from: this.angle(now), at: now, sides };
      this.words = changeWords(this.words, index, this.index, now);
      this.index = index;
    }
    if (this.still) { spring.value = index; spring.speed = 0; this.stand(index); }
    this.touch();
  }

  /** Քաշում են. նկարները գնում են քաշածի չափով (`slides`), եզրերից այն կողմ՝ միայն մի քիչ։ */
  private pull(slides: number) {
    const last = this.decks[""].length - 1;
    const wanted = this.index + slides;
    const inside = clamp(wanted, 0, last);
    const beyond = Math.abs(wanted - inside) * this.layout.gap;
    const give = this.layout.upright ? (Math.log(1 + beyond) * 8) / this.layout.gap : Math.min(0.34, beyond / this.layout.gap);
    this.spring("").target = inside + Math.sign(wanted - inside) * give;
    this.pulling = true;
    this.touch();
  }

  /** Անիվ կամ trackpad (`units`՝ wheel.ts-ի միավորներով)։ */
  scrollBy(units: number) { this.pull(units / wheelStep(this.layout)); }

  /** Մատ. նկարը մատից առաջ է գնում, որ մեկ շարժումով հեռու հասնես։ */
  drag(pixels: number) { this.pull(-(pixels * this.lead) / this.layout.gap); }
  private get lead() { return this.layout.width < 1200 ? 2.5 : 1.8; }

  /** Մատը բարձրացավ. կանգնել մոտակա նկարի վրա։ */
  release() { return clamp(Math.round(this.spring("").target), 0, this.decks[""].length - 1); }

  /** Քարտի անկյունը հիմա։ */
  private angle(now: number) { return mix(this.flip.from, this.flip.turns * Math.PI, EASE.flip(clamp((now - this.flip.at) / FLIP))); }

  point(x: number, y: number, on: boolean) {
    if (on) this.pointer = [x, y];
    this.lightTarget = on ? 0.09 : 0;
    // Մկնիկի շարժումը չի խանգարում նախապես պատրաստելուն (տես calm)
    this.touched = performance.now();
    this.wake();
  }

  /** Ո՞ր նկարի վրա է մատը (սլայդի համարը կամ null)։ */
  hit(x: number, y: number) {
    if (this.from || !this.renderer) return null;
    const { upright, band, panel, width } = this.layout;
    if (upright) {
      if (y > panel.top && y < panel.top + panel.height) return null;
      const [along, , wide] = bandAt(band, y);
      const index = Math.floor(this.spring("").value + along / band.step);
      return Math.abs(x - width / 2) < (band.card.width * wide) / 2 && this.decks[""][index] ? index : null;
    }
    for (const [index, plane] of this.ribbon(this.view).entries()) {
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

  /** Անցում մի էկրանից մյուսը։ `leave`՝ ինչպես ենք դուրս գալիս թեմայից (experience.tsx)։ Promise-ը ավարտվում է, երբ ամեն ինչ տեղում է։ */
  transition(from: View, to: View, leave: "next" | "scrolled" | "plain" = "plain"): Promise<boolean> {
    this.cancel?.();
    const run = ++this.run;
    this.tweens = [];
    this.entering = 1;
    this.pulling = false;
    this.arriving = to;
    const deck = [to, from].find((view) => view.kind === "deck");
    if (deck) this.stand(deck.index);
    const list = [from, to].find((view) => view.kind === "list");
    const home = [from, to].find((view) => view.kind === "deck");
    // Սլայդ ↔ ցանկ. նույն նկարն ու վերնագիրը սահում են իրենց նոր տեղը
    const glide = Boolean(list && home && sectionIndex(list, this.decks) === home.index);
    const next = leave === "next";
    const blank = leave === "scrolled";
    const swift = from.kind === "when" || to.kind === "when";
    const landing = this.spring(to.deck);
    if (from.deck !== to.deck || from.kind === "read") { landing.value = landing.target = to.index; landing.speed = 0; }
    else landing.target = to.index;
    this.view = glide ? home! : to;
    this.from = glide ? list! : from;
    this.glide = glide;
    this.shared = Boolean(list && !glide && [from, to].some((view) => view.kind === "read" && view.deck === list.deck));
    this.way = depth(to) < depth(from) ? -1 : 1;
    this.next = next;
    this.gone = blank || next ? 0 : 1;
    this.come = 0;
    this.appear = blank && this.shared ? 0 : 1;
    this.teaser = next ? 1 : 0;
    this.pose = from.kind === "read" || !this.shared ? 1 : 0;
    this.open = from.kind === "list" ? 1 : 0;
    this.touch();

    return new Promise((resolve) => {
      const finish = (done: boolean) => {
        this.cancel = null;
        if (done) {
          this.view = to;
          this.from = null;
          this.glide = this.next = false;
          this.gone = this.come = this.appear = 1;
          this.teaser = 0;
          this.pose = to.kind === "read" ? 1 : 0;
          this.open = to.kind === "list" ? 1 : 0;
          this.shared = false;
          this.shown = null;
          this.entering = 1;
          this.renderer?.keep((id) => this.decks[to.deck].some((slide) => slide.id === id.slice(2)) || !id.includes("/"));
        }
        resolve(done);
      };
      if (this.still) { finish(true); this.apply(); this.wake(); return; }
      this.cancel = () => finish(false);
      if (glide) this.tween(this.open, 1 - this.open, FLY, EASE.plane, (value) => { this.open = value; });
      else {
        if (this.gone) this.tween(1, 0, FADE_OUT, EASE.fade, (value) => { this.gone = value; });
        this.tween(0, 1, FADE_IN[1], EASE.fade, (value) => { this.come = value; }, FADE_IN[0] / (swift ? 2 : 1));
        if (!this.appear) this.tween(0, 1, FADE_OUT, EASE.fade, (value) => { this.appear = value; });
        if (next) this.tween(1, 0, FLY, EASE.plane, (value) => { this.teaser = value; });
        else if (this.shared) this.tween(this.pose, to.kind === "read" ? 1 : 0, FLY, EASE.plane, (value) => { this.pose = value; }, this.appear ? 0 : 120);
      }
      const end = Math.max(...this.tweens.map((tween) => tween.start + tween.length)) - performance.now();
      // Ժամաչափ, ոչ թե կադր. եթե ներդիրը թաքնված է, անցումը միևնույն է կավարտվի։
      window.setTimeout(() => { if (run === this.run && !this.dead) { this.tweens = []; finish(true); this.wake(); } }, end + 30);
      this.apply();
      this.paint(performance.now());
      this.wake();
    });
  }

  /** Էկրանի բոլոր պատկերները (սլայդերինը՝ հարևաններով)։ */
  needs(view: View, reach = 2): ArtId[] {
    if (view.kind === "when") return [];
    if (view.kind === "deck") {
      // Հեռախոսում ժապավենի խորքում գրեթե բոլոր նկարները երևում են
      if (this.layout.upright) return [...this.decks[""]].sort((a, b) => Math.abs(this.decks[""].indexOf(a) - view.index) - Math.abs(this.decks[""].indexOf(b) - view.index)).flatMap(({ id }): ArtId[] => [`p:${id}`, `d:${id}`, `s:${id}`]);
      const order = Array.from({ length: reach * 2 + 1 }, (_, at) => view.index + (at % 2 ? (at + 1) / 2 : -at / 2));
      return order.flatMap((at) => this.decks[""][at]?.id ?? []).flatMap((id): ArtId[] => [`p:${id}`, `s:${id}`, `o:${id}`, `c:${id}`]);
    }
    const slide = view.kind === "read" ? this.decks[view.deck][view.index] : this.section(view);
    return [`p:${slide.id}`, `s:${slide.id}`, `o:${slide.id}`];
  }

  private section(view: View) { return this.decks[""][sectionIndex(view, this.decks)]; }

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

  /** Տեքստը կամ քարտը դեռ փոխվում է։ */
  private changing(now: number) { return now - this.flip.at < FLIP; }

  /** Ոչինչ չի շարժվում (թեթև լողալուց բացի)՝ կարելի է գործ անել։ */
  private get calm() {
    if (this.from || this.tweens.length || this.pulling || this.changing(performance.now()) || performance.now() - this.stepped < 250) return false;
    return [...this.springs.values()].every((spring) => Math.abs(spring.target - spring.value) < 0.002);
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
    for (const spring of this.springs.values()) moving = (this.layout.upright ? stepSpring(spring, seconds, 270, 40) : stepSpring(spring, seconds)) || moving;
    moving ||= this.changing(now);
    this.light = mix(this.light, this.lightTarget, 1 - Math.exp(-seconds * 6));
    if (Math.abs(this.light - this.lightTarget) > 0.002) moving = true;
    // Հեռախոսում կանգնած ժամանակ ոչինչ չի լողում՝ մարտկոցը չի ծախսվում
    const awake = !this.still && !this.layout.upright && now - this.touched < IDLE_AFTER;
    this.floating = mix(this.floating, awake ? 1 : 0, 1 - Math.exp(-seconds * 1.6));
    if (awake || (this.floating > 0.01 && !this.layout.upright)) moving = true;

    this.apply(now);
    this.paint(now);
    const resting = !this.from && this.view.kind !== "deck";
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

  /** Որքան է երևում `index` սլայդի տեքստը և որքան է շեղված. հեռախոսում գնում է նկարի հետ, դեսկթոփում փոխվում է մեկ անգամ։ */
  private word(index: number, now: number) {
    if (this.layout.upright) {
      const away = index - this.spring("").value;
      return { alpha: reveal(away), x: 0, y: away * 36 };
    }
    const word = this.words.find((item) => item.index === index);
    return word ? { x: 0, ...wordAt(word, now) } : { alpha: 0, x: 0, y: 0 };
  }

  /** Սլայդի HTML-ը (տեքստ, կետեր)։ Միայն opacity և transform, ամեն տեքստը մեկ շերտ։ */
  private apply(now = performance.now()) {
    if (this.view.kind !== "deck" && this.from?.kind !== "deck") return;
    for (const text of this.texts) {
      const { alpha, x, y } = this.word(text.index, now);
      const look = alpha > 0.004 ? `${alpha.toFixed(3)}/${x.toFixed(2)}/${y.toFixed(2)}` : "";
      if (look === text.look) continue;
      text.look = look;
      const { style } = text.node;
      style.visibility = look ? "visible" : "hidden";
      style.opacity = !look || alpha === 1 ? "" : alpha.toFixed(3);
      style.transform = look && (x || y) ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : "";
    }
    const { value } = this.spring("");
    this.dots.forEach((dot, index) => { dot.style.opacity = (0.3 + 0.7 * clamp(1 - Math.abs(index - value))).toFixed(2); });
  }

  private paint(now: number) {
    if (!this.renderer) return;
    this.renderer.allow(this.fill || this.calm ? Infinity : 1);
    this.fill = false;
    this.renderer.draw(this.layout, { ...this.compose(now), pointer: this.pointer, light: this.light });
  }

  private compose(now: number): Scene {
    const { view, from } = this;
    if (!from || this.glide) return this.part(view, 1, 0, now);
    const shift = this.way * this.layout.rem;
    const old = this.part(from, this.gone, (this.gone - 1) * shift * 1.5, now);
    const fresh = this.part(view, this.come, (1 - this.come) * shift * 1.5, now);
    let planes = [...old.planes, ...fresh.planes];
    if (this.next) planes = [this.standing(this.decks[view.deck][view.index], this.layout.flat)];
    else if (this.shared) {
      const [read, list] = view.kind === "read" ? [view, from] : [from, view];
      planes = this.pair(this.decks[read.deck][read.index], this.section(list));
    }
    return { strips: [...old.strips, ...fresh.strips], glass: old.glass ?? fresh.glass, under: [...old.under, ...fresh.under], planes, over: [...old.over, ...fresh.over], free: [...old.free, ...fresh.free] };
  }

  /** Մեկ էկրանի պատկերը. `alpha`՝ որքան է երևում, `shift`՝ վերնագրի շեղումը px-ով (անցման պահին)։ */
  private part(view: View, alpha: number, shift: number, now: number): Scene {
    const scene: Scene = { strips: [], glass: null, under: [], planes: [], over: [], free: [] };
    if (view.kind === "when" || alpha < 0.004) return scene;
    if (view.kind === "list") {
      const section = this.section(view);
      return { ...scene, under: [this.title("s", section, this.ink, "list", alpha, 0, shift)], planes: [this.standing(section, this.layout.stand, alpha)] };
    }
    if (view.kind === "read") {
      const slide = this.decks[view.deck][view.index];
      return { ...scene, under: [this.title("s", slide, this.ink, "hero", alpha, 0, shift)], planes: [this.standing(slide, this.layout.flat, alpha)], over: [this.title("o", slide, cream, "hero", alpha, 0, shift)] };
    }
    if (this.layout.upright) return this.phone(view, alpha, shift, now);
    const deck = this.decks[view.deck];
    const { value } = this.spring(view.deck);
    const planes = this.ribbon(view, now).filter((plane): plane is Plane => plane !== null && plane.alpha > 0.01).reverse();
    // Ցանկում ընտրված էր ուրիշ նկար. վերադառնալիս այն հալվում է բաժնի նկարի մեջ
    const ghost = this.open > 0.7 && this.shown ? planes.find((plane) => plane.id === `p:${deck[clamp(Math.round(value), 0, deck.length - 1)].id}`) : null;
    if (ghost) planes.push({ ...ghost, id: `p:${this.shown!}`, alpha: smooth(0.7, 1, this.open) });
    planes.push(...this.card(now));
    const titles = (kind: "s" | "o") => deck.flatMap((slide, index) => {
      const word = this.word(index, now);
      return word.alpha * alpha > 0.004 ? [this.title(kind, slide, kind === "s" ? this.ink : cream, "deck", word.alpha * alpha, word.x, shift + word.y)] : [];
    });
    const shown = planes.map((plane) => ({ ...plane, alpha: plane.alpha * alpha, along: [plane.along[0], plane.along[1] - (1 - alpha) * this.layout.gap * 0.12] as [number, number] }));
    return { ...scene, under: titles("s"), planes: shown, over: titles("o") };
  }

  /** Հեռախոսի սլայդերը. նկարների ժապավեն, վրան՝ ապակի և վերնագիր։ Դեպի ցանկ կենտրոնի նկարը գնում է իր նոր տեղը, մյուսները մարում են։ */
  private phone(view: View, alpha: number, shift: number, now: number): Scene {
    const { layout, open } = this;
    const { band, shelf, width } = layout;
    const deck = this.decks[view.deck];
    const { value } = this.spring(view.deck);
    const middle = clamp(Math.round(value), 0, deck.length - 1);
    const enter = view === this.arriving ? this.entering : 1;
    const seen = alpha * smooth(0, 0.4, enter);
    const strips: Strip[] = [];
    // Հեռվից մոտ. կենտրոնի նկարը վերջինն է՝ բոլորի վրա
    for (const index of deck.map((_, at) => at).sort((a, b) => Math.abs(b - middle) - Math.abs(a - middle))) {
      const rows = bandRows(band, (index - value + (1 - enter) * 0.9) * band.step);
      if (!rows) continue;
      const to = index === middle ? open : 0;
      if (to) for (let row = 0; row <= ROWS; row++) {
        rows[row * 3] = mix(rows[row * 3], shelf.top - this.scroll + (shelf.height * row) / ROWS, to);
        rows[row * 3 + 1] = mix(rows[row * 3 + 1], 1, to);
        rows[row * 3 + 2] = mix(rows[row * 3 + 2], 1, to);
      }
      const strip: Strip = {
        id: `p:${deck[index].id}`, rows, x: (shelf.left + shelf.width / 2 - width / 2) * to,
        size: { width: mix(band.card.width, shelf.width, to), height: mix(band.card.height, shelf.height, to) },
        alpha: seen * (index === middle ? 1 : 1 - smooth(0, 0.45, open)),
      };
      strips.push(strip);
      // Ցանկում ընտրված էր ուրիշ նկար. վերադառնալիս այն հալվում է բաժնի նկարի մեջ
      if (index === middle && open > 0.7 && this.shown) strips.push({ ...strip, id: `p:${this.shown}`, alpha: smooth(0.7, 1, open) });
    }
    const night = luminance(this.palette.ink) > 0.5;
    const glass: Glass = { alpha: alpha * smooth(0.1, 0.7, enter) * (1 - smooth(0, 0.35, open)), tint: night ? [0.07, 0.04, 0.1, 0.34] : [0.99, 0.965, 0.91, 0.5], shine: night ? 0.7 : 1 };
    // Դեպի ցանկ վերնագիրը նկարի վրայով չի անցնում. մարում է իր տեղում, հայտնվում ցանկի նկարի տակ
    const free = deck.flatMap((slide, index) => {
      const word = this.word(index, now);
      const ink = word.alpha * alpha * (1 - smooth(0, 0.3, open));
      return ink > 0.004 ? [this.title("d", slide, this.ink, "deck", ink, 0, shift + word.y, 0)] : [];
    });
    if (open > 0.7) free.push(this.title("s", deck[middle], this.ink, "list", smooth(0.7, 1, open), 0, 0));
    return { strips, glass, under: [], planes: [], over: [], free };
  }

  /** Մեկ ուղիղ կանգնած նկար (ցանկի կամ թեմայի էջում)։ */
  private standing(slide: { id: string }, pose: Pose, alpha = 1): Plane {
    const shift = pose === this.layout.stand ? { ...pose, y: pose.y + this.scroll } : pose;
    const place = this.teaser ? { ...shift, scale: shift.scale * mix(1, 0.85, this.teaser) } : shift;
    return { id: `p:${slide.id}`, size: this.layout.plane, lit: 0, radius: RADIUS / shift.scale, pose: place, along: [0, 0], turn: this.teaser * 0.1, color: 1 - this.teaser, alpha: alpha * this.appear, zoom: 1, float: 0 };
  }

  /** Ցանկ ↔ թեմա. թեմայի նկարը թռչում է ցանկի նկարի տեղից դեպի մեծ տեղը, ցանկի նկարը հալվում է դրա մեջ։ */
  private pair(slide: Slide, section: Slide): Plane[] {
    const { stand, flat } = this.layout;
    const pose = blend({ ...stand, y: stand.y + this.scroll }, flat, this.pose);
    const old = this.shown ?? section.id;
    const fade = 1 - smooth(0, 0.4, this.pose);
    const planes = [this.standing(slide, pose)];
    if (old !== slide.id && fade > 0.01) planes.push(this.standing({ id: old }, pose, fade));
    return planes;
  }

  private title(kind: "s" | "d" | "o", slide: Slide, color: Rgb, at: "deck" | "list" | "hero", alpha: number, x: number, y: number, open = this.open): Label {
    const id: ArtId = `${kind}:${slide.id}`;
    const { size } = titleStyle(this.layout, kind === "d");
    const place = titlePlace(this.layout, this.renderer?.tall(id) ?? size, size);
    const top = at === "deck" ? mix(place.deck, place.list - this.scroll, open) : at === "list" ? place.list - this.scroll : place.hero;
    return { id, left: (kind === "d" ? place.glass : place.left) + x, top: top + y, color, alpha, moving: x !== 0 || y !== 0 || this.tweens.length > 0 };
  }

  /** Փոքր քարտը (միայն դեսկթոփում), ամեն սլայդի հետ շրջվում է։ */
  private card(now: number): Plane[] {
    const place = cardPlace(this.layout);
    const alpha = 1 - smooth(0, 0.35, this.open);
    if (!place || alpha < 0.01) return [];
    const deck = this.decks[""];
    const angle = this.angle(now);
    const half = Math.round(angle / Math.PI);
    const pose: Pose = { x: place.x, y: place.y, z: 0, rx: -(angle - half * Math.PI), ry: 0, rz: 0, bend: 0, scale: 1 };
    const index = this.flip.sides[Math.abs(half) % 2];
    return [{ id: `c:${deck[index].id}`, size: cardSize(this.layout), pose, along: [0, 0], turn: 0, color: 1, alpha, zoom: 1, float: 0, lit: 0, radius: RADIUS }];
  }

  /** Գլխավորի սլայդերը դեսկթոփում (հեռախոսինը՝ phone)։ */
  private ribbon(view: View, now = performance.now()): (Plane | null)[] {
    const { layout, open } = this;
    const deck = this.decks[view.deck];
    const spring = this.spring(view.deck);
    // Սկզբնական թռիչքը՝ միայն այն ժապավենին, որը հիմա գալիս է
    const enter = view === this.arriving ? this.entering : 1;
    const sway = Math.sin(now * 0.0011) * this.floating * (1 - open);
    const from = blend(layout.start, layout.rest, enter);
    const group = blend(from, { ...layout.stand, y: layout.stand.y + this.scroll }, open);
    return deck.map((slide, index) => {
      const away = index - spring.value;
      const far = Math.abs(away);
      if (far > 2.6) return null;
      const focus = 1 - smooth(0.12, 0.8, far);
      const gap = layout.gap * (1 + (1 - enter) * 0.5 + open * 0.6);
      const drift = sway * layout.plane.height * 0.016;
      return {
        id: `p:${slide.id}`,
        size: layout.plane,
        lit: 1 - open,
        radius: RADIUS / mix(1, layout.stand.scale, open),
        pose: group,
        along: [0, -away * gap + drift],
        turn: 0,
        color: focus,
        alpha: mix(0.5, 1, focus) * smooth(0, 0.35, enter) * mix(1, focus, smooth(0, 0.45, open)),
        zoom: mix(1.09, 1, open) + (1 - focus) * 0.03,
        float: sway * 0.012,
      };
    });
  }
}

function blend(a: Pose, b: Pose, t: number): Pose {
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), rx: mix(a.rx, b.rx, t), ry: mix(a.ry, b.ry, t), rz: mix(a.rz, b.rz, t), bend: mix(a.bend, b.bend, t), scale: mix(a.scale, b.scale, t) };
}

// Ինչ է անում այս ֆայլը. կառավարում է v3-ի բոլոր շարժումները (սլայդներ, բաժնի ցանկ, բացվել/փակվել, հաջորդ էջ), դադարում է, երբ շարժում չկա։
