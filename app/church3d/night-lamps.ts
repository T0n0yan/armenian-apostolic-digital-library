import { AROUND, inside, MIDDLE, SIDES, type LampRow } from "./lamp-row";
import { JANUARY_LAMPS } from "./night-lamps-january";
import { VANK_LAMPS } from "./night-lamps-vank";

/** Ամեն եկեղեցու գիշերային լույսերը։ Մայր Տաճարը, Նարեկացին և Լուսավորիչը՝ ըստ տիրոջ նկարների և խոսքի, մյուսները՝ մեր ընտրությամբ (2026-12-26)։ */
export const NIGHT_LAMPS: Readonly<Record<string, readonly LampRow[]>> = {
  // Լուսավոր են վերևի մասերը՝ գմբեթը և զանգակատները, պատերը մնում են կիսամութ
  etchmiadzin: [
    { a: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], z: 14.5, from: 9, high: 5, power: 2.6, off: 0.5 },
    inside(0, -17, 9.2, 2.2, 5, 2.4),
    { a: [0, 180, -90], u: [-2.6, 2.6], y: -17, z: 9.1, from: 6, high: 4, power: 2.2, off: 0.4 },
    inside(0, -17, 16.4, 2.05, 2.6, 1.8),
    ...([[12.8, 0.2, 0], [-12.8, 0.2, 0], [0, 11.3, 0.45]] as const).flatMap(([x, y, up]) => [
      { ...inside(x, y, 10.4 + up, 1.3, 3, 2), a: [0, 120, 240] }, { ...inside(x, y, 14.05 + up, 1.25, 1.9, 1.7), a: [60, 180, 300] },
    ]),
    { a: [45, 135, 225, 315], z: 10.8, from: 13, high: 15, power: 1.7, open: true, lean: 1.1 }, // տանիքի լուսարձակները՝ դեպի գմբեթի վեղարը
    { a: [0, 180], u: [-7, 7], high: 7, power: 0.7 },
    { a: [90], u: [-6, 6], high: 7, power: 0.7 },
  ],
  // Լույսերը գետնի մեջ են՝ մուտքի քանդակազարդ պատի երկու կողմում և պատերի տակ
  narekatsi: [
    { a: [-90], u: [-2.1, 2.1], high: 8, power: 2.4 },
    { a: [-90], u: [-5.8, 5.8], high: 6, power: 1.6 },
    { a: [0], u: [-8, -4.6, 4.6, 8], high: 5, power: 1.6 },
    { a: [180], u: [-8, -2.7, 2.7, 8], high: 5, power: 1.6 },
    { a: [90], u: [-4.5, 0, 4.5], high: 7, power: 1.6 },
    { a: [0], u: [-2.1, 2.1], high: 5, power: 1.5 },
    inside(10.1, 0, 9.5, 1.1, 2.5, 1.8),
    { a: [0, 90, -90], x: 10.1, z: 5.6, from: 4, high: 3, power: 1.4, off: 0.5 },
  ],
  "surb-khach": [
    { a: [0, 180], u: [-8, -2.8, 2.8, 8], high: 6.5, power: 1.7 },
    { a: [-90], u: [-5, -1.9, 1.9, 5], high: 8, power: 1.8 },
    { a: [90], u: [-5.4, -2.2, 2.2, 5.4], high: 8, power: 1.8 },
    { a: [-90, 0, 180], y: -10.3, z: 12, from: 0.9, high: 2.5, power: 2, open: true, lean: 0.5 }, // խաչը
  ],
  tsitsernavank: [
    { a: [0, 180], u: [-11.8, -6, 0.9, 6, 11.8], high: 6.5, power: 1.7 },
    { a: [90, -90], u: [-4.6, 0, 4.6], high: 8.5, power: 1.8 },
    { a: SIDES, y: 9.5, z: 12.4, from: 2, high: 2, power: 1.4, off: 0.5 },
  ],
  gayane: [
    { a: [0, 180], u: [-6.5, 0, 5, 10.5], high: 7.5, power: 1.6 },
    { a: [90], u: [-6, 0, 6], high: 8, power: 1.6 },
    { a: [-90], u: [-8, -4.8, 4.8, 8], high: 5, power: 1.6 },
    { a: [-90], u: [-4.2, 0, 4.2], y: -11.5, z: 0.2, from: 0, high: 4.5, power: 1.5, open: true }, // գավթի մեջ
    { a: [-90], u: [-4.4, -1.6, 1.6, 4.4], z: 7.3, from: 20, high: 5, power: 1.5, off: 0.7 }, // գավթի տանիքին
    { a: MIDDLE, z: 15.1, from: 7, high: 4.5, power: 2.2, off: 0.6 },
  ],
  hripsime: [
    { a: [0, 180], u: [-8.5, -3, 3, 8.5], high: 7, power: 1.6 },
    { a: [90], u: [-6.6, -2.4, 2.4, 6.6], high: 7, power: 1.6 },
    { a: [-90], u: [-6.6, -2.6, 2.6, 6.6], high: 6, power: 1.6 },
    { a: MIDDLE, z: 14.2, from: 8, high: 4.5, power: 2.2, off: 0.6 },
    inside(0, -14.2, 7.8, 1.2, 3, 1.8),
  ],
  mastara: [
    { a: SIDES, u: [-1.2, 1.2], high: 7, power: 1.6 },
    { a: SIDES, u: [-5.4, 5.4], high: 7, power: 1.6 },
    { a: AROUND, z: 10.6, from: 9, high: 3.5, power: 1.9, off: 0.7 },
    inside(0, -8.35, 9.9, 0.55, 2, 1.4),
  ],
  zvartnots: [
    { a: Array.from({ length: 16 }, (_, i) => i * 22.5 + 11.25), high: 8, power: 1.8, off: 1.1 },
    { a: Array.from({ length: 12 }, (_, i) => i * 30 + 15), z: 14.9, from: 15, high: 6, power: 2.1, off: 0.8 },
    { a: MIDDLE, z: 26, from: 9, high: 6, power: 2.2, off: 0.7 },
  ],
  // Ամբողջ եկեղեցին լուսավոր է ներքևից, գմբեթների թմբուկները՝ ավելի վառ
  lusavorich: [
    { a: [-90], u: [-6.3, -2.9, 2.9, 6.3], high: 13, power: 2.1, off: 1.6 },
    { a: [-90], u: [-19.5, -14.3, 14.3, 19.5], high: 11, power: 2, off: 1.6 },
    { a: [0, 180], u: [-49, -36.5], high: 10, power: 1.9, off: 1.6 },
    { a: [0, 180, 90], u: [-13.5, -5.5, 5.5, 13.5], high: 12, power: 1.9, off: 1.6 },
    { a: MIDDLE, z: 28.3, from: 11.5, high: 7, power: 2.6, off: 0.9 },
    { a: [45, 135, 225, 315], x: 16.9, y: -36.5, z: 16.3, from: 6, high: 3.6, power: 2.2, off: 0.6 },
    { a: [45, 135, 225, 315], x: -16.9, y: -36.5, z: 16.3, from: 6, high: 3.6, power: 2.2, off: 0.6 },
    inside(0, -51.1, 13.7, 1.6, 4, 1.8),
    { a: [-90], u: [-1.2, 1.2], y: -53.6, z: 20.7, from: 1.1, high: 4, power: 3, open: true, lean: 0.4 }, // քարե խաչը
  ],
  // Լույսը չափավոր է, որ քարը գիշերն էլ սև երևա
  tegher: [
    { a: [-90], u: [-2.4, 2.4], high: 9, power: 2.3 },
    { a: [-90], u: [-6.3, 6.3], high: 8, power: 2 },
    { a: [0, 180], u: [-19.2, -15.4, -10.7], high: 7, power: 1.9 },
    { a: [0, 180], u: [-3.7, 0, 3.7], high: 8, power: 1.9 },
    { a: [90], u: [-3.9, 0, 3.9], high: 8, power: 1.9 },
    { a: MIDDLE, z: 10.9, from: 7, high: 5.5, power: 2.2, off: 0.6 },
    { a: [45, 135, 225, 315], x: 6.27, y: -18.38, z: 11.3, from: 4, high: 3.4, power: 1.9, off: 0.5 },
    { a: [45, 135, 225, 315], x: -6.27, y: -18.38, z: 11.3, from: 4, high: 3.4, power: 1.9, off: 0.5 },
    inside(0, -13.05, 11.3, 0.3, 2.2, 2.4),
  ],
  hreshtakapetats: [
    { a: Array.from({ length: 15 }, (_, i) => 101.25 + i * 22.5), high: 9, power: 1.9, off: 1.1 },
    { a: [90], u: [-1.8, 1.8], high: 9, power: 1.8, off: 1 },
    { a: Array.from({ length: 13 }, (_, i) => 123.75 + i * 22.5), z: 14.4, from: 9, high: 7, power: 2.2, off: 0.5 },
    { a: [90], u: [-1, 1], y: 8.6, z: 14.8, from: 0, high: 3, power: 1.5, open: true }, // զանգերի մոտ
  ],
  noravank: [
    { a: [90, -90], u: [-3.6, 3.6], high: 9, power: 2, off: 1.2 },
    { a: [0, 180], u: [-4, 4], high: 9, power: 2, off: 1.2 },
    { a: [90, -90], u: [-2, 2], z: 5.6, from: 8, high: 7, power: 1.7, off: 0.35 },
    { a: [0, 180], u: [-2, 2], z: 5.6, from: 7, high: 7, power: 1.7, off: 0.35 },
    inside(0, 0, 15.3, 1.5, 3, 2.4),
  ],
  "khor-virap": [
    { a: [0, 180], u: [-7.5, -2.5, 2.5, 7.5], high: 7.5, power: 1.7 },
    { a: [90], u: [-3.6, 0, 3.6], high: 8, power: 1.7 },
    { a: [-90], u: [-4.3, 4.3], high: 7, power: 1.6 },
    { a: [-45, 45, 135, 225], z: 11.4, from: 8, high: 6, power: 2.2, off: 0.4 },
    { a: [45, 135, 225, 315], x: 0, y: -12.4, z: 1, from: 1.6, high: 5, power: 1.5, open: true }, // զանգակատան կամարների տակ
    inside(0, -12.4, 9.8, 0.8, 2.4, 1.8),
  ],
  shoghakat: [
    { a: [0, 180], u: [-12, -7, -2, 3, 8, 12.5], high: 6.5, power: 1.6 },
    { a: [90], u: [-3.6, 0, 3.6], high: 7, power: 1.6 },
    { a: [-90], u: [-4.6, -2.4, 2.4, 4.6], high: 6.5, power: 1.7 },
    { a: [45, 135, 225, 315], x: 0, y: 3, z: 9.6, from: 3.4, high: 5, power: 2, off: 0.3 },
    { a: [45, 135, 225, 315], x: 0, y: -11.1, z: 0.3, from: 2.2, high: 5, power: 1.6, open: true }, // գավթի կամարի տակ
    inside(0, -11.15, 7.1, 1, 2.4, 1.8),
  ],
  sevanavank: [
    { a: [0, 90, 180, 270], u: [-2.4, 2.4], x: 7.2, y: -5.4, z: 0.1, from: 9, high: 7, power: 1.8 },
    { a: [0, 90, 180, 270], x: 7.2, y: -5.4, z: 6.9, from: 3.4, high: 4, power: 1.8, off: 0.3 },
    { a: [0, 90, 180, 270], u: [-1.9, 1.9], x: -7.6, y: 6.2, z: 0.1, from: 6.4, high: 6, power: 1.7 },
    { a: [0, 90, 180, 270], x: -7.6, y: 6.2, z: 6.3, from: 2.6, high: 3, power: 1.5, off: 0.3 },
  ],
  ...VANK_LAMPS,
  ...JANUARY_LAMPS,
  mkrtaran: [
    { a: [0], u: [-6.7, 0, 6.7], high: 5.5, power: 1.9, off: 0.8 },
    { a: [0], u: [-4.6, 4.6], x: 14.2, from: 0, high: 4.5, power: 1.7, open: true }, // սրահի մեջ
    { a: [45, 135, 315], u: [-4, 0, 4], high: 6, power: 1.7 },
    { a: [225], u: [-1.6, 1.6], high: 9, power: 1.8 },
    { a: AROUND, z: 9.6, from: 8, high: 3, power: 2, off: 0.6 },
    inside(0, 0, 15.8, 0.7, 3, 2),
  ],
};

// Ինչ է անում այս ֆայլը. ամեն եկեղեցու գիշերային լամպերի ցանկը. կարդում է night.ts-ը։
