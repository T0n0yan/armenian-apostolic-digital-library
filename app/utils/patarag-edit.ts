// Պատարագամատույցի խմբագրիչ (staging). տողերի տեսակները, տեքստ ↔ պարբերություններ, ստուգում։
import type { Booklet, BookRow, Music, Para, PataragBook, Side, Who } from "./patarag-book";
import { SIGNS } from "./patarag-book";
import { isDayKey } from "./patarag-day";

export type RowKind = BookRow["k"];

/** Տողի տեսակները (ավելացնելու ընտրացանկում)։ */
export const KIND_LABEL: Record<RowKind, string> = {
  say: "Խոսք / աղոթք / երգ",
  rubric: "Ցուցում (ինչ է կատարվում)",
  explain: "Բացատրություն («Ի՞նչ է կատարվում»)",
  h: "Վերնագիր",
  sign: "Նշան (կանգնել, նստել…)",
  image: "Նկար",
  secret: "Ծածուկ աղոթքի նշում",
  vary: "Փոխվում է ըստ օրվա (նշում)",
};

export const WHO_CHOICES: Array<[Who, string]> = [
  ["priest", "Քահանա"], ["deacon", "Սարկավագ"], ["choir", "Դպիրներ"], ["people", "Ժողովուրդ"],
  ["all", "Դպիրներ և ժողովուրդ"], ["bishop", "Եպիսկոպոս"], ["cont", "Նույն խոսողը շարունակում է (առանց անվան)"],
  ["label", "Միայն ցուցում (առանց խոսողի)"],
];

/**
 * Պարբերությունները՝ տեքստի դաշտի համար. ամեն տող՝ պարբերություն, **…**՝ թավ (երգվող/բարձրաձայն),
 * դատարկ տող՝ բացատ հաջորդից առաջ, [[ծածուկ]]՝ ծածուկ աղոթքի նշում։
 */
export function parasToText(paras: Para[]) {
  return paras.map((para) => "secret" in para ? "[[ծածուկ]]" : `${para.gap ? "\n" : ""}${para.b ? `**${para.t}**` : para.t}`).join("\n");
}

export function textToParas(text: string): Para[] {
  const paras: Para[] = [];
  let gap = false;
  for (const raw of text.replace(/\r/gu, "").split("\n")) {
    const line = raw.trim();
    if (!line) { gap = true; continue; }
    if (line === "[[ծածուկ]]") { paras.push({ secret: true }); gap = false; continue; }
    const bold = /^\*\*(.+)\*\*$/u.exec(line);
    paras.push({ t: bold ? bold[1].trim() : line, ...(bold ? { b: true } : {}), ...(gap ? { gap: true } : {}) });
    gap = false;
  }
  return paras;
}

export const linesToText = (lines?: string[]) => (lines ?? []).join("\n");
export const textToLines = (text: string) => text.replace(/\r/gu, "").split("\n").map((line) => line.trim()).filter(Boolean);

/** Նոր դատարկ տող՝ տրված տեսակի (page՝ հարևան տողից)։ */
export function newRow(kind: RowKind, page: number): BookRow {
  switch (kind) {
    case "say": return { k: "say", page, who: "choir", g: { label: "", paras: [] }, a: { label: "", paras: [] } };
    case "rubric": return { k: "rubric", page, g: [], a: [] };
    case "explain": return { k: "explain", page, a: "" };
    case "h": return { k: "h", page, level: 2, g: "", a: "" };
    case "sign": return { k: "sign", page, sign: "↑" };
    case "image": return { k: "image", page, id: "", caption: "", file: "", w: 0, h: 0 };
    case "secret": return { k: "secret", page };
    case "vary": return { k: "vary", page, title: "", a: "" };
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown, max = 20_000): value is string => typeof value === "string" && value.length <= max;
const WHO = new Set<string>(["priest", "deacon", "choir", "people", "all", "bishop", "label", "cont"]);

function checkSide(value: unknown): Side | undefined {
  if (value === undefined) return undefined;
  if (!isObject(value) || !isText(value.label, 300) || !Array.isArray(value.paras)) throw new Error("Սխալ տեքստ");
  const paras = value.paras.map((para): Para => {
    if (isObject(para) && para.secret === true) return { secret: true };
    if (!isObject(para) || !isText(para.t)) throw new Error("Սխալ պարբերություն");
    return { t: para.t, ...(para.b === true ? { b: true } : {}), ...(para.gap === true ? { gap: true } : {}) };
  });
  return { label: value.label, paras, ...(value.rebuilt === true ? { rebuilt: true } : {}) };
}

const optionalText = (value: unknown, max?: number) => value === undefined ? undefined : isText(value, max) ? value : (() => { throw new Error("Սխալ տեքստ"); })();
const lines = (value: unknown) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.every((line) => isText(line))) throw new Error("Սխալ ցուցում");
  return value as string[];
};

