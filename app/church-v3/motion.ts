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
  wipe: bezier(0.6, 0, 0.18, 1),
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

/** Զսպանակ՝ հաստատուն փոքր քայլերով. նույն շարժումն է 60 և 120 Հց էկրաններում։ */
export function stepSpring(spring: Spring, seconds: number, stiffness = 34, damping = 9.8) {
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
