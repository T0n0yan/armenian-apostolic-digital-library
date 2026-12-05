// Պատարագամատույց (/patarag). տվյալները՝ app/data/patarag-book.json (scripts/build-pataragamatuyc.mjs-ով՝
// docs/pataragamatuyc-ի md ֆայլերից)։ Ծածուկ և չասվող տեքստը JSON-ում չկա։

export type Who = "priest" | "deacon" | "choir" | "people" | "all" | "bishop" | "label" | "cont";
export type Para = { t: string; b?: boolean; gap?: boolean } | { secret: true };
export type Side = { label: string; paras: Para[]; rebuilt?: boolean };

export type BookRow = { page: number } & (
  | { k: "h"; level: 1 | 2 | 3; g?: string; a?: string }
  | { k: "sign"; sign: string }
  | { k: "secret" }
  | { k: "explain"; a: string }
  | { k: "rubric"; g?: string[]; a?: string[] }
  | { k: "say"; who: Who; music?: string; g?: Side; a?: Side }
);

export type PataragBook = { version: number; pages: number; requiemFrom: number; rows: BookRow[] };

export type TextMode = "grabar" | "ashkharhabar" | "both";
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

/** Պատարագը կամ Հոգեհանգստյան կարգը (էջ 56-ից)։ */
export const rowsOf = (book: PataragBook, part: BookPart) =>
  book.rows.filter((row) => part === "hogehangist" ? row.page >= book.requiemFrom : row.page < book.requiemFrom);

export type BookSection = { id: string; heading: Extract<BookRow, { k: "h" }> | null; rows: BookRow[] };

/** Տողերը՝ ըստ վերնագրերի (ամեն վերնագիր՝ նոր բաժին, id՝ բովանդակության հղման համար)։ */
export function sectionsOf(rows: BookRow[], part: BookPart): BookSection[] {
  const sections: BookSection[] = [];
  for (const row of rows) {
    if (row.k === "h") sections.push({ id: `${part}-${sections.length + 1}`, heading: row, rows: [] });
    else if (sections.length) sections[sections.length - 1].rows.push(row);
    else sections.push({ id: `${part}-0`, heading: null, rows: [row] });
  }
  return sections;
}

/** Տողը ցույց տրվո՞ւմ է ընտրված լեզվով (երկու լեզվով՝ միշտ)։ */
export function visibleIn(row: BookRow, mode: TextMode) {
  if (mode === "both" || row.k === "sign" || row.k === "secret") return true;
  if (row.k === "explain") return mode === "ashkharhabar";
  return mode === "grabar" ? Boolean(row.g) : Boolean(row.a);
}

/** Վերնագիրը ընտրված լեզվով (չկա՝ մյուսը)։ */
export const headingText = (row: { g?: string; a?: string }, mode: TextMode) =>
  (mode === "ashkharhabar" ? row.a ?? row.g : row.g ?? row.a) ?? "";
