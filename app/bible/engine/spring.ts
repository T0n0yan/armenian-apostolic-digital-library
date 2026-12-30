// Սահուն շարժման երկու գործիք. արագացում-դանդաղում և զսպանակ
export const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

export const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export type Spring = { value: number; moved: boolean; to(goal: number, dt: number, jump?: boolean): boolean };

/** Հարթ մոտեցում թիրախին առանց ցատկի. to()-ն վերադարձնում է true, քանի դեռ շարժվում է։ */
export function spring(start: number, power: number): Spring {
  let speed = 0;
  const self: Spring = {
    value: start,
    moved: false,
    to(goal, dt, jump = false) {
      if (jump) {
        self.moved ||= self.value !== goal;
        self.value = goal;
        speed = 0;
        return false;
      }
      if (self.value === goal && !speed) return false;
      speed += ((goal - self.value) * power * power - 2 * power * speed) * dt;
      self.value += speed * dt;
      self.moved = true;
      if (Math.abs(goal - self.value) < 0.0015 && Math.abs(speed) < 0.01) {
        self.value = goal;
        speed = 0;
      }
      return true;
    },
  };
  return self;
}

// Ինչ է անում այս ֆայլը. շարժման բանաձևերը Աստվածաշնչի 3D գրքի համար։ Կանչում են turner.ts-ը, blow.ts-ը և book.ts-ը։
