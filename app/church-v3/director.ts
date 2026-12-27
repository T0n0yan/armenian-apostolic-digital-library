// v3-ի «ռեժիսորը». մեկ ժամացույցով շարժում է նկարները, վերնագիրը, տեքստը և կետերը, որ դրանք երբեք իրարից չշեղվեն։
import { paintArt, type ArtId, type ArtKind } from "./art";
import { Sharpness } from "./clock";
import { measureLayout } from "./layout";
import { clamp, EASE, mix, stepSpring } from "./motion";
import { CHANGE, Moves } from "./moves";
import { PageParts, placeCss } from "./page-parts";
import { isPlain, sectionIndex } from "./path";
import { onPicture } from "./pictures";
import { createRenderer } from "./renderer";
import { compose } from "./scene";
import { runTransition, type Leaving } from "./transition";
import type { Decks, View } from "./types";

/** Որքան է շարունակվում թեթև օրորվելը, եթե ոչինչ չեն անում (մվրկ). հետո համակարգիչը հանգստանում է։ */
const IDLE_AFTER = 14_000;
/** Մուտքի շարժումը՝ մեկ անգամ. բաժին վերադառնալիս նկարը միանգամից իր տեղում է։ */
let entered = false;

export class Director extends Moves {
  private sharp = new Sharpness();
  private parts: PageParts;
  private frameId = 0;
  private last = 0;
  /** Հաջորդ կադրում նկարել ամեն ինչ միանգամից (առաջին կադր, չափի փոփոխություն)։ */
  private fill = true;
  private preparing = 0;
  private unwatch: () => void;
  dead = false;
  /** Ընթերցելիս հեռախոսի հասցեի տողը թաքնվում է. այդ պահին չափերը չփոխել, որ էջը չցատկի։ */
  frozen = false;

