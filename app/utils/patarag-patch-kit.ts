// Պատարագամատույցի փոփոխությունների (patarag-patches.ts) օգնականները. տող գտնել, տներ, գլխավոր մասեր, նկարների տեղ։
import type { BookRow, Music, Side } from "./patarag-book";
import { applyGrqouyk, applyGrqouykOnly, applyGrqouykText, clearGrqouyk } from "./patarag-grqouyk";
/** Մեկ փոփոխություն. id-ն գրանցվում է գրքում, որ երկրորդ անգամ չկիրառվի։ */
export type Patch = { id: string; note: string; apply: (rows: BookRow[], music: Record<string, Music>) => void };

export const text = (row: BookRow) => JSON.stringify(row);
export class Missing extends Error {}
export function take(rows: BookRow[], test: (row: BookRow) => boolean) {
  const index = rows.findIndex(test);
  if (index < 0) throw new Missing();
  return rows.splice(index, 1)[0];
}
/** Տներ՝ դատարկ տողով բաժանված, ամեն տան առաջին տողը՝ բացատով։ */
export const stanzas = (lines: string[]) => {
  const paras: Side["paras"] = [];
  let gap = false;
  for (const line of lines) {
    if (!line) { gap = true; continue; }
    paras.push({ t: line, b: true, ...(gap ? { gap: true } : {}) });
    gap = false;
  }
  return paras;
};


/** «Նոր ծաղիկ»-ի կրկներգը (գրաբար, աշխարհաբար)։ */
export const REFRAIN_G = ["Երեւեալ լոյս յարութեան, աւետիս,", "ի խաւարի ստուերաց մահու, աւետիս:", "Յարեաւ Քրիստոս, աւետիս:"];
export const REFRAIN_A = ["Հայտնվեց հարության լույսը, ավետիս,", "մահվան ստվերների խավարում, ավետիս:", "Քրիստոս հարություն առավ, ավետիս:"];

/** Կարդալու տեսքի 5 գլխավոր մասը. Պատրաստություն, Ճաշու Ժամ, Կանոն, Սուրբ Հաղորդություն, Արձակման Ավետարան։ */
export function mainParts(rows: BookRow[]) {
  const level = (title: string, value: 1 | 2, first = false) => {
    const found = rows.filter((row) => row.k === "h" && row.g === title && row.only !== "full");
    const row = first ? found[0] : found.at(-1);
    if (row?.k === "h") row.level = value;
  };
  level("Աղօթք Տէրունական", 2, true);
  level("Գոհութիւն", 2);
  level("Սուրբ Հաղորդութիւն", 1);
  level("Արձակման Աւետարան", 1);
}

/** Նկարը՝ պահի սկզբում, իսկ նրա տակ՝ այն, ինչ կատարվում է (տիրոջ որոշում, 2026-12-11)։ Չգտնվածը՝ տեղում։ */
const PICTURES: Array<{ caption: string; before?: string; afterHeading?: string }> = [
  { caption: "քահանա, սարկավագ, խաչակիր", before: "Խորհուրդ խորին" },
  { caption: "թափոր", before: "Բարեխօսութեամբ մօր Քո" },
  { caption: "սարկաւագ Աւետարանով", before: "սկսում է կարդալ օրվա Ավետարանը" },
  { caption: "խոյրը հանելը", afterHeading: "Կանոն Սրբոյ Պատարագի" },
  { caption: "Վերաբերութիւն", before: "Մինչ դպրաց դասը երգում է" },
  { caption: "Ողջոյն", before: "յն տուք միմեանց" },
  { caption: "Սուրբ Հաղորդություն", before: "Երկիւղի եւ հաւատով յառա" },
  { caption: "քահանան կարդում է Ավետարանը, սարկավագը խնկարկում է", before: "Պատարագիչն ընթերցում է" },
  { caption: "ժողովուրդը համբուրում է Ավետարանը", before: "Ս. Պատարագի ավարտին" },
];
export function movePictures(rows: BookRow[]) {
  for (const picture of PICTURES) {
    const from = rows.findIndex((row) => row.k === "image" && row.caption === picture.caption);
    if (from < 0) continue;
    const [image] = rows.splice(from, 1);
    let at = -1;
    if (picture.afterHeading) {
      at = rows.findIndex((row) => row.k === "h" && row.g === picture.afterHeading);
      if (at >= 0) at += 1;
    } else if (picture.before) {
      const words = picture.before;
      at = rows.findIndex((row) => row.k !== "image" && row.k !== "h" && row.only !== "full" && text(row).includes(words));
      // «↑ Կանգնել»-ը և թաքնված տողերը՝ նկարից հետո (նկար → նշան → տեքստ)
      while (at > 0 && (rows[at - 1].k === "sign" || rows[at - 1].only === "full")) at--;
    }
    rows.splice(at >= 0 ? at : from, 0, image);
  }
}

