// Պատարագամատույց (/patarag). տվյալները՝ app/data/patarag-book.json (scripts/build-pataragamatuyc.mjs-ով՝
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

export type Music = { file: string | null; title: string };
export type Landmark = { row: number; page: number; title: string };
export type PataragBook = {
  version: number; pages: number; requiemFrom: number;
  music: Record<string, Music>; landmarks: Landmark[]; rows: BookRow[];
};

/** Լեզու. «side»՝ կողք կողքի, միայն լայն էկրանին (հեռախոսում՝ ինչպես գրաբարը)։ */
export type TextMode = "grabar" | "ashkharhabar" | "side";
export type BookFont = "book" | "plain";
export type BookPart = "patarag" | "hogehangist";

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

/** Ժողովրդի պատասխանները ընդգծվում են։ */
export const isPeople = (who: Who) => who === "people" || who === "all";

/** Պատարագը կամ Հոգեհանգստյան կարգը (էջ 56-ից). offset՝ առաջին տողի համարը ամբողջ գրքում։ */
export function partOf(book: PataragBook, part: BookPart) {
  const start = part === "hogehangist" ? book.rows.findIndex((row) => row.page >= book.requiemFrom) : 0;
  const end = part === "hogehangist" ? book.rows.length : book.rows.findIndex((row) => row.page >= book.requiemFrom);
  const rows = book.rows.slice(start, end);
  const landmarks = book.landmarks.filter((mark) => mark.row >= start && mark.row < end);
  const music = Object.fromEntries(Object.entries(book.music).filter(([id]) => rows.some((row) => row.k === "say" && row.music === id)));
  return { offset: start, rows, landmarks, music };
}

export type BookSection = { id: string; heading: Extract<BookRow, { k: "h" }> | null; headingIndex: number; rows: Array<{ row: BookRow; index: number }> };

/** Տողերը՝ ըստ վերնագրերի (ամեն վերնագիր՝ նոր բաժին). index՝ տողի համարը ամբողջ գրքում։ */
export function sectionsOf(rows: BookRow[], part: BookPart, offset = 0): BookSection[] {
  const sections: BookSection[] = [];
  rows.forEach((row, position) => {
    const index = offset + position;
    if (row.k === "h") sections.push({ id: `${part}-${sections.length + 1}`, heading: row, headingIndex: index, rows: [] });
    else if (sections.length) sections[sections.length - 1].rows.push({ row, index });
    else sections.push({ id: `${part}-0`, heading: null, headingIndex: -1, rows: [{ row, index }] });
  });
  return sections;
}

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
export type SavedPlace = { part: BookPart; row: number; t: number };
export const isFreshPlace = (place: SavedPlace | null, part: BookPart, now: number): place is SavedPlace =>
  Boolean(place && place.part === part && now - place.t < PLACE_TTL && place.row >= 0);
