/** Ծանր քայլերի արանքում էջին շունչ տալ, որ «Բեռնվում է»-ն պտտվի և կոճակները պատասխանեն։ */
export const pause = () => new Promise<void>((done) => setTimeout(done, 0));
export const TAU = Math.PI * 2;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const frac = (x: number) => x - Math.floor(x);

// Ինչ է անում այս ֆայլը. ընդհանուր մանր ֆունկցիաներ (քայլի դադար, սահուն անցում). օգտագործում է aghavni.ts-ը։
