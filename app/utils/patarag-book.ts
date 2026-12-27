// Պատարագամատույց (/liturgy), միայն Սուրբ Պատարագը (Հոգեհանգիստը՝ ոչ). տվյալները՝ app/data/patarag-book.json (scripts/build-pataragamatuyc.mjs-ով՝
// docs/pataragamatuyc-ի md ֆայլերից), նկարներն ու նոտաները՝ public/patarag/*.webp։
// Ծածուկ և չասվող տեքստը JSON-ում չկա։

import type { DayKey } from "./patarag-day";
export type Who = "priest" | "deacon" | "choir" | "people" | "all" | "bishop" | "label" | "cont";
export type Para = { t: string; b?: boolean; gap?: boolean } | { secret: true };
export type Side = { label: string; paras: Para[]; rebuilt?: boolean };

/**
 * Գրքի երկու տեսքը. «short»՝ սպիտակ գրքույկի պես (հիմնականը), «full»՝ ամբողջական գիրքը (կապույտը)։
 * only՝ տողը երևում է միայն այդ տեսքում. inc՝ գրքույկում ցույց է տրվում միայն [պարբերություն, բառերի քանակ]-ը «…»-ով։
 */
export type BookView = "short" | "full";
export type Incipit = [number, number];
/** Գրքույկի գրաբարը («Գրքույկ» տեսքում՝ կապույտի փոխարեն). t՝ պարբերությունները \n-ով, l՝ խոսողի անունը, w՝ խոսողը,
 *  v՝ աղոթքը փոխվում է ըստ օրվա (օր.՝ «զյարութիւնդ»). «Ամբողջ աղոթքը» կոճակ չկա, որ մարդ սխալ տեքստ չկարդա։ */
export type Booklet = { t: string; l?: string; w?: Who; v?: true };

