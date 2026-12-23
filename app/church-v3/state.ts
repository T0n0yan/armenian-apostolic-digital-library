import { readPalette, rgb, type Palette, type Rgb } from "./color";
import type { Layout, Pose } from "./layout";
import type { Spring, Word } from "./motion";
import { sectionIndex } from "./path";
import type { Decks, Slide, View } from "./types";

/** Այն ամենը, ինչից կախված է մեկ կադրի պատկերը։ Փոխում է director.ts-ը, կարդում է scene.ts-ը։ */
export class StageState {
  layout: Layout;
  /** Ինչ է երևում, իսկ անցման պահին՝ նաև որտեղից ենք գալիս։ */
  view: View;
  from: View | null = null;
  arriving: View;
  springs = new Map<string, Spring>();
  slides = new Map<string, Slide>();
  /** Սլայդների տեքստերը (motion.ts, changeWords)։ */
  words: Word[] = [];
  /** Որքան է բացված բաժինների անունների պատուհանը (0-1). ապակին, անունները և կետերը մեկ ժամացույցով են։ */
  sheet = 0;
  /** Անցման պահին՝ որքան են երևում հին և նոր էկրանները։ */
  gone = 1;
  come = 1;
  /** 0՝ էջը ոլորված էր և նկարը չէր երևում. այն մեղմ հայտնվում է, ոչ թե ցատկում։ */
  appear = 1;
  /** Ցանկ ↔ թեմա. 0՝ նկարը ցանկի իր տեղում է, 1՝ ընթերցման էջի։ */
  pose = 0;
  /** Գլխավորի սլայդից բաժնի ցանկ. 0՝ թեք սլայդ, 1՝ նկարը ուղիղ կանգնած ցանկի էջում։ */
  open = 0;
  /** Ցանկի էջի ոլորումը. նկարը պիտի թռչի հենց այնտեղից, որտեղ երևում է։ */
  scroll = 0;
  /** Ցանկում մկնիկի տակի թեման (նրա նկարն է երևում), չկա՝ բաժնինը։ */
  shown: string | null = null;
  /** «Հաջորդը»-ի փոքր նկարի տեղը էկրանին. այնտեղից է այն մեծանում (`rise`՝ 1-ից 0)։ */
  small: Pose | null = null;
  rise = 0;
  entering = 1;
  floating = 1;
  /** Ցանկ ↔ թեմա նույն բաժնում. նույն նկարը երկու էկրաններինն է։ */
  shared = false;
  /** Սլայդ ↔ ցանկ (տես `open`)։ */
  glide = false;
  /** Անցման ուղղությունը. 1՝ ներս, -1՝ հետ։ */
  way = 1;
  /** Հիմա ինչ-որ բան սահում է (վերնագիրը չկլորացնել կետերի վրա)։ */
  busy = false;
  pointer: [number, number] = [-9999, -9999];
  light = 0;
  palette: Palette = readPalette();
  ink: Rgb = rgb(this.palette.ink);
  gold: Rgb = rgb(this.palette.gold);

  constructor(public decks: Decks, view: View, layout: Layout) {
    this.view = this.arriving = view;
    this.layout = layout;
    for (const slide of Object.values(decks).flat()) this.slides.set(slide.id, slide);
    this.pose = view.kind === "read" ? 1 : 0;
    this.open = view.kind === "list" ? 1 : 0;
  }

  spring(deck: string) {
    let spring = this.springs.get(deck);
    if (!spring) this.springs.set(deck, spring = { value: 0, speed: 0, target: 0 });
    return spring;
  }

  section(view: View) { return this.decks[""][sectionIndex(view, this.decks)]; }

  repaint() {
    this.palette = readPalette();
    this.ink = rgb(this.palette.ink);
    this.gold = rgb(this.palette.gold);
  }

  /** Անցումն ավարտվեց. կանգնել `to` էկրանի վրա։ */
  settle(to: View) {
    this.view = to;
    this.from = this.shown = this.small = null;
    this.glide = this.shared = false;
    this.gone = this.come = this.appear = this.entering = 1;
    this.rise = 0;
    this.pose = to.kind === "read" ? 1 : 0;
    this.open = to.kind === "list" ? 1 : 0;
  }
}

// Ինչ է անում այս ֆայլը. v3-ի շարժվող էկրանի վիճակը մեկ տեղում (ինչն է երևում, որքան է բացված, որտեղից է գալիս)։
