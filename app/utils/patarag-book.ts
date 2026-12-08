// Պատարագամատույց (/patarag), միայն Սուրբ Պատարագը (Հոգեհանգիստը՝ ոչ). տվյալները՝ app/data/patarag-book.json (scripts/build-pataragamatuyc.mjs-ով՝
// docs/pataragamatuyc-ի md ֆայլերից), նկարներն ու նոտաները՝ public/patarag/*.webp։
// Ծածուկ և չասվող տեքստը JSON-ում չկա։

export type Who = "priest" | "deacon" | "choir" | "people" | "all" | "bishop" | "label" | "cont";
export type Para = { t: string; b?: boolean; gap?: boolean } | { secret: true };
export type Side = { label: string; paras: Para[]; rebuilt?: boolean };

export type BookRow = { page: number } & (
  | { k: "h"; level: 1 | 2 | 3; g?: string; a?: string }
  | { k: "sign"; sign: string }
  | { k: "secret" }
  | { k: "explain"; a: string }
  | { k: "image"; id: string; caption: string; file: string; w: number; h: number }
  | { k: "rubric"; g?: string[]; a?: string[] }
  | { k: "say"; who: Who; music?: string; g?: Side; a?: Side }
);

/** Նոտա. file՝ սկանը (public/patarag), abc՝ նոտագրությունը (եթե արդեն գրված է, կայքը նկարում է ինքը)։ */
export type Music = { file: string | null; title: string; abc?: string };

/**
 * Նոտաների տողերում բառերի միջև դնում է անտեսանելի տակտագիծ «[|]», որ նեղ էկրանին տողը ցանկացած բառից հետո կտրվի։
 * Կամարի «( … )» ներսում չի դնում (այլապես կամարը կկիսվեր, վերջին նոտան՝ մենակ մնար)։
 */
export function breakable(abc: string) {
  return abc.split("\n").map((line) => {
    if (/^[A-Za-z]:|^%/u.test(line)) return line;
    let depth = 0;
    let out = "";
    const tokens = line.trim().split(/\s+/u);
    tokens.forEach((token, index) => {
      const bar = /^[|:[\]]+$/u.test(token);
      const previousBar = index > 0 && /^[|:[\]]+$/u.test(tokens[index - 1]);
      if (index > 0) out += depth === 0 && !bar && !previousBar ? " [|] " : " ";
      out += token;
      for (const char of token) depth += char === "(" ? 1 : char === ")" ? -1 : 0;
    });
    return out;
  }).join("\n");
}
export type Landmark = { row: number; page: number; title: string };
export type PataragBook = {
  version: number; pages: number;
  music: Record<string, Music>; landmarks: Landmark[]; rows: BookRow[];
};

/** Լեզու. «side»՝ կողք կողքի, միայն լայն էկրանին (հեռախոսում՝ ինչպես գրաբարը)։ */
export type TextMode = "grabar" | "ashkharhabar" | "side";
export type BookFont = "book" | "plain";

/** Խոսողի անունը, երբ տողում գրված չէ (օր.՝ նոտայից վերականգնված պատասխան)։ */
export const WHO_LABEL: Record<"grabar" | "ashkharhabar", Partial<Record<Who, string>>> = {
  grabar: { priest: "Քահանայն", deacon: "Սարկաւագն", choir: "Դպիրքն", people: "Ժողովուրդն", all: "Դպիրքն եւ ժողովուրդն", bishop: "Եպիսկոպոսն" },
  ashkharhabar: { priest: "Քահանան", deacon: "Սարկավագը", choir: "Դպիրները", people: "Ժողովուրդը", all: "Դպիրները եւ ժողովուրդը", bishop: "Եպիսկոպոսը" },
};

/** Կանգնել / նստել / ծնկել (README. լեգենդը՝ մեկ անգամ, սկզբում)։ */
export const SIGNS: Record<string, string> = {
  "↑": "Կանգնել",
  "↓": "Նստել",
  "↘": "Ծնկել",
  "↘ կամ ↓": "Ծնկել կամ նստել",
};

export const SECRET_NOTE = "Քահանան ծածուկ աղոթում է";

/**
 * Նույն ձայնը շարունակվում է (օր.՝ դպիրները երգում են իրար հետևից). նախորդ ցույց տրվող տողը նույն խոսողի «say» է,
 * ուստի անունը («Դպիրքն») կրկին չի գրվում (տիրոջ որոշում, 2026-12-08)։
 */
export function sameVoice(previous: BookRow | undefined, row: BookRow) {
  if (previous?.k !== "say" || row.k !== "say") return false;
  if (row.who === "label" || row.who === "cont") return false;
  return previous.who === row.who;
}

/** Ժողովրդի պատասխանները ընդգծվում են։ */
export const isPeople = (who: Who) => who === "people" || who === "all";

export type BookSection = { id: string; heading: Extract<BookRow, { k: "h" }> | null; headingIndex: number; rows: Array<{ row: BookRow; index: number }> };

/** Տողերը՝ ըստ վերնագրերի (ամեն վերնագիր՝ նոր բաժին). index՝ տողի համարը գրքում։ */
export function sectionsOf(rows: BookRow[]): BookSection[] {
  const sections: BookSection[] = [];
  rows.forEach((row, index) => {
    if (row.k === "h") sections.push({ id: `bazhin-${sections.length + 1}`, heading: row, headingIndex: index, rows: [] });
    else if (sections.length) sections[sections.length - 1].rows.push({ row, index });
    else sections.push({ id: "bazhin-0", heading: null, headingIndex: -1, rows: [{ row, index }] });
  });
  return sections;
}

/** Կողմում կա՞ բարձրաձայն տեքստ (ոչ միայն ծածուկ)՝ սեղմելով ցույց տալու համար։ */
export const hasText = (side?: Side) => Boolean(side?.paras.some((para) => "t" in para && para.t.trim()));

/** Տողը ցույց տրվո՞ւմ է ընտրված լեզվով (նշանները, նկարները, բացատրությունները՝ միշտ)։ */
export function visibleIn(row: BookRow, mode: TextMode) {
  if (row.k === "sign" || row.k === "secret" || row.k === "image" || row.k === "explain") return true;
  if (mode === "side") return Boolean(row.g ?? row.a);
  return mode === "grabar" ? Boolean(row.g) : Boolean(row.a);
}

/** Վերնագիրը ընտրված լեզվով (չկա՝ մյուսը)։ */
export const headingText = (row: { g?: string; a?: string }, mode: TextMode) =>
  (mode === "ashkharhabar" ? row.a ?? row.g : row.g ?? row.a) ?? "";

/** Վերջին տեղը (վերաբացելիս «Շարունակել»)՝ 3 ժամ։ */
export const PLACE_TTL = 3 * 60 * 60 * 1000;
export type SavedPlace = { row: number; t: number; part?: string };
/** part՝ հին տարբերակից (երբ Հոգեհանգիստն էլ կար). այդ տեղը չի վերցվում։ */
export const isFreshPlace = (place: SavedPlace | null, now: number): place is SavedPlace =>
  Boolean(place && (place.part === undefined || place.part === "patarag") && now - place.t < PLACE_TTL && place.row >= 0);