  constructor(private host: HTMLElement, private canvas: HTMLCanvasElement, decks: Decks, view: View, still: boolean, private onEngine: (gl: boolean) => void) {
    super(decks, view, measureLayout(host));
    this.still = still;
    this.parts = new PageParts(host);
    this.spring(view.deck).value = this.spring(view.deck).target = view.index;
    this.stand(view.deck ? 0 : view.index);
    this.renderer = createRenderer(canvas, (id) => {
      const slide = this.slides.get(id.slice(2));
      return slide ? paintArt(id[0] as ArtKind, slide, this.layout, this.sharp.ratio, this.palette) : null;
    });
    this.unwatch = onPicture((slug) => this.arrived(slug));
    onEngine(Boolean(this.renderer));
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    document.addEventListener("visibilitychange", this.wake);
    this.resize();
    // Առաջին էկրանի բոլոր պատկերները պատրաստել հիմա, մինչև առաջին շարժումը
    for (const id of this.needs(view)) this.renderer?.warm(id);
    if (view.kind === "deck" && !still && !entered) {
      this.entering = 0;
      this.tweens.add(0, 1, 1300, EASE.enter, (value) => { this.entering = value; }, 120);
    }
    entered = true;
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

  /** React-ը փոխեց HTML-ը. նորից գտնել տեքստերն ու կետերը և դնել իրենց տեղը։ */
  sync() { this.parts.find(); this.apply(); }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height || (this.frozen && width === this.layout.width)) return;
    const before = this.layout;
    this.layout = measureLayout(this.host);
    const { card, rem, upright } = this.layout;
    if (before.width !== width || before.height !== height || before.rem !== rem) this.renderer?.keep((id) => id[0] === "p" && before.card.width === card.width && before.card.height === card.height);
    this.fill = true;
    placeCss(this.host.parentElement ?? this.host, this.layout);
    this.renderer?.resize(this.layout, this.sharp.ratio);
    if (before.upright !== upright) this.stand(this.index);
    this.apply();
    this.wake();
  }

  /** Թեման փոխվեց (բաց/մութ). նոր գույներով նկարել։ */
  recolor() {
    this.repaint();
    this.renderer?.keep((id) => id[0] !== "p");
    this.fill = true;
    this.wake();
  }

  /** Բաժնի նկարը բեռնվեց. դատարկ քարտի տեղը նկարել այն։ */
  private arrived(slug: string) {
    if (!this.renderer?.has(`p:${slug}`)) return;
    this.renderer.keep((id) => id !== `p:${slug}`);
    this.fill = true;
    this.wake();
  }

  /** Անցում մի էկրանից մյուսը (transition.ts)։ */
  transition(from: View, to: View, leaving: Leaving): Promise<boolean> {
    this.pulling = false;
    this.dropSheet = null;
    return runTransition(this, from, to, leaving);
  }

  /** Էկրանի բոլոր պատկերները (սլայդերինը՝ հարևաններով)։ */
  needs(view: View, reach = 2): ArtId[] {
    if (isPlain(view)) return [];
    const order = Array.from({ length: reach * 2 + 1 }, (_, at) => view.index + (at % 2 ? (at + 1) / 2 : -at / 2));
    const slides = view.kind === "deck" ? order.flatMap((at) => this.decks[""][at] ?? []) : [view.kind === "read" ? this.decks[view.deck][view.index] : this.decks[""][sectionIndex(view, this.decks)]];
    if (view.kind === "read") return slides.map(({ id }): ArtId => `s:${id}`); // թեմայի էջում նկար չկա
    if (view.kind === "list") return slides.flatMap(({ id }): ArtId[] => [`p:${id}`, `s:${id}`]);
    const near = slides.flatMap(({ id }): ArtId[] => [`p:${id}`, `d:${id}`]);
    return reach > 2 ? [...near, ...slides.map(({ id }): ArtId => `s:${id}`)] : near; // ցանկի վերնագրերը՝ վերջում, նախապես պատրաստելիս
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

  /** Ոչինչ չի շարժվում (թեթև օրորվելուց բացի)՝ կարելի է գործ անել։ */
  private get calm() {
    const now = performance.now();
    if (this.from || this.tweens.busy || this.pulling || now - this.changed < CHANGE || now - this.stepped < 250) return false;
    return [...this.springs.values()].every((spring) => Math.abs(spring.target - spring.value) < 0.002);
  }

  destroy() {
    window.clearTimeout(this.preparing);
    this.dead = true;
    this.unwatch();
    cancelAnimationFrame(this.frameId);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    document.removeEventListener("visibilitychange", this.wake);
    this.renderer?.keep(() => false);
  }

  wake = () => {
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
    if (this.sharp.watch(passed, () => this.calm)) this.renderer?.resize(this.layout, this.sharp.ratio);
    this.tweens.step(now);
    let moving = this.tweens.busy;
    for (const spring of this.springs.values()) moving = stepSpring(spring, seconds) || moving;
    moving ||= now - this.changed < CHANGE;
    this.light = mix(this.light, this.lightTarget, 1 - Math.exp(-seconds * 6));
    if (Math.abs(this.light - this.lightTarget) > 0.002) moving = true;
    // Հեռախոսում կանգնած ժամանակ ոչինչ չի օրորվում՝ մարտկոցը չի ծախսվում
    const awake = !this.still && !this.layout.upright && now - this.touched < IDLE_AFTER;
    this.floating = mix(this.floating, awake ? 1 : 0, 1 - Math.exp(-seconds * 1.6));
    if (awake || (this.floating > 0.01 && !this.layout.upright)) moving = true;
    this.apply(now);
    this.paint(now);
    const resting = !this.from && this.view.kind !== "deck";
    if (moving && !(resting && !this.tweens.busy)) this.frameId = requestAnimationFrame(this.tick);
  };

  apply(now = performance.now()) {
    if (this.view.kind === "deck" || this.from?.kind === "deck") this.parts.apply(this, now);
  }

  paint(now: number) {
    if (!this.renderer) return;
    this.renderer.allow(this.fill || this.calm ? Infinity : 1);
    this.fill = false;
    this.busy = this.tweens.busy;
    this.renderer.draw(this.layout, { ...compose(this, now), pointer: this.pointer, light: this.light });
  }
}

// Ինչ է անում այս ֆայլը. կառավարում է v3-ի բոլոր շարժումները (ժամացույցը, չափերը, պատրաստելը), դադարում է, երբ շարժում չկա։
// Մատի և անիվի շարժումները՝ moves.ts, կադրի պատկերը՝ scene.ts, էջից էջ՝ transition.ts։
