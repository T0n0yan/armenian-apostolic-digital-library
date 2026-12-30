// Կադրերի շարքը. լույսը, մոմերը, թերթելը։ Երբ շարժվող բան չկա, կանգնում է (մարտկոց չի ծախսում)
import { listenBlow } from "./blow";
import { createCandles } from "./candles";
import { ease, spring } from "./spring";
import type { Stage } from "./stage";
import type { createTurner } from "./turner";

type Hooks = {
  stage: Stage;
  canvas: HTMLCanvasElement;
  turner: () => ReturnType<typeof createTurner>;
  texture: (key: string | null) => WebGLTexture | null;
  still: boolean;
  closed: () => boolean;
  /** Տեսախցիկը հասավ տեղ. սեղմվող տեղերը նորից են դրվում։ */
  settled: () => void;
  /** Միկրոֆոնի վիճակը և փչելու ուժը 0..1։ */
  onMic: (on: boolean, power: number) => void;
  onOut: () => void;
};

export function createLoop({ stage, canvas, turner, texture, still, closed, settled, onMic, onOut }: Hooks, startDay: boolean) {
  let day = startDay;
  let frame = 0;
  let last = 0;
  let time = 0;
  let slow = 0;
  let ratio = Math.min(devicePixelRatio || 1, 2.2);
  let stopMic: (() => void) | null = null;
  let gone = false;
  const wake = () => { if (!gone) frame ||= requestAnimationFrame(draw); };
  const candles = createCandles(wake);
  const daylight = spring(day ? 1 : 0, 3.4);
  const darkness = spring(0, 2.2);
  const pan = spring(closed() ? 0 : 1, 3.6);
  const resize = () => stage.layout(innerWidth, innerHeight, ratio);

  function draw(now: number) {
    frame = 0;
    // Կանգնած վիճակից արթնանալիս ցատկ չլինի, իսկ դանդաղ հեռախոսում շարժումը չձգվի
    const gap = last ? now - last : 16;
    const dt = Math.min(0.06, gap / 1000);
    last = now;
    time += dt;
    const pages = turner();
    const turning = pages.busy;
    pages.step(dt);
    const burning = candles.step(time, dt, still);
    const fire = Math.max(...candles.all.map((candle) => candle.a));
    const goal = closed() ? 0 : 1;
    const moving = [daylight.to(day ? 1 : 0, dt), darkness.to(1 - Math.min(1, fire), dt), pan.to(goal, dt, still)].some(Boolean);
    stage.setPan(ease(Math.min(1, Math.max(0, pan.value))));
    const d = daylight.value;
    const state = pages.state();
    stage.draw({
      lights: {
        day: d * 0.8, moon: (1 - d) * (0.62 + darkness.value * 1.9), candles: candles.all.map((candle) => candle.light * (1 - d)), exposure: 1.1 - 0.16 * d,
      },
      left: texture(state.under[0]),
      right: texture(state.under[1]),
      leaves: state.leaves.map((leaf) => ({ t: leaf.t, front: texture(leaf.front), back: texture(leaf.back) })),
      cover: state.cover,
      shut: state.shut,
      flames: fire || burning ? candles.flames() : null,
      time,
    });
    canvas.dataset.on = "";
    // Թույլ հեռախոսում թերթելիս նկարը մի քիչ մանրանում է, որ շարժումը սահուն մնա
    if (turning) {
      slow = gap > 30 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 8 && ratio > 1.2) {
        ratio *= 0.82;
        slow = 0;
        resize();
      }
    }
    if (pan.moved && !pages.busy && pan.value === goal) {
      pan.moved = false;
      settled();
    }
    if (!document.hidden && (pages.busy || moving || burning)) wake();
    else last = 0;
  }

  const visible = () => (document.hidden ? stopMic?.() : wake());
  document.addEventListener("visibilitychange", visible);

  return {
    wake, resize, candles,
    get day() { return day; },
    setDay(next: boolean) {
      if (day === next) return;
      day = next;
      if (day) {
        stopMic?.();
        candles.snuff(null, true);
      } else candles.light();
      wake();
    },
    /** Միացնել կամ անջատել լսելը։ false՝ միկրոֆոնը չբացվեց։ */
    async toggleMic() {
      if (stopMic) {
        stopMic();
        return true;
      }
      if (!candles.lit) {
        candles.light();
        return true;
      }
      const off = () => {
        stopMic = null;
        onMic(false, 0);
      };
      try {
        const stop = await listenBlow((power, dt) => {
          onMic(true, power);
          candles.blow(power, dt);
          if (!candles.lit) {
            stopMic?.();
            onOut();
          }
        }, off);
        if (gone) stop();
        else {
          stopMic = stop;
          onMic(true, 0);
        }
        return true;
      } catch {
        off();
        return false;
      }
    },
    destroy() {
      gone = true;
      stopMic?.();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visible);
    },
  };
}

// Ինչ է անում այս ֆայլը. նկարում է ամեն կադրը և կառավարում լույսը, մոմերը, միկրոֆոնը։ Կանչում է book.ts-ը։
