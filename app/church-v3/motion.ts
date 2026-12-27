/** CSS-ի cubic-bezier-ը՝ JS-ում, որ canvas-ն ու HTML-ը նույն կորով շարժվեն։ */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let low = 0;
    let high = 1;
    for (let step = 0; step < 22; step++) {
      const mid = (low + high) / 2;
      if (at(x1, x2, mid) < x) low = mid; else high = mid;
    }
    return at(y1, y2, (low + high) / 2);
  };
}

export const EASE = {
  fade: bezier(0.3, 0, 0.4, 1),
  plane: bezier(0.4, 0, 0.3, 1),
  flip: bezier(0.6, 0, 0.18, 1),
  enter: bezier(0.16, 0.8, 0.24, 1),
};

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};

/** Նույնը, ավելի մեղմ. սկիզբն ու վերջը չեն երևում (նկարի մարող եզրերը, shaders.ts-ում՝ `soft`)։ */
export const softer = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export type Spring = { value: number; speed: number; target: number };

/** Մեկ սլայդի տեքստը. `alpha`՝ որքան է երևում, `y`՝ որքան է շեղված (px)։ */
export type Word = { index: number; way: "in" | "out"; at: number; alpha: number; y: number; end: number };
const OUT = 320;
const IN = 850;
const WAIT = 350;

export function wordAt(word: Word, now: number) {
  const t = clamp((now - word.at) / (word.way === "in" ? IN : OUT));
  const part = word.way === "in" ? 1 - (1 - t) ** 3 : t * t;
  return { alpha: mix(word.alpha, word.way === "in" ? 1 : 0, part), y: mix(word.y, word.end, part), done: t >= 1 };
}

/**
 * Տեքստը փոխվում է մեկ անգամ՝ վերջնական սլայդին. հինը բարձրանում ու մարում է, նորը հայտնվում է մի պահ անց։
 * Եթե այդ ընթացքում էլի փոխվեց, արանքի տեքստերը չեն երևում։
 */
export function changeWords(words: Word[], index: number, from: number, now: number): Word[] {
  const by = Math.sign(index - from) * (Math.abs(index - from) / 6 + 0.7) * 25;
  const seen = words.map((word) => ({ word, ...wordAt(word, now) })).filter(({ alpha }) => alpha > 0.004);
  const back = seen.find(({ word }) => word.index === index);
  return [
    ...seen.filter((item) => item !== back).map(({ word, alpha, y }): Word => (word.way === "out" ? word : { index: word.index, way: "out", at: now, alpha, y, end: -by })),
    back ? { index, way: "in", at: now, alpha: back.alpha, y: back.y, end: 0 } : { index, way: "in", at: now + WAIT, alpha: 0, y: by, end: 0 },
  ];
}

/** Զսպանակ՝ հաստատուն փոքր քայլերով. նույն շարժումն է 60 և 120 Հց էկրաններում։ */
export function stepSpring(spring: Spring, seconds: number, stiffness = 32, damping = 9.6) {
  const steps = Math.max(1, Math.ceil(seconds / (1 / 240)));
  const dt = seconds / steps;
  for (let step = 0; step < steps; step++) {
    spring.speed += (stiffness * (spring.target - spring.value) - damping * spring.speed) * dt;
    spring.value += spring.speed * dt;
  }
  if (Math.abs(spring.target - spring.value) < 0.0004 && Math.abs(spring.speed) < 0.002) {
    spring.value = spring.target;
    spring.speed = 0;
    return false;
  }
  return true;
}

// Ինչ է անում այս ֆայլը. v3-ի շարժման մաթեմատիկան (կորեր, զսպանակ), առանց բրաուզերի, թեստերով։
