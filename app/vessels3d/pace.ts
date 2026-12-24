// Երբ նկարել նոր կադր. թույլ հեռախոսում 3D-ն չի խանգարում էջը ոլորել, իսկ անշարժ առարկան ընդհանրապես չի ծախսում մարտկոց։
import type { Level } from "./quality";

export type Scene = {
  level: Level;
  /** Պտտվում է ինքնուրույն։ */
  spinning: boolean;
  /** Առարկան ունի իր շարժումը (բոց, ծուխ, կտոր)։ */
  alive: boolean;
};

/** Ձեռք տալուց հետո այսքան ժամանակ (մվ) նկարվում է ամեն կադրը. մեղմ կանգառը և կափարիչը հասցնեն ավարտվել։ */
const AWAKE = 1800;
const SCROLL_REST = 160;

export function createPace() {
  let awake = 0, scrolled = -1e9, drawn = 0;
  return {
    /** Մարդը ձեռք տվեց (կամ կոճակ սեղմեց)։ */
    wake(now: number, ms = AWAKE) { awake = Math.max(awake, now + ms); },
    scrolled(now: number) { scrolled = now; },
    /** Նկարե՞լ այս կադրը։ */
    due(now: number, { level, spinning, alive }: Scene) {
      const touched = now < awake;
      if (level < 3 && now - scrolled < SCROLL_REST) return false; // էջը ոլորվում է (նաև երբ մատը առարկայի վրայից է սկսել)
      if (!touched) {
        if (!spinning && (level === 0 || !alive)) return false; // շարժվող ոչինչ չկա
        if (level < 2 && now - drawn < 30) return false; // հանգիստ շարժումը՝ 30 կադր
      }
      drawn = now;
      return true;
    },
  };
}

// Ինչ է անում այս ֆայլը. որոշում է՝ նկարել կադրը, թե բաց թողնել (ոլորում, հանգիստ վիճակ). կանչում է viewer.ts-ը։
