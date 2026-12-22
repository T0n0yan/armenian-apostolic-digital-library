/** Որքան լռություն է պետք (մվրկ), որ հաջորդ հրումը նոր շարժում համարվի։ */
const PAUSE = 160;
/** Մինչև այսքան լռությունը կարող է լինել բրաուզերի ուշացում. այդ դեպքում թուլացող հոսքը նույն շարժումն է։ */
const LAG = 450;
/** Քայլից հետո այսքան ժամանակ նոր քայլ չկա՝ ինչ էլ գա։ */
const HOLD = 300;

/**
 * Մեկ շարժում = մեկ սլայդ, որքան էլ կտրուկ լինի։ Trackpad-ը մատը բարձրացնելուց հետո էլ 1–2 վրկ իներցիա է ուղարկում.
 * այն միայն թուլանում է։ Նոր շարժում է, երբ լռություն եղավ կամ թուլացող հոսքը նորից կտրուկ ուժեղացավ։
 * Վերադարձնում է 1, -1 կամ 0 (քայլ չկա)։
 */
export function wheelGate() {
  let steppedAt = -1e9;
  let lastAt = -1e9;
  let last = 0;
  let sum = 0;
  let same = 0;
  let level = 0; // հոսքի ուժը հիմա (հարթեցված)
  let floor = 0; // ամենաթույլը վերջին քայլից հետո
  let spent = false; // այս շարժումն արդեն տվել է իր քայլը
  return (delta: number, now: number) => {
    const gap = now - lastAt;
    // Ուշացած հրումները բրաուզերը միացնում է մեկի մեջ. ուժը հաշվում ենք ըստ ժամանակի
    const size = Math.abs(delta) / (gap < LAG ? Math.max(1, gap / 16) : 1);
    const notch = Math.abs(delta) >= 50 && Math.abs(delta) === last; // սովորական անիվի կտկտոց
    const sameFlow = gap < LAG && !notch && size <= Math.max(level, floor) * 1.4 + 6;
    if (gap > PAUSE && !(spent && sameFlow)) { sum = 0; same = 0; level = size; spent = false; }
    same = notch ? same + 1 : 0;
    level += (size - level) * 0.45;
    last = Math.abs(delta);
    lastAt = now;
    const since = now - steppedAt;
    if (since < HOLD) { floor = level; spent = true; sum = 0; return 0; }
    if (spent) {
      floor = Math.min(floor, level);
      const again = level > floor * 1.8 + 12;
      const notches = same >= 4 && since > 420; // սովորական անիվ՝ անընդհատ պտտվող, առանց իներցիայի
      if (!again && !notches) return 0;
      spent = false;
      sum = 0;
    }
    sum += delta;
    if (Math.abs(sum) < 18) return 0;
    const way = Math.sign(sum);
    steppedAt = now;
    sum = 0;
    spent = true;
    floor = level;
    return way;
  };
}

// Ինչ է անում այս ֆայլը. անիվի և trackpad-ի հրումները վերածում է քայլերի՝ մեկ շարժումը մեկ սլայդ։
