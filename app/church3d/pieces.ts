/** Շարժվող քարերը եկեղեցու շուրջը. առանցքները՝ ինչպես scripts/church3d-ում (x՝ հարավ, y՝ արևելք, z՝ վեր, մետր)։ */
export const PIECE_KINDS = { khachkar: "Խաչքար", crowned: "Պատվանդանով", leaning: "Պարզ խաչքար", slab: "Քարե հիմք" } as const;
export type PieceKind = keyof typeof PIECE_KINDS;
export type Piece = {
  kind: PieceKind;
  x: number; y: number;
  /** Ներքևի եզրը։ */
  z: number;
  /** Ուր է նայում (աստիճան, 0՝ հարավ, 90՝ արևելք)։ */
  a: number;
  w: number; h: number;
  /** Պատվանդանի բարձրությունը (`crowned`)։ */
  foot?: number;
  /** Խորությունը (`slab`)։ */
  deep?: number;
  /** Մեջտեղը կարմիր քարից է։ */
  red?: boolean;
};
export type PieceColor = "braid" | "plate" | "red" | "relief" | "base";
export type PieceSet = { colors: Record<PieceColor, [number, number, number]>; pieces: Piece[] };

/** Մեկ եկեղեցու շուրջը՝ ամենաշատը այսքան, որ հեռախոսը չծանրանա։ */
export const MOST_PIECES = 60;
const LIMITS = { x: [-80, 80], y: [-80, 80], z: [-10, 60], a: [-360, 360], w: [0.2, 8], h: [0.1, 8], foot: [0, 4], deep: [0.1, 8] } as const;
const NEEDED = ["x", "y", "z", "a", "w", "h"] as const;

/** Ստուգում է ցանկը և թողնում միայն իմացած դաշտերը. սխալի դեպքում՝ `null`։ */
export function readPieces(value: unknown): Piece[] | null {
  if (!Array.isArray(value) || value.length > MOST_PIECES) return null;
  const out: Piece[] = [];
  for (const raw of value as Record<string, unknown>[]) {
    if (!raw || typeof raw !== "object" || !Object.hasOwn(PIECE_KINDS, String(raw.kind))) return null;
    const piece: Record<string, unknown> = { kind: raw.kind };
    for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
      const number = raw[key];
      if (number === undefined && !(NEEDED as readonly string[]).includes(key)) continue;
      const [low, high] = LIMITS[key];
      if (typeof number !== "number" || !(number >= low && number <= high)) return null;
      piece[key] = Math.round(number * 1000) / 1000;
    }
    if (raw.red === true) piece.red = true;
    out.push(piece as Piece);
  }
  return out;
}

// Ինչ է անում այս ֆայլը. շարժվող խաչքարերի տեսակները և ստուգումը. օգտագործում են pieces-*.ts-ը և app/data/church-pieces.server.ts-ը։
