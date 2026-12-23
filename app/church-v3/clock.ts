import { clamp, mix } from "./motion";

type Tween = { from: number; to: number; start: number; length: number; ease: (t: number) => number; set: (value: number) => void };

/** Բոլոր սահուն փոփոխությունները՝ մեկ ժամացույցով։ */
export class Tweens {
  private list: Tween[] = [];
  get busy() { return this.list.length > 0; }
  /** Քանի մվրկ է մնացել մինչև վերջինի ավարտը։ */
  get left() { return Math.max(0, ...this.list.map((tween) => tween.start + tween.length)) - performance.now(); }
  add(from: number, to: number, length: number, ease: Tween["ease"], set: Tween["set"], delay = 0) {
    set(from);
    const tween = { from, to, start: performance.now() + delay, length, ease, set };
    this.list.push(tween);
    return () => { this.list = this.list.filter((item) => item !== tween); };
  }
  clear() { this.list = []; }
  step(now: number) {
    this.list = this.list.filter((tween) => {
      const t = clamp((now - tween.start) / tween.length);
      tween.set(mix(tween.from, tween.to, tween.ease(t)));
      return t < 1;
    });
  }
}

/** Թույլ սարք. եթե կադրերը ուշանում են, նկարում ենք ավելի քիչ կետով (տեսքը նույնն է)։ */
export class Sharpness {
  private quality = 2;
  private slow = 0;
  get ratio() { return Math.min(window.devicePixelRatio || 1, this.quality); }
  /** Կադրը տևեց `passed` մվրկ։ true՝ որակը իջավ, չափերը նորից դնել։ */
  watch(passed: number, calm: () => boolean) {
    if (passed > 200) return false;
    this.slow = clamp(this.slow + (passed > 24 ? 1 : -0.25), 0, 30);
    // Չափը փոխել միայն հանգիստ պահին. շարժման մեջ դա ինքը կանգ կտար
    if (this.slow < 14 || this.quality <= 1 || !calm()) return false;
    this.slow = 0;
    this.quality = Math.max(1, this.ratio - 0.5);
    return true;
  }
}

// Ինչ է անում այս ֆայլը. v3-ի ժամացույցը. սահուն փոփոխությունները և պատկերի որակը թույլ սարքերում։
