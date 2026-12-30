// Թերթելու և կազմը բացելու շարժումը. զսպանակի օրենքով, որ մատից պոկվելիս կտրուկ չլինի
import { ease, smooth } from "./spring";

/** Բաց գրքի երկու էջը (ձախ, աջ)՝ էջի բանալիներով։ */
export type Spread = [string, string];
type Leaf = { front: string; back: string; t: number; delay: number; dir: number; speed: number };
type Mode = "" | "turn" | "cover" | "drag" | "settle";
type Under = [string | null, string | null];

/** Լցնող թերթ. մի քանի թերթ միասին թերթելիս մեջտեղիններինը։ */
export const FILL = "fill";

export type TurnState = { under: Under; leaves: Leaf[]; cover: number | null; shut: [number, number] | null };

export function createTurner({ still, done, wake }: { still: boolean; done: () => void; wake: () => void }) {
  let now: Spread | null = null;
  let next: Spread | null = null;
  let leaves: Leaf[] = [];
  let under: Under = [null, null];
  let cover: { t: number; open: boolean } | null = null;
  let mode: Mode = "";
  let clock = 0;
  let length = 0.9;
  let want = 0;
  let goal = 0;

  const leaf = (part: Partial<Leaf>): Leaf => ({ front: FILL, back: FILL, t: 0, delay: 0, dir: 1, speed: 0, ...part });
  const finish = () => {
    if (!mode) return;
    now = next;
    leaves = [];
    cover = null;
    mode = "";
    done();
  };
  const start = (kind: Mode, to: Spread | null) => {
    mode = kind;
    next = to;
    clock = 0;
    if (still && kind !== "drag") finish();
    else wake();
  };
  /** Ինչ է պառկած թերթի տակ. առաջ թերթելիս ձախում մնում է հինը, աջում արդեն նորն է։ */
  const between = (from: Spread, to: Spread, dir: number): Under => (dir > 0 ? [from[0], to[1]] : [to[0], from[1]]);

  const settle = (dt: number) => {
    const page = leaves[0];
    for (let i = 0; i < 2; i++) {
      page.speed += (((goal - page.t) * 8.5 * 8.5 - 2 * 8.5 * page.speed) * dt) / 2;
      page.t += (page.speed * dt) / 2;
    }
    page.t = Math.min(1, Math.max(0, page.t));
    if (Math.abs(goal - page.t) < 0.003 && Math.abs(page.speed) < 0.06) finish();
  };
  const run = (dt: number) => {
    clock += dt;
    let ended = true;
    const move = (delay: number, seconds: number, forward: boolean) => {
      const part = Math.min(1, Math.max(0, (clock - delay) / seconds));
      if (part < 1) ended = false;
      return forward ? ease(part) : 1 - ease(part);
    };
    for (const page of leaves) page.t = move(page.delay, cover ? 1.15 : length, page.dir > 0);
    if (cover) cover.t = move(cover.open ? 0 : 0.3, 1.45, cover.open);
    if (ended) finish();
  };

  return {
    get now() { return now; },
    get busy() { return mode !== ""; },
    finish,
    set(spread: Spread | null) {
      now = spread;
      leaves = [];
      cover = null;
      mode = "";
    },
    /** Բոլոր էջերը, որոնք հիմա երևում են (դրանք հիշողությունից չեն ջնջվում)։ */
    used: () => new Set([...(now ?? []), ...(next ?? []), ...leaves.flatMap((page) => [page.front, page.back])]),
    /** Մի քանի թերթ իրար հետևից. dir 1՝ առաջ, −1՝ հետ։ */
    turn(to: Spread, dir: number, count: number) {
      finish();
      const from = now ?? to;
      leaves = Array.from({ length: count }, (_, i) => {
        const top = dir > 0 ? i === 0 : i === count - 1;
        const bottom = dir > 0 ? i === count - 1 : i === 0;
        return leaf(dir > 0
          ? { front: top ? from[1] : FILL, back: bottom ? to[0] : FILL, delay: i * 0.13, dir }
          : { front: top ? to[1] : FILL, back: bottom ? from[0] : FILL, t: 1, delay: i * 0.13, dir });
      });
      under = between(from, to, dir);
      length = count > 1 ? 0.95 : 0.9;
      start("turn", to);
    },
    /** Կազմը. բացվում է, հետևից գնում են առաջին թերթերը։ null՝ փակել։ */
    cover(to: Spread | null) {
      finish();
      const open = to !== null;
      const pages = to ?? now ?? ["blank", "blank"];
      leaves = [0, 1].map((i) => leaf({
        back: i === 1 ? pages[0] : FILL, t: open ? 0 : 1, delay: open ? 0.42 + i * 0.16 : i ? 0 : 0.16, dir: open ? 1 : -1,
      }));
      cover = { t: open ? 0 : 1, open };
      under = [null, pages[1]];
      start("cover", to);
    },
    grab(to: Spread, dir: number) {
      finish();
      const from = now ?? to;
      leaves = [leaf(dir > 0 ? { front: from[1], back: to[0], dir } : { front: to[1], back: from[0], t: 1, dir })];
      under = between(from, to, dir);
      want = leaves[0].t;
      start("drag", to);
    },
    drag(part: number) {
      if (mode !== "drag") return;
      const at = Math.min(1, Math.max(0, part));
      want = leaves[0].dir > 0 ? Math.min(0.985, at) : Math.max(0.015, 1 - at);
      wake();
    },
    /** Մատը բարձրացավ. շարունակում է նույն արագությամբ։ Վերադարձնում է՝ էջը փոխվե՞ց։ */
    release(push: number, speed: number, cancelled: boolean) {
      if (mode !== "drag") return false;
      const page = leaves[0];
      const part = page.dir > 0 ? page.t : 1 - page.t;
      const turned = !cancelled && ((part > 0.4 && push > -0.25) || push > 0.28);
      goal = turned === page.dir > 0 ? 1 : 0;
      page.speed = Math.max(-5, Math.min(5, speed * page.dir * 0.8));
      if (!turned) next = now;
      mode = "settle";
      wake();
      return turned;
    },
    step(dt: number) {
      if (mode === "turn" || mode === "cover") run(dt);
      else if (mode === "drag") leaves[0].t += (want - leaves[0].t) * (1 - Math.exp(-dt * 26));
      else if (mode === "settle") settle(dt);
    },
    /** Ինչ նկարել այս կադրում։ */
    state(): TurnState {
      if (!mode) return now ? { under: now, leaves: [], cover: null, shut: null } : { under: [null, null], leaves: [], cover: null, shut: [1, 1] };
      if (!cover) return { under, leaves, cover: null, shut: null };
      const t = cover.t;
      return {
        under: t > 0.002 ? under : [null, null],
        leaves: leaves.filter((page) => page.t > 0.004 || t > 0.12),
        cover: t,
        shut: [1 - smooth(0.72, 0.97, t), 1 - smooth(0, 0.06, t)],
      };
    },
  };
}

// Ինչ է անում այս ֆայլը. հաշվում է էջերի և կազմի շարժումը ժամանակի մեջ։ Կանչում է book.ts-ը։
