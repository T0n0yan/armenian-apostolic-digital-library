// Երեք մոմի կրակը, ծուխը և հանգելը
const wave = (t: number, seed: number) =>
  Math.sin(t * 1.3 + seed) * 0.5 + Math.sin(t * 2.9 + seed * 2.3) * 0.3 + Math.sin(t * 6.1 + seed * 4.1) * 0.2;

/** Այսքան վայրկյան փչելուց հետո բոլոր մոմերը հանգում են միասին։ */
export const BLOW_SECONDS = 0.085;

export type Flame = { a: number; bend: number; smoke: number; ember: number };

type Candle = Flame & { va: number; vb: number; to: number; next: number; at: number; quiet: boolean; seed: number; light: number; tall: number };

export type Candles = ReturnType<typeof createCandles>;

export function createCandles(wake: () => void) {
  const all: Candle[] = [0, 1, 2].map((i) => ({
    a: 0, va: 0, to: 0, next: 0, at: 0, quiet: false, bend: 0, vb: 0, smoke: 0, ember: 0, seed: i * 31.7 + 3, light: 0, tall: 0,
  }));
  let wind = 0;
  let held = 0;
  const plan = (index: number | null, next: number, gap: number, quiet: boolean) => {
    (index === null ? all : [all[index]]).forEach((candle, order) => {
      candle.at = performance.now() + (index === null ? order * gap : 0);
      candle.next = next;
      candle.quiet = quiet;
    });
    wake();
  };

  return {
    all,
    /** Գոնե մեկը վառ է և չի պատրաստվում հանգել։ */
    get lit() {
      return all.some((candle) => (candle.at ? candle.next : candle.to) > 0);
    },
    light: (index: number | null = null) => plan(index, 1, 240, false),
    snuff: (index: number | null = null, quiet = false) => plan(index, 0, 60, quiet),
    /** Փչելու ուժը 0..1։ */
    blow(power: number, dt: number) {
      wind = Math.max(wind, power);
      held = power > 0.3 ? held + dt : Math.max(0, held - dt * 0.5);
      if (held > BLOW_SECONDS) {
        held = 0;
        wind = 1;
        plan(null, 0, 35, false);
      }
      wake();
    },
    /** Մեկ կադր. վերադարձնում է true, քանի դեռ նկարելու բան կա։ */
    step(time: number, dt: number, still: boolean) {
      let busy = false;
      wind *= Math.exp(-dt * 4.5);
      for (const c of all) {
        if (c.at && performance.now() >= c.at) {
          c.at = 0;
          c.to = c.next;
        }
        const was = c.a;
        const power = c.to ? 6.5 : 16;
        c.va += ((c.to - c.a) * power * power - 2 * power * c.va) * dt;
        c.a = Math.max(0, c.a + c.va * dt);
        if (Math.abs(c.to - c.a) < 0.003 && Math.abs(c.va) < 0.02) {
          c.a = c.to;
          c.va = 0;
        }
        if (!c.to && was > 0.35 && c.a <= 0.35 && !c.quiet) c.smoke = c.ember = 1;
        c.smoke *= Math.exp(-dt * (c.to ? 4 : 0.42));
        c.ember *= Math.exp(-dt * (c.to ? 9 : 0.75));
        if (c.smoke < 0.02) c.smoke = 0;
        if (c.ember < 0.02) c.ember = 0;
        const goal = (still ? 0 : wave(time, c.seed)) * 0.1 + wind * (1.5 + 0.35 * wave(time * 7, c.seed));
        c.vb += ((goal - c.bend) * 110 - 13 * c.vb) * dt;
        c.bend += c.vb * dt;
        const push = Math.min(1, wind);
        c.light = c.a * (1 + (still ? 0 : 0.045 * wave(time * 1.7, c.seed + 5))) * (1 - 0.42 * push);
        c.tall = c.a * (1 - 0.34 * push) * (1 + (still ? 0 : 0.045 * wave(time * 1.4, c.seed + 9)));
        // «Պակաս շարժում» կարգավորմամբ հավասար վառվող մոմը նոր կադր չի պահանջում
        if (c.at || c.smoke || c.ember || c.a !== c.to || (c.to && !still) || wind > 0.01) busy = true;
      }
      return busy;
    },
    flames: (): Flame[] => all.map((c) => ({ a: c.tall, bend: c.bend, smoke: c.smoke, ember: c.ember })),
  };
}

// Ինչ է անում այս ֆայլը. հաշվում է մոմերի կրակը և ծուխը ժամանակի մեջ։ Կանչում է book.ts-ը, փչելու ուժը գալիս է blow.ts-ից։
