export type Rows = number[][];
// Փարչի բերան (y-երը՝ նկարի պիքսելներով). top..neck՝ շուրթի գոտի, rim՝ եզրի բարձրությունը [կողքերում, բռնակի կողմում, ծորակում],
// spout՝ ծորակի դուրս գալը եզրին, plain՝ նկարի մաքուր (առանց գծերի) հատվածի վերևը, bead՝ գլորված եզրի շառավիղը։
export type JugLip = { top: number; neck: number; neckR: number; rim: number[]; spout: number; plain: number; bead: number };
/** Պտտման մարմին նկարի պրոֆիլից։ Ամեն կետի գույնը վերցվում է լուսանկարի համապատասխան տեղից, հետևը՝ առջևի հայելին։ */
export type Wrap = { mirror?: number[][]; front?: [number, number]; strip?: number; reps?: number; period?: number; center?: number; tile?: boolean };
export type Lathe = { tile?: string; tex: string; w: number; h: number; axis: number; parts: Rows[]; flats: number[][]; handle?: number[][]; handleThick?: number; handleTubes?: number[][][]; handleBalls?: number[][]; lip?: JugLip; wrap?: Wrap; open?: boolean; /** Բաժակի հատակը (նկարի y). ոտքի մեջ չի շարունակվում։ */ floor?: number; openParts?: number[]; hollowParts?: number[]; cutout?: boolean; mirror?: number[][]; bell?: number[]; inside?: "gold"; bottom?: string; facets?: number[]; candle?: Rows; flame?: number[]; wick?: number[]; socket?: number[]; dish?: Rows };
export type Disk = { tex: string; relief: string; standTex?: string; bellTex?: string; bells?: number[][]; w: number; h: number; axis: number; diskBottom: number; parts: Rows[] };
// Խաչվառ (տես buildBanner). box՝ կտորի կտրվածքը նկարում, pole՝ [x, r, վերև], rod՝ [y, r, ծայր0, ծայր1], cap՝ [[y, r]], rope՝ [[գլխիկ], [ձող]]։
export type Banner = { tex: string; back: string; box: number[]; pole: number[]; cap: number[][]; rope: number[][]; rod: number[]; knob: "ball" | "cap"; ball: number;
  sleeve: number[]; wood?: boolean; cross?: number[][]; crossTex?: string; crossBox?: number[]; ballTop?: number[]; tassels?: number[][] };
/** Մաղզմա. պրոֆիլը՝ [r, y] (r-ը և y-ը՝ շառավղի մասերով), վերևը՝ կենտրոնից դուրս, տակը՝ եզրից կենտրոն։ */
export type Paten = { tex: string; bottom: string; top: number[][]; under: number[][] };
/** Օրհնության խաչ. թիթեղի եզրագիծը (պիքսելներով), բռնակը՝ պտտման մարմին, thick՝ թիթեղի հաստությունը։ */
export type Cross = { tex: string; relief: string; w: number; h: number; axis: number; plateBottom: number; outline: number[][]; holes: number[][][]; parts: Rows[]; thick: number };
/** Նշխար. lift՝ ռելիեֆի բարձրությունը (լայնության մասով), եթե սովորականից տարբեր է։ */
export type Bread = { tex: string; back: string; relief: string; backRelief: string; w: number; h: number; outline: number[][]; lift?: number };
/** Առջևի այն անկյունը, որտեղ նկարը ճշգրիտ է (ռադիան)։ */
export const FRONT = (68 * Math.PI) / 180;
/** Խաչվառի փայտը կտորից այսքան ետ է։ */
export const POLE_Z = 0.11;
/** Ամբողջ իրի բարձրությունը 3D-ում (միավոր)։ */
export const HEIGHT = 2;

// Ինչ է անում այս ֆայլը. տվյալների ձևերն ու ընդհանուր չափերը (assets.json). օգտագործում են բոլոր կառուցողները։