/** check՝ կարմիրով «⚑ Ստուգել» (տերը/քահանան պետք է ստուգի)։ */
export type BookRow = { page: number; check?: boolean; day?: DayKey; only?: BookView; inc?: Incipit; bk?: Booklet } & (
  | { k: "h"; level: 1 | 2 | 3; g?: string; a?: string }
  | { k: "sign"; sign: string }
  | { k: "secret" }
  | { k: "explain"; a: string }
  /** Տեղ, որը փոխվում է ըստ օրվա (title՝ ինչն է փոխվում, a՝ բացատրություն). հաջորդող տողերը՝ օրինակ։ */
  | { k: "vary"; title: string; a: string }
  | { k: "image"; id: string; caption: string; file: string; w: number; h: number; src?: string }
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
  /** Խմբագրիչի տարբերակը, որից արտահանվել է այս JSON-ը (ռեպոյի փոփոխությունները խմբագրիչի վրա դնելու համար)։ */
  editBase?: number;
  /** Արդեն կիրառված փոփոխությունների id-ները (app/data/patarag-patches.ts)։ */
  patches?: string[];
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
  // Գրքույկում դպիրները երբեմն երկու դաս են («Դպիրք 1», «Դպիրք 2»)
  const choir = (value: BookRow) => value.k === "say" ? value.g?.label?.match(/ \d$/u)?.[0] ?? "" : "";
  return previous.who === row.who && choir(previous) === choir(row);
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

/**
 * Կարդալու տեսքում՝ միայն գլխավոր մասերը (1-ին մակարդակ) են բաժիններ և վերնագրեր (տիրոջ որոշում, 2026-12-11).
 * մանր վերնագրերը մնում են տողերի մեջ՝ որպես «Որտե՞ղ ենք»-ի անտեսանելի նշաններ։
 */
export function mainSectionsOf(rows: BookRow[]): BookSection[] {
  const sections: BookSection[] = [];
  rows.forEach((row, index) => {
    if (row.k === "h" && row.level === 1) sections.push({ id: `bazhin-${sections.length + 1}`, heading: row, headingIndex: index, rows: [] });
    else if (sections.length) sections[sections.length - 1].rows.push({ row, index });
    else sections.push({ id: "bazhin-0", heading: null, headingIndex: -1, rows: [{ row, index }] });
  });
  return sections;
}

export type Moment = { row: number; title: string };
export type MomentGroup = { row: number; title: Extract<BookRow, { k: "h" }>; moments: Moment[] };

/**
 * «Որտե՞ղ ենք». գլխավոր մասերը և նրանց պահերը (մանր վերնագրերը և վարագույրի պահերը), ժամանակագրական.
 * նույն տողի կամ նույն անվան կրկնությունը՝ մեկ անգամ (պահի անունը՝ աշխարհաբար)։
 */
export function momentGroups(rows: BookRow[], landmarks: Landmark[]): MomentGroup[] {
  const groups: MomentGroup[] = [];
  const marks = new Map(landmarks.map((mark) => [mark.row, mark.title]));
  const key = (title: string) => title.replace(/[«»()՝.,\s]/gu, "").toLocaleLowerCase("hy");
  const add = (row: number, title: string) => {
    const group = groups.at(-1);
    if (!group || row === group.row) return;
    const last = group.moments.at(-1);
    if (last && (last.row === row || key(last.title) === key(title))) return;
    group.moments.push({ row, title });
  };
  rows.forEach((row, index) => {
    if (row.only === "full") return;
    if (row.k === "h" && row.level === 1) { groups.push({ row: index, title: row, moments: [] }); return; }
    const mark = marks.get(index);
    if (mark) add(index, mark);
    else if (row.k === "h") add(index, row.a ?? row.g ?? "");
  });
  // Վարագույրի պահերը, որոնց տողը թաքնված է (գրքույկում չկա)՝ հաջորդ երևացող տողի վրա
  for (const mark of landmarks) {
    if (rows[mark.row]?.only !== "full") continue;
    const next = rows.findIndex((row, index) => index > mark.row && row.only !== "full");
    const group = [...groups].reverse().find((item) => item.row <= next);
    if (next < 0 || !group || group.moments.some((moment) => moment.row === next || key(moment.title) === key(mark.title))) continue;
    group.moments.push({ row: next, title: mark.title });
    group.moments.sort((a, b) => a.row - b.row);
  }
  return groups;
}

/** Կողմում կա՞ բարձրաձայն տեքստ (ոչ միայն ծածուկ)՝ սեղմելով ցույց տալու համար։ */
export const hasText = (side?: Side) => Boolean(side?.paras.some((para) => "t" in para && para.t.trim()));

/** Տողը ցույց տրվո՞ւմ է ընտրված լեզվով և տեսքով (նշանները, նկարները, բացատրությունները՝ միշտ)։ */
export function visibleIn(row: BookRow, mode: TextMode, view: BookView = "full") {
  if (row.only && row.only !== view) return false;
  if (row.k === "sign" || row.k === "secret" || row.k === "image" || row.k === "explain" || row.k === "vary") return true;
  if (mode === "side") return Boolean(row.g ?? row.a);
  return mode === "grabar" ? Boolean(row.g) : Boolean(row.a);
}

/** Գրքույկի տեսքում՝ միայն սկիզբը «…»-ով (ինչպես սպիտակ գրքույկում)։ Ամբողջը արդեն կարճ է՝ առանց «…»-ի։ */
export function incipitParas(side: Side, inc: Incipit): { paras: Para[]; cut: boolean } {
  const para = side.paras[inc[0]];
  if (!para || "secret" in para) return { paras: side.paras, cut: false };
  const words = para.t.split(/\s+/u).filter(Boolean);
  const more = side.paras.some((other, index) => index !== inc[0] && "t" in other && other.t.trim());
  if (words.length <= inc[1]) return { paras: [{ ...para, gap: false, ...(more ? { t: `${para.t} …` } : {}) }], cut: more };
  return { paras: [{ ...para, gap: false, t: `${words.slice(0, inc[1]).join(" ").replace(/[,·:.]$/u, "")} …` }], cut: true };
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

/** Նկարի հասցեն. խմբագրիչով վերբեռնվածը՝ src (R2), գրքինը՝ public/patarag։ */
export const imageSrc = (row: { file: string; src?: string }) => row.src ?? `/patarag/${row.file}.webp`;

const json = (value: unknown) => JSON.stringify(value ?? "");
/** «Որտե՞ղ ենք»-ի պահերը տողերից (նույն կանոնները, ինչ scripts/build-pataragamatuyc.mjs-ում)։ Խմբագրիչը նորից է հաշվում ամեն պահպանման ժամանակ։ */
export function computeLandmarks(rows: BookRow[]): Landmark[] {
  const marks: Landmark[] = [];
  const add = (row: number, title: string) => { if (!marks.some((mark) => mark.row === row)) marks.push({ row, page: rows[row].page, title }); };
  if (rows.length) add(0, "Զգեստավորում");
  rows.forEach((row, index) => {
    if (row.k === "h" && row.g === "Աղօթք Տէրունական" && row.page <= 4) add(index, "Սկիզբ՝ «Հայր մեր»");
    else if (row.k === "say" && row.music === "004") add(index, "«Խորհուրդ խորին»");
    else if (row.k === "rubric" && json(row.g).includes("զԱւետարանն Ճաշու")) add(index, "Ավետարանի ընթերցում");
    else if (row.k === "h" && row.g === "Հանգանակ Հաւատոյ") add(index, "«Հավատամք» (Հանգանակ)");
    else if (row.k === "h" && row.g === "Երգ Սրովբէական") add(index, "«Սուրբ, Սուրբ, Սուրբ»");
    else if (row.k === "h" && row.g === "Աղօթք Տէրունական") add(index, "«Հայր մեր»");
    else if (row.k === "h" && row.g === "Սուրբ Հաղորդութիւն") add(index, "Սուրբ Հաղորդություն");
    else if (row.k === "h" && row.g === "Արձակման Աւետարան") add(index, "Արձակման Ավետարան");
    else if (row.k === "rubric" && json(row.g).includes("զվարագոյր")) add(index, /[Բբ]աց/u.test(json(row.a)) ? "Վարագույրը բացվում է" : "Վարագույրը փակվում է");
  });
  return marks;
}

/** Գրքույկի դպիրների դասերի անունները (խոսողի անուն են, ոչ թե ցուցում)։ */
export const BOOKLET_SPEAKERS = ["Դպիր", "Դպիրք 1", "Դպիրք 2", "Դպիրներ 1", "Դպիրներ 2"];

/** «Գրքույկ» տեսքում տողի գրաբարը գրքույկից է (bk)։ Աղոթքի սկիզբը (inc) գրքույկն ինքն է գրում «…»-ով.
 *  cut՝ կա «Ամբողջ աղոթքը» կոճակ (բացելիս՝ կապույտ գրքի ամբողջ տեքստը)։ */
export function bookletRow(row: BookRow, view: BookView, whole: boolean): { row: BookRow; cut: boolean } {
  if (view !== "short" || row.k !== "say" || !row.bk || (whole && row.inc)) return { row, cut: false };
  const { t, l, w } = row.bk;
  const who = w ?? row.who;
  const label = l ?? (w ? WHO_LABEL.grabar[w] ?? "" : row.g?.label ?? "");
  const g: Side = { label, paras: t.split("\n").map((line) => ({ t: line })) };
  const a = row.a && row.inc ? { ...row.a, paras: incipitParas(row.a, row.inc).paras } : row.a;
  const next: BookRow = { ...row, who, g, a };
  delete next.inc;
  return { row: next, cut: Boolean(row.inc) && !row.bk.v };
}

// Ինչ է անում այս ֆայլը. Պատարագամատույցի գրքի տիպերը և օգնականները (բաժիններ, նշաններ, նկարներ). կանչում են /liturgy էջը, որոնումը և թեստերը։