const WHO_KEYS = ["priest", "deacon", "choir", "people", "all", "bishop", "label", "cont"];
/** Գրքույկի գրաբարը (տե՛ս Booklet)։ */
const booklet = (value: unknown): Booklet | undefined => {
  if (!isObject(value) || !isText(value.t, 20_000)) return undefined;
  return { t: value.t, ...(isText(value.l, 300) ? { l: value.l } : {}),
    ...(typeof value.w === "string" && WHO_KEYS.includes(value.w) ? { w: value.w as Who } : {}) };
};

const isIncipit = (value: unknown): value is [number, number] =>
  Array.isArray(value) && value.length === 2 && value.every((item) => Number.isInteger(item) && item >= 0 && item < 1000);

/** Ստուգում է խմբագրիչից եկած գիրքը (միայն ծանոթ դաշտերը, առանց ավելորդի)։ */
export function checkBook(input: unknown): PataragBook {
  if (!isObject(input) || !Array.isArray(input.rows) || !isObject(input.music)) throw new Error("Սխալ գիրք");
  if (input.rows.length > 5000) throw new Error("Շատ տողեր");
  const rows = input.rows.map((value): BookRow => {
    if (!isObject(value) || typeof value.page !== "number" || !Number.isFinite(value.page)) throw new Error("Սխալ տող");
    const row = checkRow(value as Record<string, unknown> & { page: number });
    const marked: BookRow = { ...row, ...(value.check === true ? { check: true } : {}),
      ...(value.only === "short" || value.only === "full" ? { only: value.only } : {}),
      ...(isIncipit(value.inc) ? { inc: [value.inc[0], value.inc[1]] as [number, number] } : {}),
      ...(booklet(value.bk) ? { bk: booklet(value.bk) } : {}) };
    return isDayKey(value.day) ? { ...marked, day: value.day } : marked;
  });
  const patches = Array.isArray(input.patches) && input.patches.every((id) => isText(id, 100)) ? input.patches as string[] : undefined;
  const music: Record<string, Music> = {};
  for (const [id, value] of Object.entries(input.music)) {
    if (!/^[\w-]{1,60}$/u.test(id) || !isObject(value) || !isText(value.title, 300)) throw new Error("Սխալ նոտա");
    const abc = optionalText(value.abc, 20_000);
    music[id] = { file: null, title: value.title, ...(abc ? { abc } : {}) };
  }
  return { version: typeof input.version === "number" ? input.version : 2, pages: typeof input.pages === "number" ? input.pages : 0, music, landmarks: [], rows, ...(patches ? { patches } : {}) };
}

function checkRow(value: Record<string, unknown> & { page: number }): BookRow {
    const page = Math.max(0, Math.round(value.page));
    switch (value.k) {
      case "h": {
        const level = value.level === 1 || value.level === 3 ? value.level : 2;
        return { k: "h", page, level, ...(value.g !== undefined ? { g: optionalText(value.g, 500) } : {}), ...(value.a !== undefined ? { a: optionalText(value.a, 500) } : {}) };
      }
      case "sign": if (!isText(value.sign, 20) || !(value.sign in SIGNS)) throw new Error("Սխալ նշան"); return { k: "sign", page, sign: value.sign };
      case "secret": return { k: "secret", page };
      case "explain": if (!isText(value.a)) throw new Error("Սխալ բացատրություն"); return { k: "explain", page, a: value.a };
      case "vary": if (!isText(value.title, 300) || !isText(value.a)) throw new Error("Սխալ նշում"); return { k: "vary", page, title: value.title, a: value.a };
      case "image": {
        if (!isText(value.id, 100) || !isText(value.caption, 500) || !isText(value.file, 200) || typeof value.w !== "number" || typeof value.h !== "number") throw new Error("Սխալ նկար");
        const src = optionalText(value.src, 300);
        if (src !== undefined && !/^\/patarag-media\/[a-z0-9.-]+$/u.test(src)) throw new Error("Սխալ նկարի հասցե");
        return { k: "image", page, id: value.id, caption: value.caption, file: value.file, w: value.w, h: value.h, ...(src ? { src } : {}) };
      }
      case "rubric": return { k: "rubric", page, ...(value.g !== undefined ? { g: lines(value.g) } : {}), ...(value.a !== undefined ? { a: lines(value.a) } : {}) };
      case "say": {
        if (!isText(value.who, 20) || !WHO.has(value.who)) throw new Error("Սխալ խոսող");
        const music = optionalText(value.music, 100);
        const g = checkSide(value.g);
        const a = checkSide(value.a);
        return { k: "say", page, who: value.who as Who, ...(music ? { music } : {}), ...(g ? { g } : {}), ...(a ? { a } : {}) };
      }
      default: throw new Error("Անհայտ տողի տեսակ");
    }
}

