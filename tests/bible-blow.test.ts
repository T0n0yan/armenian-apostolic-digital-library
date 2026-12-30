import assert from "node:assert/strict";
import test from "node:test";
import { blowPower, newBlowState } from "../app/bible/engine/blow";
import { createCandles } from "../app/bible/engine/candles";

const RATE = 48000;
const BINS = 1024;

/** Արհեստական սպեկտր. սենյակի լռություն (դԲ) և ցածր դղրդոց մինչև 500 Հց, ինչպես փչոցը հեռախոսում։ */
function frame(rumble: number, loud: number) {
  const spectrum = new Float32Array(BINS).map((_, i) => (i * (RATE / 2 / BINS) < 500 ? -95 + rumble : -95) + ((i * 7) % 5) - 2);
  const samples = new Float32Array(1200).map((_, i) => loud * Math.SQRT2 * Math.sin(i / 20));
  return { spectrum, samples };
}

function listen(rumble: number, loud: number) {
  const candles = createCandles(() => undefined);
  candles.light();
  for (let i = 0; i < 40; i++) candles.step(i * 0.1, 0.1, false);
  const state = newBlowState();
  const quiet = frame(0, 0.0002);
  for (let i = 0; i < 40; i++) candles.blow(blowPower(quiet.spectrum, quiet.samples, RATE, state), 0.025);
  assert.ok(candles.lit, "լռության մեջ մոմերը պետք է վառվեն");
  const sound = frame(rumble, loud);
  let ticks = 0;
  while (candles.lit && ticks < 80) {
    candles.blow(blowPower(sound.spectrum, sound.samples, RATE, state), 0.025);
    ticks++;
  }
  return { seconds: ticks * 0.025, lit: candles.lit, left: candles.all.filter((candle) => (candle.at ? candle.next : candle.to)).length };
}

test("թույլ փչոցը հանգցնում է բոլոր մոմերը միանգամից", () => {
  const { lit, left, seconds } = listen(18, 0.003);
  assert.equal(lit, false);
  assert.equal(left, 0);
  assert.ok(seconds <= 0.4, `հանգեցին ${seconds} վայրկյանում`);
});

test("լռությունը մոմերը չի հանգցնում", () => {
  assert.equal(listen(0, 0.0002).left, 3);
});

// Ինչ է անում այս ֆայլը. ստուգում է միկրոֆոնով փչելու ճանաչումը (app/bible/engine/blow.ts) առանց իսկական միկրոֆոնի։