type Say = Extract<BookRow, { k: "say" }>;
const words = (value = "") => value.replace(/[^\p{L}\s]/gu, "").replace(/\s+/gu, " ").trim().slice(0, 14);
const saysOf = (rows: BookRow[]) => rows.filter((row): row is Say => row.k === "say" && Boolean(row.only === "short" || row.bk));
const keyOf = (row: Say) => `${row.only === "short" ? "short" : "book"}|${row.who}|${words(row.g?.paras.flatMap((para) => "t" in para ? [para.t] : []).join(" "))}`;

/**
 * Տիրոջ խմբագրած տեքստերը պահում է գրքույկի նշումները նորից կիրառելուց առաջ, հետո վերադարձնում նույն տողերին
 * (2026-12-17-ին առանց սրա մի քանի խմբագրում ջնջվել էր)։
 */
function ownerTexts(rows: BookRow[]) {
  const old = new Map<string, Say[]>();
  for (const row of structuredClone(saysOf(rows))) old.set(keyOf(row), [...old.get(keyOf(row)) ?? [], row]);
  return (fresh: BookRow[]) => {
    for (const row of saysOf(fresh)) {
      const mine = old.get(keyOf(row))?.shift();
      if (!mine) continue;
      if (mine.bk && row.bk) row.bk = { ...row.bk, t: mine.bk.t };
      if (row.only !== "short") continue;
      row.g = mine.g; row.a = mine.a;
      if (!mine.check) delete row.check;
    }
  };
}

/** Գրքույկի նշումները՝ զրոյից (կանգնել/նստել, թաքցվող տողեր, իրար հաջորդող նույն նշանը՝ մեկ անգամ)։ */
export function regrqouyk(rows: BookRow[]) {
  const keep = ownerTexts(rows);
  clearGrqouyk(rows); applyGrqouyk(rows); applyGrqouykText(rows); applyGrqouykOnly(rows);
  keep(rows);
}

/** Ժամամուտից հետո «Օրհնեա՛, տէր»-ի թարգմանությունը նախորդ տողի վերջում էր. տեղափոխվում է իր տողի տակ (2026-12-23)։ */
export function moveOrhnea(rows: BookRow[]) {
  const at = rows.findIndex((row) => row.k === "say" && row.who === "cont" && !row.a && text(row).includes('"Օրհնեա, տէր:"'));
  const line = rows[at];
  const before = rows[at - 1];
  if (line?.k !== "say" || before?.k !== "say" || !before.a || before.a.paras.length < 2) throw new Missing();
  const last = before.a.paras.at(-1);
  if (!last || !("t" in last) || last.t !== "Օրհնիր, տեր:") throw new Missing();
  before.a.paras.pop();
  line.a = { label: "", paras: [last] };
}

// Ինչ է անում այս ֆայլը. Պատարագամատույցի փոփոխությունների ընդհանուր օգնականներն են. կանչում է patarag-patches.ts-ը։
