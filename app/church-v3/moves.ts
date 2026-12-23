import { Tweens } from "./clock";
import { wheelStep } from "./layout";
import { planeCorners } from "./matrix";
import { changeWords, clamp, EASE } from "./motion";
import type { Renderer } from "./renderer";
import { ribbon } from "./scene";
import { StageState } from "./state";

/** Որքան է տևում սլայդի տեքստի փոխվելը (motion.ts՝ 350 + 850 մվրկ)։ */
export const CHANGE = 1250;
/** Արագ, կարճ հպումը (px/մվրկ) նույնպես մեկ նկար է, ինչպես մկնիկի մեկ չխկոցը։ */
const FLICK = 0.3;

/** Սլայդերի էկրանի շարժումները, որոնք անում է մարդը։ */
export abstract class Moves extends StageState {
  renderer: Renderer | null = null;
  tweens = new Tweens();
  still = false;
  /** Որ սլայդի վրա ենք կանգնած (կամ դեպի որն ենք գնում). քաշելիս չի փոխվում, մինչև բաց չթողնես։ */
  protected index = 0;
  protected pulling = false;
  protected changed = -1e9;
  protected touched = 0;
  protected stepped = 0;
  protected lightTarget = 0;
  protected dropSheet: (() => void) | null = null;

  abstract wake: () => void;
  touch() { this.touched = this.stepped = performance.now(); this.wake(); }

  /** Սլայդը, որի վրա կանգնած ենք կամ դեպի որը գնում ենք։ */
  get at() { return this.index; }

  /** Տեքստը միանգամից դնել այս սլայդի վրա, առանց շարժման։ */
  stand(index: number) {
    this.index = index;
    this.words = [{ index, way: "in", at: -1e9, alpha: 1, y: 0, end: 0 }];
  }

  /** Սլայդը փոխել. նկարները գնում են զսպանակով, տեքստը փոխվում է մեկ անգամ՝ միանգամից վերջնականին։ */
  goTo(index: number) {
    const spring = this.spring("");
    spring.target = index;
    this.pulling = false;
    if (index !== this.index) {
      this.changed = performance.now();
      this.words = changeWords(this.words, index, this.index, this.changed);
      this.index = index;
    }
    if (this.still) { spring.value = index; spring.speed = 0; this.stand(index); }
    this.touch();
  }

  /** Քաշում են. նկարները գնում են քաշածի չափով (`slides`), եզրերից այն կողմ՝ միայն մի քիչ։ */
  protected pull(slides: number) {
    const wanted = this.index + slides;
    const inside = clamp(wanted, 0, this.decks[""].length - 1);
    this.spring("").target = inside + Math.sign(wanted - inside) * Math.min(0.34, Math.abs(wanted - inside));
    this.pulling = true;
    this.touch();
  }

  /** Անիվ կամ trackpad (`units`՝ wheel.ts-ի միավորներով)։ */
  scrollBy(units: number) { this.pull(units / wheelStep(this.layout)); }

  /** Մատ. նկարը մատից առաջ է գնում, որ մեկ շարժումով հեռու հասնես։ */
  drag(pixels: number) { this.pull(-(pixels * (this.layout.width < 1200 ? 2.5 : 1.8)) / this.layout.gap); }

  /** Մատը բարձրացավ (`speed`՝ ինչ արագությամբ, px/մվրկ). կանգնել մոտակա նկարի վրա։ */
  release(speed = 0) {
    const near = Math.round(this.spring("").target);
    return clamp(near === this.index && Math.abs(speed) > FLICK ? near - Math.sign(speed) : near, 0, this.decks[""].length - 1);
  }

  /** Բացել կամ փակել բաժինների անունները։ */
  names(on: boolean) {
    const to = on ? 1 : 0;
    this.dropSheet?.();
    if (this.still) this.sheet = to;
    else this.dropSheet = this.tweens.add(this.sheet, to, on ? 220 : 160, EASE.fade, (value) => { this.sheet = value; });
    this.touch();
  }

  point(x: number, y: number, on: boolean) {
    if (on) this.pointer = [x, y];
    this.lightTarget = on ? 0.09 : 0;
    this.touched = performance.now(); // նախապես պատրաստելուն չի խանգարում (տես calm)
    this.wake();
  }

  /** Ո՞ր նկարի վրա է մատը (սլայդի համարը կամ null)։ */
  hit(x: number, y: number) {
    if (this.from || !this.renderer) return null;
    const { upright, panel } = this.layout;
    if (upright && y > panel.top) return null; // ապակու վրա սեղմելը նկարի վրա սեղմել չէ
    for (const [index, plane] of ribbon(this, this.view).entries()) {
      const corners = plane ? planeCorners(this.layout, plane) : [];
      const inside = plane && corners.every(([ax, ay], at) => {
        const [bx, by] = corners[(at + 1) % 4];
        return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
      });
      if (inside) return index;
    }
    return null;
  }
}

// Ինչ է անում այս ֆայլը. սլայդը փոխել, քաշել, բաց թողնել, անունները բացել, գտնել մատի տակի նկարը։ Կանչում է experience.tsx-ը։
