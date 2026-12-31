// Եկեղեցու նկարագրությունը՝ մասերի ցուցակ։ Առանցքներ (մետր)՝ x՝ հարավ (+), y՝ վեր, z՝ արևմուտք (+), ինչպես կայքի մոդելներում։
export type V3 = [number, number, number];
export type P2 = [number, number];
export type Space = "out" | "in";

export type Part = {
  id: string;
  type: string;
  space: Space;
  /** Ներքևի մեջտեղը։ */
  at: V3;
  /** Պտույտը (աստիճան)։ */
  rot: number;
  /** Լայնություն, բարձրություն, խորություն (մետր)։ */
  size: V3;
  look: string;
  /** Երկրորդ գույնը՝ շրջանակ, ճակտոնի պատ։ */
  look2?: string;
  /** Ում վրա է նստած. նրա հետ շարժվում է։ */
  on?: string;
  /** Նիստերի, սյուների կամ աստիճանների թիվը։ */
  count?: number;
  /** Ձեռքով գծված պատի անկյունները (մեջտեղի համեմատ)։ */
  points?: P2[];
  image?: string;
};

/** Սկանի տեղը. `scale`՝ իրական չափի բերելը, `turn`՝ պտույտը, `tilt`՝ ուղղված թեքությունը (քվատերնիոն), `cut`՝ քանի մետրից հեռու թաքցնել։ */
export type Scan = { file: string; at: V3; scale: number; turn: number; tilt: [number, number, number, number]; cut: number; clear: number; measured?: boolean };
export type Project = { id: string; rev: number; name: string; parts: Part[]; scans: Partial<Record<Space, Scan>> };
export type Media = { space: Space; name: string; kind: "video" | "photo"; size: number };
export type Job = { id?: string; other?: boolean; busy?: boolean; space?: Space; stage?: "frames" | "build" | "pack" | "done" | "error"; part?: number; photos?: number; since?: number; error?: string; ready?: Ready[] };
/** Պատրաստ սկանը, որ էջը դեռ չի վերցրել։ */
export type Ready = { space: Space; file: string; faces: number; photos: number; used: number; /** Որն է վերևը (տեսախցիկի ճանապարհից)։ */ up: V3 | null; gap: number };

// Ինչ է անում այս ֆայլը. տվյալների տեսակները. կարդում են արհեստանոցի բոլոր ֆայլերը։
