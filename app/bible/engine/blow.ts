// Միկրոֆոնով փչելու ճանաչում։ Ձայնը սարքից դուրս չի գալիս և չի պահվում։
import { smooth } from "./spring";

/** Հաճախության շերտերը (Հց). իսկական փչոցը հեռախոսի միկրոֆոնում հիմնականում ցածր դղրդոց է։ */
const BANDS = [[40, 160], [160, 500], [500, 1600], [1600, 5000]] as const;

/** Այսքան կադր (մոտ 0.25 վ) միայն լսում ենք սենյակի ձայնը. կոճակը սեղմելուց հետո մարդը դեռ չի փչում։ */
const LEARN = 10;
/** Սենյակը սրանից լուռ չենք համարում (դԲ), որ օդափոխիչի թույլ ձայնը փչոց չթվա։ */
const QUIETEST = -96;

export type BlowState = { value: number; heard: number; floor: Array<number | null> };
export const newBlowState = (): BlowState => ({ value: 0, heard: 0, floor: BANDS.map(() => null) });

/**
 * Փչելու ուժը 0..1։ Ամեն շերտում ձայնը համեմատվում է սենյակի լռության հետ, ոչ թե ֆիքսված շեմի հետ։
 * Տիրոջ որոշմամբ (2026-12-30) շատ զգայուն է. բարձր խոսքն էլ կարող է հանգցնել մոմերը։
 */
export function blowPower(spectrum: Float32Array, samples: Float32Array, rate: number, state: BlowState) {
  let sum = 0;
  for (const value of samples) sum += value * value;
  const loud = Math.sqrt(sum / samples.length);
  // Միացնելիս առաջին կադրերը դատարկ են. դրանք լռություն չեն, դրանցից չենք սովորում
  if (loud < 1e-6) return (state.value = 0);
  const step = rate / 2 / spectrum.length;
  const learning = state.heard++ < LEARN;
  const rise = BANDS.map(([from, to], band) => {
    let power = 0;
    let count = 0;
    for (let i = Math.max(1, Math.round(from / step)); i <= to / step && i < spectrum.length; i++) {
      power += 10 ** (spectrum[i] / 10);
      count++;
    }
    const level = 10 * Math.log10(power / Math.max(1, count) + 1e-13);
    if (learning) {
      state.floor[band] = Math.min(-50, Math.max(QUIETEST, level));
      return 0;
    }
    const floor = state.floor[band] ?? Math.min(level, -62);
    // Լռությունը սովորում ենք արագ, իսկ բարձրանում է դանդաղ, որ երկար փչոցը «լռություն» չդառնա
    const next = level < floor ? Math.max(QUIETEST, floor * 0.7 + level * 0.3) : Math.min(-50, floor + (level - floor > 7 ? 0.02 : 0.12 * (level - floor)));
    state.floor[band] = next;
    return level - next;
  }).sort((a, b) => b - a);
  const heard = smooth(8, 14, (rise[0] + rise[1]) / 2) * smooth(0.0006, 0.0016, loud);
  state.value = state.value * 0.35 + 0.65 * (learning ? 0 : Math.max(heard, smooth(0.03, 0.07, loud)));
  return state.value;
}

/** Միացնում է միկրոֆոնը. վերադարձնում է անջատող ֆունկցիան։ Մերժման դեպքում սխալ է տալիս։ */
export async function listenBlow(onBlow: (power: number, dt: number) => void, onEnd: () => void) {
  // AudioContext-ը բացում ենք հենց սեղմելու պահին, թե չէ iPhone-ը կարող է այն լուռ թողնել
  const audio = new AudioContext();
  void audio.resume();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (error) {
    void audio.close();
    throw error;
  }
  const analyser = audio.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.15;
  audio.createMediaStreamSource(stream).connect(analyser);
  const spectrum = new Float32Array(analyser.frequencyBinCount);
  const samples = new Float32Array(1200);
  const state = newBlowState();
  let last = performance.now();
  let on = true;
  const stop = () => {
    if (!on) return;
    on = false;
    clearInterval(timer);
    stream.getTracks().forEach((track) => track.stop());
    void audio.close();
    onEnd();
  };
  const timer = setInterval(() => {
    if (audio.state !== "running") void audio.resume();
    analyser.getFloatFrequencyData(spectrum);
    analyser.getFloatTimeDomainData(samples);
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    onBlow(blowPower(spectrum, samples, audio.sampleRate, state), dt);
  }, 25);
  stream.getTracks()[0].onended = stop;
  return stop;
}

// Ինչ է անում այս ֆայլը. լսում է փչոցը և հաշվում ուժը։ Կանչում է book.ts-ը, երբ մարդը սեղմում է «Փչել»։ Փորձերը՝ tests/bible-blow.test.ts։