/** Տողի կարճ նկարագիրը (պատմության և հաստատման համար)։ */
export function rowSummary(row: BookRow) {
  const first = row.k === "say" ? (row.g ?? row.a)?.paras.find((para) => "t" in para) : null;
  const value = first && "t" in first ? first.t
    : row.k === "h" ? row.g ?? row.a ?? ""
    : row.k === "rubric" ? (row.g ?? row.a ?? [])[0] ?? ""
    : row.k === "explain" ? row.a
    : row.k === "vary" ? `փոխվում է. ${row.title}`
    : row.k === "sign" ? `նշան ${row.sign}`
    : row.k === "image" ? `նկար. ${row.caption}`
    : "ծածուկի նշում";
  return value.length > 70 ? `${value.slice(0, 70)}…` : value;
}

export type Change = { kind: "added" | "removed" | "changed"; text: string; before?: string };

/** Ինչ է փոխվել երկու տարբերակների միջև (տող առ տող, LCS)։ */
export function diffRows(before: BookRow[], after: BookRow[]): Change[] {
  const a = before.map((row) => JSON.stringify(row));
  const b = after.map((row) => JSON.stringify(row));
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) {
    table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  }
  const raw: Array<{ kind: "added" | "removed"; row: BookRow }> = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { i += 1; j += 1; }
    else if (i < a.length && (j === b.length || table[i + 1][j] >= table[i][j + 1])) raw.push({ kind: "removed", row: before[i++] });
    else raw.push({ kind: "added", row: after[j++] });
  }
  // «Հանվեց» + «Ավելացավ» նույն տեսակի տողի համար՝ «Փոխվեց»
  const changes: Change[] = [];
  for (let k = 0; k < raw.length; k += 1) {
    const next = raw[k + 1];
    if (raw[k].kind === "removed" && next?.kind === "added" && next.row.k === raw[k].row.k) {
      changes.push({ kind: "changed", before: rowSummary(raw[k].row), text: rowSummary(next.row) });
      k += 1;
    } else changes.push({ kind: raw[k].kind, text: rowSummary(raw[k].row) });
  }
  return changes;
}

/**
 * Չեղարկում է մեկ պահպանման փոփոխությունը (before → after) ընթացիկ գրքում՝ առանց հետագա փոփոխությունները կորցնելու.
 * ջնջված տողը վերադառնում է իր տեղը (նախորդ տողից հետո), ավելացվածը հանվում է, փոխվածը՝ հետ փոխվում։
 * at՝ առաջին փոխված տողը (էջը այնտեղ է բերվում)։
 */
export function undoChange(before: BookRow[], after: BookRow[], current: BookRow[]): { rows: BookRow[]; at: number | null } {
  const key = (row: BookRow) => JSON.stringify(row);
  const a = before.map(key);
  const b = after.map(key);
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) {
    table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  }
  const ops: Array<{ kind: "added" | "removed"; i: number; j: number }> = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && a[i] === b[j]) { i += 1; j += 1; }
    else if (i < a.length && (j === b.length || table[i + 1][j] >= table[i][j + 1])) ops.push({ kind: "removed", i: i++, j });
    else ops.push({ kind: "added", i, j: j++ });
  }
  const rows = [...current];
  const keys = () => rows.map(key);
  /** Նույն տողը ընթացիկ գրքում՝ սպասվող տեղին ամենամոտը (կրկնվող տողերի համար, օր.՝ «Տէր ողորմեա»)։ */
  const near = (wanted: string, place: number) => {
    let best = -1;
    keys().forEach((value, index) => { if (value === wanted && (best < 0 || Math.abs(index - place) < Math.abs(best - place))) best = index; });
    return best;
  };
  let at: number | null = null;
  const mark = (index: number) => { at = at === null ? index : Math.min(at, index); };
  for (let k = 0; k < ops.length; k += 1) {
    const op = ops[k];
    const next = ops[k + 1];
    if (op.kind === "removed" && next?.kind === "added" && before[op.i].k === after[next.j].k) {
      // Փոխված տող. հետ փոխել
      const found = near(b[next.j], next.j);
      if (found >= 0) { rows[found] = before[op.i]; mark(found); }
      k += 1;
    } else if (op.kind === "added") {
      const found = near(b[op.j], op.j);
      if (found >= 0) { rows.splice(found, 1); mark(Math.max(0, found - 1)); }
    } else {
      // Ջնջված տող. դնել նախորդ տողից հետո (կամ հաջորդից առաջ)
      const previous = op.i > 0 ? near(a[op.i - 1], op.i - 1) : -1;
      const following = previous < 0 && op.i + 1 < a.length ? near(a[op.i + 1], op.i) : -1;
      const place = previous >= 0 ? previous + 1 : following >= 0 ? following : Math.min(op.i, rows.length);
      rows.splice(place, 0, before[op.i]);
      mark(place);
    }
  }
  return { rows, at };
}

// Ինչ է անում այս ֆայլը. ստուգում է Պատարագամատույցի խմբագրիչից եկած տվյալները և գտնում տարբերությունները. կանչում են patarag-book.server.ts-ը և խմբագրիչը։
