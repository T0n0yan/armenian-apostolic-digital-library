// Քահանայի ուղղումները Պատարագամատույցում (2026-12-16 զրույցից)։ Ամեն մեկը կիրառվում է մեկ անգամ՝ patarag-patches.ts-ի միջոցով։
import type { BookRow } from "./patarag-book";
import { Missing, type Patch, regrqouyk, text } from "./patarag-patch-kit";

/** Կանգնել/նստել/ծնկել նշանը՝ տրված տողից անմիջապես առաջ կամ հետո։ */
function signNear(rows: BookRow[], index: number, step: -1 | 1) {
  const at = index + step;
  if (index < 0 || rows[at]?.k !== "sign") throw new Missing();
  return at;
}

export const PRIEST_PATCHES: Patch[] = [
  {
    id: "2026-12-16-varagujr-kangnel",
    note: "Claude. Հաղորդությունից հետո «Վարագույրը փակվում է»՝ ↑ Կանգնել (քահանայի ուղղում, 2026-12-16)",
    apply(rows) {
      const last = rows.length - 1 - [...rows].reverse().findIndex((row) => row.k === "rubric" && text(row).includes("Զգեսցեն զվարագոյրն"));
      const sign = rows[signNear(rows, last, -1)];
      if (sign.k !== "sign") throw new Missing();
      sign.sign = "↑"; delete sign.check; regrqouyk(rows);
    },
  },
  {
    id: "2026-12-17-srbasacutyun-orhneal",
    note: "Claude. Սրբասացությունից առաջ «Ծնկել»-ը հանված է, «Օրհնեալ եկեալ»-ից հետո «Կանգնել»-ը հաստատված է (քահանա, 2026-12-16)",
    apply(rows) {
      const blessed = rows.findIndex((row) => row.k === "say" && text(row).includes("Օրհնեալ եկեալ անուամբ Տեառն") && rows[rows.indexOf(row) + 1]?.k === "sign");
      const stand = rows[signNear(rows, blessed, 1)];
      if (stand.k === "sign") delete stand.check;
      const hymn = rows.findIndex((row) => row.k === "vary" && row.title === "Սրբասացություն");
      rows.splice(signNear(rows, hymn, -1), 1);
      regrqouyk(rows);
    },
  },
];

// Ինչ է անում այս ֆայլը. քահանայի ուղղումները Պատարագամատույցում (կանգնել/նստել/ծնկել). կանչում է patarag-patches.ts-ը։
