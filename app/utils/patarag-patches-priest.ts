// Քահանայի ուղղումները (2026-12-16 զրույցից) և տիրոջ որոշումները Պատարագամատույցում։ Ամեն մեկը կիրառվում է մեկ անգամ՝ patarag-patches.ts-ի միջոցով։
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
  {
    id: "2026-12-23-grqum-chka",
    note: "Claude. Հանված է այն, ինչ գրքերում չկա. «Նոր ծաղիկ»-ը և եպիսկոպոսի մասին նախադասությունը (տիրոջ որոշում, 2026-12-23)",
    apply(rows, music) {
      const extra = (row: BookRow) => row.k === "say" ? row.music === "nor-tsaghik"
        : row.k === "explain" ? /^Երբ Պատարագին ներկա է եպիսկոպոսը|«Նոր ծաղիկ»/u.test(row.a)
          : (row.k === "h" || row.k === "vary") && text(row).includes("Նոր ծաղիկ");
      const kept = rows.filter((row) => !extra(row));
      if (kept.length === rows.length) throw new Missing();
      rows.splice(0, rows.length, ...kept);
      delete music["nor-tsaghik"];
    },
  },
  {
    id: "2026-12-23-lucvac-harcer",
    note: "Claude. Գրքերով լուծված հարցերի «⚑ Ստուգել» նշանները հանված են (եպիսկոպոսի դեպքը, «Բարեխօսութեամբ մօր Քո»)",
    apply(rows) {
      // Կապույտ գիրք, էջ 9 և 11. սպիտակ գրքույկ, էջ 9–12
      const solved = /Ընտրեալդ յԱստուծոյ|Զի Քո է գթութիւն եւ կարողութիւն|Բարեխօսութեամբ մօր Քո եւ կուսի, ընկալ/u;
      rows.forEach((row, index) => {
        const bishopCase = row.k === "say" && row.page === 9 && text(row).includes("Օրհնեա, տէր:") && rows[index - 1] && text(rows[index - 1]).includes("Ընտրեալդ յԱստուծոյ");
        if (row.k === "say" && (bishopCase || solved.test(text(row)))) delete row.check;
        if (row.k === "explain" && row.a.startsWith("Ճաշու սաղմոսն ու շարականը փոխվում են")) {
          row.a = row.a.replace("մեկ այլ գրքույկից (էջ 11–12). մեր Պատարագամատույցում այն չկա", "սպիտակ գրքույկից (էջ 11–12). կապույտ գրքում այն չկա").replace(/⚑ Հարց [\d,]+$/u, "⚑ Հարց 12");
        }
      });
    },
  },
  {
    id: "2026-12-27-qahanan-anun",
    note: "Claude. Աշխարհաբար անունը՝ «Քահանան» («Թող մարդասեր Աստված ընդունի…» տողը)",
    apply(rows) {
      const row = rows.find((item) => item.k === "say" && text(item).includes("ընկալցի մարդասէրն Աստուած"));
      if (row?.k !== "say" || !row.a) throw new Missing();
      if (row.a.label === "Քահանայն") row.a.label = "Քահանան";
    },
  },
];

// Ինչ է անում այս ֆայլը. քահանայի ուղղումները (կանգնել/նստել/ծնկել) և տիրոջ որոշումները Պատարագամատույցում. կանչում է patarag-patches.ts-ը։
