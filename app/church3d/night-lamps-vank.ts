import { AROUND, inside, type LampRow } from "./lamp-row";

/** Վանքերի գիշերային լույսերը (երևում են իրենց սրբավայրի էջում)՝ գետնից պատերին և տանիքից թմբուկին։ */
export const VANK_LAMPS: Readonly<Record<string, readonly LampRow[]>> = {
  tatevi: [
    { a: [180], u: [-10, -5.5, 0, 5.5, 9], high: 10, power: 2 },
    { a: [0], u: [-8.3, -3.3, 4.5, 10.5], high: 8, power: 1.8 },
    { a: [90], u: [-5.5, 0, 5.5], high: 10, power: 2 },
    { a: [-90], u: [-5.8, -3.4, 3.4, 5.8], high: 9, power: 1.9 },
    { a: AROUND, z: 15.6, from: 3.9, high: 7, power: 2.2, off: 0.3 },
    { a: [45, 135, 225, 315], y: -14.3, z: 0.4, from: 1.9, high: 7, power: 1.8, open: true }, // զանգակատան կամարների տակ
    { a: [0, 90, 180, 270], x: 15.5, y: -7.5, z: 0.8, from: 2, high: 8, power: 1.4, open: true, lean: 0.3 }, // Գավազան սյունը
  ],
  geghard: [
    { a: [0], u: [-17, -12.4, -8, -3, 3], high: 9, power: 1.9 },
    { a: [90], u: [-5.6, 0, 5.6], high: 9.5, power: 2 },
    { a: [90], u: [9.5, 12.4], high: 7, power: 1.5 },
    { a: [-90], u: [-5, 0, 5], high: 7, power: 1.7 },
    { a: AROUND, z: 12.6, from: 3.7, high: 6.5, power: 2, off: 0.3 },
    inside(0, -12.4, 8.8, 0.7, 2, 1.5),
  ],
  haghpat: [
    { a: [-90], u: [-8, -3.2, 3.2, 7], high: 8, power: 2 },
    { a: [0], u: [-18, -12, -3.5, 3.5], high: 10, power: 1.9 },
    { a: [180], u: [-3.5, 3.5, 13, 19], high: 9, power: 1.9 },
    { a: [90], u: [-4, 0, 4], high: 9, power: 1.9 },
    { a: [-74.4, 15.6, 105.6], u: [-2.2, 2.2], x: 12.4, y: -20, high: 7, power: 1.8 }, // Սուրբ Գրիգորը՝ իր թեքությամբ
    { a: AROUND, z: 13.8, from: 5, high: 6, power: 2.2, off: 0.3 },
  ],
  haghartsin: [
    { a: [-90], u: [-5.5, -2.2, 2.2, 5.5], high: 7, power: 1.9 },
    { a: [-90], u: [-4.5, -1.8, 1.8, 4.5], x: 18.55, y: -13.2, high: 6, power: 1.9 },
    { a: [0], u: [-16, -11, -3, 3], high: 8, power: 1.9 },
    { a: [180], u: [-3, 3, 11, 16], high: 8, power: 1.8 },
    { a: [90], u: [-3.5, 0, 3.5], high: 9, power: 1.9 },
    { a: AROUND, z: 12.4, from: 4.6, high: 6.5, power: 2.2, off: 0.3 },
    { a: [45, 135, 225, 315], x: 19.05, y: -2.4, z: 7.3, from: 2.5, high: 3.6, power: 1.7, off: 0.3 },
  ],
  goshavank: [
    { a: [-90], u: [-5.6, -2.2, 2.2, 5.6], high: 7, power: 1.9 },
    { a: [-90], u: [-1.8, 1.8], x: 10.85, y: -15.5, high: 7, power: 2 },
    { a: [0], u: [-2.6, 0, 2.6], x: 10.85, y: -15.5, high: 6, power: 1.9 },
    { a: [0, 90], u: [-3, 3], x: 12.6, y: 3.4, high: 7, power: 1.8 },
    { a: [-90], u: [-2.6, 2.6], x: 12.6, y: 3.4, from: 8.4, high: 7, power: 1.8 },
    { a: [180, 90, -90], u: [-3.4, 3.4], x: -14.5, y: -10.8, high: 11, power: 1.9 },
    { a: [90, 180], u: [-3, 3], high: 8, power: 1.8 },
    { a: AROUND, z: 10, from: 4.1, high: 5.5, power: 2.2, off: 0.3 },
    { a: [45, 135, 225, 315], x: 12.6, y: 3.4, z: 7, from: 2.6, high: 3, power: 1.6, off: 0.3 },
  ],
  saghmosavank: [
    { a: [-90], u: [-5.5, -2.4, 2.4, 5.5], high: 9, power: 2 },
    { a: [0], u: [-11, -6, -2.6, 2.6], high: 10, power: 1.9 },
    { a: [180], u: [-2.6, 2.6, 9, 14, 18], high: 10, power: 1.9 },
    { a: [90], u: [-3, 0, 3], high: 10, power: 2 },
    { a: AROUND, z: 13, from: 4.4, high: 6.5, power: 2.2, off: 0.3 },
    { a: [0, 120, 240], x: -1.4, y: -13.65, z: 12.2, from: 0.5, high: 2, power: 1.5, open: true },
  ],
  hovhannavank: [
    { a: [-90], u: [-7.5, -2.5, 2.5, 7.5], high: 9, power: 2 },
    { a: [0], u: [-26, -21, -14, -7, -2.2, 2.2, 7.5], high: 12, power: 2 },
    { a: [180], u: [-7, 0, 7, 20], high: 11, power: 1.8 },
    { a: [90], u: [-7, -2.2, 2.2, 7], high: 12, power: 2 },
    { a: AROUND, z: 19.2, from: 6.3, high: 7, power: 2.3, off: 0.3 },
    inside(0, -19.9, 11, 2, 3, 2),
  ],
};

// Ինչ է անում այս ֆայլը. վանքերի գիշերային լամպերի ցանկը. կարդում է night-lamps.ts-ը։
