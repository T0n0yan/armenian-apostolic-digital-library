// Պատարագամատույցի խմբագրիչ (staging). տողերի տեսակները, տեքստ ↔ պարբերություններ, ստուգում։
import type { BookRow, Music, Para, PataragBook, Side, Who } from "./patarag-book";
import { SIGNS } from "./patarag-book";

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

/** Ստուգում է խմբագրիչից եկած գիրքը (միայն ծանոթ դաշտերը, առանց ավելորդի)։ */
export function checkBook(input: unknown): PataragBook {
  if (!isObject(input) || !Array.isArray(input.rows) || !isObject(input.music)) throw new Error("Սխալ գիրք");
  if (input.rows.length > 5000) throw new Error("Շատ տողեր");
  const rows = input.rows.map((value): BookRow => {
    if (!isObject(value) || typeof value.page !== "number" || !Number.isFinite(value.page)) throw new Error("Սխալ տող");
    const page = Math.max(0, Math.round(value.page));
    switch (value.k) {
      case "h": {
        const level = value.level === 1 || value.level === 3 ? value.level : 2;
        return { k: "h", page, level, ...(value.g !== undefined ? { g: optionalText(value.g, 500) } : {}), ...(value.a !== undefined ? { a: optionalText(value.a, 500) } : {}) };
      }
      case "sign": if (!isText(value.sign, 20) || !(value.sign in SIGNS)) throw new Error("Սխալ նշան"); return { k: "sign", page, sign: value.sign };
      case "secret": return { k: "secret", page };
      case "explain": if (!isText(value.a)) throw new Error("Սխալ բացատրություն"); return { k: "explain", page, a: value.a };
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
  });
  const music: Record<string, Music> = {};
  for (const [id, value] of Object.entries(input.music)) {
    if (!/^[\w-]{1,60}$/u.test(id) || !isObject(value) || !isText(value.title, 300)) throw new Error("Սխալ նոտա");
    const abc = optionalText(value.abc, 20_000);
    music[id] = { file: null, title: value.title, ...(abc ? { abc } : {}) };
  }
  return { version: typeof input.version === "number" ? input.version : 2, pages: typeof input.pages === "number" ? input.pages : 0, music, landmarks: [], rows };
}
