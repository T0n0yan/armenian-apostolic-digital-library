/** Մեկ նկարի համար պետք եղած երկարությունը՝ 1 / FRICTION ≈ 435 px սքռոլ։ */
export const FRICTION = 0.0023;
/** Քանի՞ վերջին հրում ենք համեմատում նախորդ նույնքանի հետ։ */
const WINDOW = 10;
/** Այսքան մվրկ լռությունը շարժման վերջն է։ */
export const WHEEL_END = 140;

const strength = (list: number[]) => Math.abs(list.reduce((sum, value) => sum + value, 0) / list.length);

/**
 * Մատը դեռ քաշո՞ւմ է, թե՞ սա արդեն իներցիան է (trackpad-ը մատը բարձրացնելուց հետո էլ 1–2 վրկ հրումներ է ուղարկում)։
 * Իներցիան միայն թուլանում է. եթե վերջին 10 հրումը նախորդ 10-ից թույլ է, մատն արդեն վերևում է։
 */
function handReader() {
  const flows: Record<string, number[]> = { "1": [], "-1": [] };
  let times: number[] = [];
  return (force: number, now: number) => {
    times = [...times, now].slice(-WINDOW * 2);
    const key = force > 0 ? "1" : "-1";
    const flow = (flows[key] = [...flows[key], force].slice(-WINDOW * 2));
    if (flow.length < WINDOW * 2) return true;
    const dense = times.length === WINDOW * 2 && times[WINDOW * 2 - 2] + 150 > now;
    if (dense && flow[0] === flow[WINDOW * 2 - 1]) return false;
    const [before, latest] = [strength(flow.slice(0, WINDOW)), strength(flow.slice(WINDOW))];
    return before < latest * 1.1 && latest > 3;
  };
}

/**
 * Սքռոլի կանոնը (ինչպես robin-noguier.com-ում). նկարները գնում են այնքան, որքան քաշում ես։
 * `pull`՝ որքան է քաշված հիմա (1 = մեկ նկարի չափ), `land`՝ մատը բարձրացավ, այսքան նկար անցնել (null՝ դեռ քաշում է)։
 */
export function wheelPull() {
  const byHand = handReader();
  let sum = 0;
  let holding = false;
  // Սովորական մկնիկի անիվը պտտվում է չխկոցներով (հրումը միշտ 120-ի բազմապատիկ է) և իներցիա չունի
  let clicks = false;
  let lastAt = -1e9;
  const finish = () => {
    // Մկնիկի մեկ չխկոցը կարճ է (≈100 px), բայց մի նկար պիտի անցնի, այլապես էջը փչացած է թվում
    const land = Math.sign(sum) * Math.max(clicks ? 1 : 0, Math.round(Math.abs(sum)));
    sum = 0;
    holding = false;
    return { pull: 0, land: land || 0 };
  };
  return {
    push(pixels: number, force: number, now: number): { pull: number; land: number | null } {
      const click = force !== 0 && force % 120 === 0;
      clicks = click && (holding ? clicks : clicks || now - lastAt > WHEEL_END);
      lastAt = now;
      if (byHand(force, now) || clicks) {
        sum += pixels * FRICTION;
        holding = true;
        return { pull: sum, land: null };
      }
      return holding ? finish() : { pull: 0, land: null };
    },
    /** Հրումները դադարեցին։ */
    end: () => (holding ? finish() : { pull: 0, land: null }),
  };
}

// Ինչ է անում այս ֆայլը. անիվի և trackpad-ի հրումներից հասկանում է, թե որքան է քաշված և քանի նկար անցնել։
