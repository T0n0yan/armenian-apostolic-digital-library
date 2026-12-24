// Սպասքի 3D-ի որակը՝ ըստ հեռախոսի ուժի։ Հզոր սարքում ամեն ինչ լրիվ է (3), թույլում՝ թեթև (1), շատ թույլում նկարվում է միայն ձեռք տալիս (0)։
import type { WebGLRenderer } from "three";
import { graphicsTier } from "../utils/graphics-tier";

export type Level = 0 | 1 | 2 | 3;
export type Preset = {
  /** Էկրանի խտության վերին սահմանը։ */
  ratio: number;
  /** Ստվերի քարտեզի չափը (0՝ ստվեր չկա)։ */
  shadow: number;
  /** Մոդելի մանրամասնությունը (կտորների քանակի մասը)։ */
  detail: number;
  /** Լուսանկարի ամենամեծ կողմը (պիքսել)։ */
  photo: number;
  anisotropy: number;
};
export const PRESETS: Record<Level, Preset> = {
  3: { ratio: 2, shadow: 2048, detail: 1, photo: 4096, anisotropy: 8 },
  2: { ratio: 1.6, shadow: 1024, detail: 0.75, photo: 2048, anisotropy: 4 },
  1: { ratio: 1.4, shadow: 0, detail: 0.5, photo: 1024, anisotropy: 2 },
  0: { ratio: 1.15, shadow: 0, detail: 0.5, photo: 1024, anisotropy: 1 },
};

/** Թույլ վիդեոքարտեր (Redmi, Realme, հին Samsung…)։ Հիշողությունը դա չի ասում. 6 ԳԲ-անոց հեռախոսն էլ կարող է թույլ քարտ ունենալ։ */
const WEAK = /Mali-(?:4\d\d|T\d|G31|G5[127]\b|G68\b)|Adreno \(TM\) (?:[2-5]\d\d|6[01]\d)\b|PowerVR|Vivante|VideoCore|SwiftShader|llvmpipe/iu;
export const weakGpu = (name: string) => WEAK.test(name);

const KEY = "library-vessels-level";
let known: Level | null = null;

/** Որ մակարդակից սկսել. այս այցի մեջ արդեն չափվածը, այլապես՝ ըստ սարքի։ */
export function startLevel(renderer: WebGLRenderer): Level {
  if (known !== null) return known;
  try { const kept = sessionStorage.getItem(KEY); if (kept && /^[0-3]$/u.test(kept)) return (known = Number(kept) as Level); } catch { /* գաղտնի ռեժիմ */ }
  const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
  return (known = graphicsTier() !== "full" || weakGpu(name) ? 1 : 3);
}

/** Հաջորդ մակարդակը՝ ըստ կադրի միջին տևողության (մվ), կամ նույնը, եթե հերիք արագ է։ */
export function nextLevel(level: Level, frameMs: number): Level {
  if (level === 0) return 0;
  // 1-ում հանգիստ պտույտը միտումնավոր 30 կադր է (33 մվ), ուստի սահմանն ավելի բարձր է
  if (level === 1) return frameMs > 58 ? 0 : 1;
  return frameMs > 75 ? 1 : frameMs > 38 ? (level - 1) as Level : level;
}

/** Չափում է կադրերը և, եթե հեռախոսը չի հասցնում, իջեցնում է մակարդակը (հիշվում է մինչև այցի վերջը)։ */
export function createGovernor(level: Level, onLower: (level: Level) => void) {
  // Սկզբի կես վայրկյանը չի հաշվվում (shader-ներ, նկարների բեռնում), հետո չափվում է մոտ մեկ վայրկյան
  const SETTLE = 500, WINDOW = 900, FEW = 4;
  let times: number[] = [], sum = 0, settling = SETTLE, last = 0;
  return {
    get level() { return level; },
    /** Նկարվեց կադր։ */
    drawn(now: number) {
      const gap = last ? now - last : 0;
      last = now;
      if (!gap) return;
      if (settling > 0) { settling -= gap; return; }
      sum += gap;
      if (times.push(gap) < FEW || sum < WINDOW) return;
      const middle = times.sort((a, b) => a - b)[times.length >> 1];
      times = []; sum = 0;
      const next = nextLevel(level, middle);
      if (next === level) return;
      known = level = next; settling = SETTLE;
      try { sessionStorage.setItem(KEY, String(next)); } catch { /* գաղտնի ռեժիմ */ }
      onLower(next);
    },
    /** Նկարելը կանգնել է. այդ դադարը դանդաղություն չէ։ */
    pause() { last = 0; },
  };
}

// Ինչ է անում այս ֆայլը. որոշում է սպասքի 3D-ի որակը (խտություն, ստվեր, մանրամասնություն) և իջեցնում այն, եթե կադրերը դանդաղ են. կանչում են viewer.ts-ը և studio.ts-ը։
