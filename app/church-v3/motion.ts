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
  enter: bezier(0.16, 0.8, 0.24, 1),
};

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};

export type Spring = { value: number; speed: number; target: number };

/** Որքան է երևում սլայդի տեքստը՝ ըստ նկարի հեռավորության։ Կեսից հետո 0 է, որ երկու տեքստ իրար վրա չլինեն։ */
export const reveal = (away: number) => 1 - smooth(0.08, 0.48, Math.abs(away));

/**
 * Մատը բաց թողեցիր. ո՞ր սլայդին կանգնել։ `heading`՝ ուր էր գնում նախորդ շարժումը (արագ-արագ քաշելիս ամեն քաշելը
 * մեկ սլայդ է, թեկուզ նախորդը դեռ չէր հասել), `grabbed`՝ որտեղ բռնեցիր, `speed`՝ սլայդ/մվրկ։
 */
export function landOn({ heading, grabbed, value, speed, last }: { heading: number; grabbed: number; value: number; speed: number; last: number }) {
  const moved = value - grabbed;
  let at = Math.round(value + Math.sign(moved) * 0.15);
  if (Math.abs(speed) > 0.0005) {
    const way = Math.sign(speed);
    if (way !== Math.sign(moved)) at = way > 0 ? Math.ceil(value) : Math.floor(value); // հետ քաշեց՝ միտքը փոխեց
    else at = way > 0 ? Math.max(heading + 1, Math.round(value)) : Math.min(heading - 1, Math.round(value));
  }
  return clamp(at, 0, last);
}

/** Զսպանակ՝ հաստատուն փոքր քայլերով. նույն շարժումն է 60 և 120 Հց էկրաններում։ */
export function stepSpring(spring: Spring, seconds: number, stiffness = 88, damping = 17.4) {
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
