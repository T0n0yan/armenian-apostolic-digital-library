// Claude-ի (կոդից) փոփոխությունները Պատարագամատույցում, երբ տերը արդեն խմբագրում է կայքում (staging)։
// Ամեն փոփոխություն գտնում է տողերը իրենց տեքստով և կիրառվում է մեկ անգամ՝ տիրոջ վերջին տարբերակի վրա
// (patches-ում գրանցվում է id-ն)։ Չգտնված տողերի դեպքում բաց է թողնվում, գիրքը չի փչանում։
import { type BookRow, computeLandmarks, type Music, type PataragBook, type Side } from "./patarag-book";
import type { DayKey } from "./patarag-day";
import { applyGrqouyk, applyGrqouykOnly, applyGrqouykText, clearGrqouyk } from "./patarag-grqouyk";

export type Patch = { id: string; note: string; apply: (rows: BookRow[], music: Record<string, Music>) => void };

const text = (row: BookRow) => JSON.stringify(row);
class Missing extends Error {}
function take(rows: BookRow[], test: (row: BookRow) => boolean) {
  const index = rows.findIndex(test);
  if (index < 0) throw new Missing();
  return rows.splice(index, 1)[0];
}
/** Տներ՝ դատարկ տողով բաժանված, ամեն տան առաջին տողը՝ բացատով։ */
const stanzas = (lines: string[]) => {
  const paras: Side["paras"] = [];
  let gap = false;
  for (const line of lines) {
    if (!line) { gap = true; continue; }
    paras.push({ t: line, b: true, ...(gap ? { gap: true } : {}) });
    gap = false;
  }
  return paras;
};

const REFRAIN_G = ["Երեւեալ լոյս յարութեան, աւետիս,", "ի խաւարի ստուերաց մահու, աւետիս:", "Յարեաւ Քրիստոս, աւետիս:"];
const REFRAIN_A = ["Հայտնվեց հարության լույսը, ավետիս,", "մահվան ստվերների խավարում, ավետիս:", "Քրիստոս հարություն առավ, ավետիս:"];

export const PATCHES: Patch[] = [
  {
    id: "2026-12-08-varagujr",
    note: "Claude. վարագույրի հատված՝ «Նոր ծաղիկ», Առաջադրություն, եպիսկոպոսի դեպքը (կարմիր), թափոր",
    apply(rows, music) {
      // 1. Նարեկացու աղոթքի վերնագիրը (աղոթքը ծածուկ է) և նրա «↓»-ը՝ բացատրության մեջ
      const narek = rows.findIndex((row) => row.k === "h" && text(row).includes("Նարեկացւոյն"));
      if (narek < 0) throw new Missing();
      rows.splice(narek, rows[narek + 1]?.k === "sign" ? 2 : 1);
      // 2. Առաջադրություն (վերնագիր + նկար), նկարից հետո «↓»-ը ավելորդ է
      const arajH = take(rows, (row) => row.k === "h" && row.g === "Առաջադրութիւնն");
      const imageAt = rows.findIndex((row) => row.k === "image" && row.id === "009-1");
      if (imageAt < 0) throw new Missing();
      const [arajImage] = rows.splice(imageAt, rows[imageAt + 1]?.k === "sign" ? 2 : 1);
      // 3. Եպիսկոպոսի դեպքը՝ կարմիր (ստուգել)
      const chosen = take(rows, (row) => row.k === "say" && text(row).includes("Ընտրեալդ յԱստուծոյ"));
      const bless = take(rows, (row) => row.k === "say" && row.who === "deacon" && text(row).includes("Օրհնեա, տէր") && row.page === 9);
      const bishop = take(rows, (row) => row.k === "say" && row.who === "bishop" && text(row).includes("Զի Քո է գթութիւն"));
      // 4. Ամենը՝ վարագույրի փակվելու ցուցումից (և «↓»-ից) հետո
      const curtain = rows.findIndex((row) => row.k === "rubric" && text(row).includes("քարշեսցեն զվարագոյրն"));
      if (curtain < 0) throw new Missing();
      const at = curtain + (rows[curtain + 1]?.k === "sign" ? 2 : 1);
      const page = rows[curtain].page;
      music["nor-tsaghik"] = music["nor-tsaghik"] ?? { file: null, title: "Նոր ծաղիկ" };
      rows.splice(at, 0,
        { k: "explain", page, check: true, a: "Վարագույրը փակ է։ Նրա հետևում պատարագիչը ծածուկ կարդում է Սուրբ Գրիգոր Նարեկացու աղոթքը Սուրբ Հոգուն, ապա կատարվում է Առաջադրությունը. Սուրբ Սեղանի վրա պատրաստվում են Պատարագի հացն ու գինին։ Այդ ընթացքում դպիրները երգում են «Նոր ծաղիկ» մեղեդին։ ⚑ Ճշտել" },
        arajH,
        arajImage,
        { k: "h", page, level: 3, check: true, g: "Նոր ծաղիկ", a: "«Նոր ծաղիկ» (մեղեդի)" },
        {
          k: "say", page, who: "choir", music: "nor-tsaghik", check: true,
          g: { label: "Դպիրքն", paras: stanzas(["Նոր ծաղիկ պայծառ ցուցաւ, այսօր ի նոր գերեզմանէն:", ...REFRAIN_G, "", "Երփնազարդ հոգւոցն տունկք կանաչացան կենդանութեամբ:", ...REFRAIN_G, "", "Րենական լուսոյ սաղարթք, ի հոգեւոր գարնան փթթեալք:", ...REFRAIN_G]) },
          a: { label: "Դպիրները", paras: stanzas(["Նոր ու պայծառ ծաղիկ երեւաց այսօր նոր գերեզմանից:", ...REFRAIN_A, "", "Հոգիների գունազարդ տնկիները կանաչեցին կենդանությամբ:", ...REFRAIN_A, "", "Լույսի սաղարթները ծաղկեցին հոգեւոր գարնանը (⚑ «Րենական» բառը՝ ճշտել):", ...REFRAIN_A]) },
        },
        { k: "explain", page, check: true, a: "Եթե պատարագիչը եպիսկոպոս է, «Նոր ծաղիկ»-ի փոխարեն դպիրները երգում են «Ընտրեալդ»-ը, մինչ եպիսկոպոսը կարդում է Նարեկացու աղոթքը (գրքի ցուցումը վերևում)։ ⚑ Ստուգել" },
        { ...chosen, check: true }, { ...bless, check: true }, { ...bishop, check: true },
      );
      // 5. Թափորի նկարից հետո՝ ինչ է կատարվում
      const procession = rows.findIndex((row) => row.k === "image" && row.id === "011-1");
      if (procession < 0) throw new Missing();
      rows.splice(procession + 1, 0, { k: "explain", page: rows[procession].page, check: true, a: "Վարագույրը բացված է։ Քահանան խնկարկելով իջնում է և թափորով անցնում եկեղեցու միջով՝ խնկարկելով ու օրհնելով ժողովրդին։ Դպիրները շարունակում են երգել. «Նոր ծաղիկ»-ից հետո անմիջապես անցնում են «Որ գերագոյն» շարականին։ ⚑ Ճշտել" });
      // 6. «Բարեխօսութեամբ մօր Քո»՝ առանձին (ստուգել՝ երգվո՞ւմ է), «Որ գերագոյն»-ը՝ իր աշխարհաբարով
      const hymn = rows.findIndex((row) => row.k === "say" && row.who === "choir" && text(row).includes("Բարեխօսութեամբ մօր Քո եւ կուսի"));
      if (hymn < 0) throw new Missing();
      const row = rows[hymn] as Extract<BookRow, { k: "say" }>;
      let end = hymn + 1;
      const translated: Side["paras"] = [];
      while (rows[end]?.k === "say" && (rows[end] as Extract<BookRow, { k: "say" }>).who === "cont" && !(rows[end] as Extract<BookRow, { k: "say" }>).g) {
        translated.push(...((rows[end] as Extract<BookRow, { k: "say" }>).a?.paras ?? []));
        end += 1;
      }
      if (!row.g || row.g.paras.length < 2 || !translated.length) throw new Missing();
      rows.splice(hymn, end - hymn,
        { ...row, check: true, g: { ...row.g, paras: row.g.paras.slice(0, 1) } },
        { k: "say", page: row.page, who: "choir", g: { label: "", paras: row.g.paras.slice(1) }, a: { label: "", paras: translated } },
      );
    },
  },
  {
    id: "2026-12-08-chashu-saghmos",
    note: "Claude. Ճաշու սաղմոս և շարական (Հարության կիրակի, այլ գրքույկից), հարցերի համարներ",
    apply(rows) {
      // Հարցերի համարները (docs/pataragamatuyc/harcer-qahanayin.md, «Ձայնագրությունից»)՝ արդեն եղած կարմիր բացատրություններում
      const numbers: Array<[string, string]> = [
        ["Երբ Պատարագին ներկա է եպիսկոպոսը", "3"], ["Վարագույրը փակ է։ Նրա հետևում", "5"],
        ["Եթե պատարագիչը եպիսկոպոս է, «Նոր ծաղիկ»", "7"], ["Վարագույրը բացված է։ Քահանան խնկարկելով", "9"],
      ];
      for (const row of rows) {
        if (row.k !== "explain") continue;
        const found = numbers.find(([start]) => row.a.startsWith(start));
        if (found) row.a = row.a.replace(/⚑ (Ճշտել|Ստուգել)\s*$/u, `⚑ Հարց ${found[1]}`);
      }
      const at = rows.findIndex((row) => row.k === "rubric" && text(row).includes("զՃաշու սաղմոսն"));
      if (at < 0) throw new Missing();
      const page = rows[at].page;
      const title = (value: string): BookRow => ({ k: "rubric", page, check: true, g: [value], a: [value] });
      rows.splice(at + 1, 0,
        { k: "explain", page, check: true, a: "Ճաշու սաղմոսն ու շարականը փոխվում են ըստ օրվա։ Ստորև՝ Հարության կիրակիների օրինակը մեկ այլ գրքույկից (էջ 11–12). մեր Պատարագամատույցում այն չկա։ Ձայնագրությունում (19:57) կարդում է սարկավագը. սաղմոսից ասվում է միայն սկիզբը («Տէր թագաւորեաց, վայելչութիւն զգեցաւ»), ապա միանգամից շարականը։ ⚑ Հարց 10, 11" },
        title("Ճաշու սաղմոսի օրինակ (ասվում է Հարության կիրակիներին)"),
        {
          k: "say", page, who: "deacon", check: true,
          g: { label: "Սարկաւագն", paras: [{ t: "Տէր թագաւորեաց, վայելչութիւն զգեցաւ, զգեցաւ Տէր զօրութիւն, ընդ մէջ Իւր էած:", b: true }] },
          a: { label: "Սարկավագը", paras: [{ t: "Տերը թագավորեց, վայելչություն զգեցավ, Տերը զորություն զգեցավ եւ գոտեւորվեց դրանով: (⚑ սևագիր, Հարց 12)", b: true }] },
        },
        title("Ճաշու շարականի օրինակ (Հարության շարական ԱՁ)"),
        {
          k: "say", page, who: "deacon", check: true,
          g: { label: "Սարկաւագն", paras: [
            { t: "Զթագաւորն փառաց Քրիստոս, որ վասն մեր մարմնացաւ ի սրբոյ Կուսէն եւ խաչի համբերելով, միաբանութեամբ երգով բարեբանեսցուք:", b: true },
            { t: "Որ զթաղումն երեքօրեայ յանձն էառ՝ յարուցեալ ի մեռելոց իշխանութեամբ, միաբանութեամբ երգով բարեբանեսցուք:", b: true },
            { t: "Փառք Հօր եւ Որդւոյ եւ Հոգւոյն Սրբոյ· այժմ եւ միշտ եւ յաւիտեանս յաւիտենից· ամէն:", b: true },
            { t: "Կարողապէս զդրունս դժոխոց խորտակեաց, եկեղեցւոյ Իւրում զգեցոյց զմեծ վայելչութիւն, միաբանութեամբ երգով բարեբանեսցուք:", b: true },
          ] },
          a: { label: "Սարկավագը", paras: [
            { t: "Փառքի Թագավոր Քրիստոսին, որ մեզ համար մարմնացավ սուրբ Կույսից եւ համբերեց խաչին, միաբանությամբ երգով բարեբանենք:", b: true },
            { t: "Նրան, որ ընդունեց երեքօրյա թաղումը եւ իշխանությամբ հարություն առավ մեռելներից, միաբանությամբ երգով բարեբանենք:", b: true },
            { t: "Փառք Հորը եւ Որդուն եւ Սուրբ Հոգուն· այժմ եւ միշտ եւ հավիտյանս հավիտենից· ամեն:", b: true },
            { t: "Նրան, որ զորությամբ խորտակեց դժոխքի դռները եւ Իր եկեղեցին մեծ վայելչությամբ զգեստավորեց, միաբանությամբ երգով բարեբանենք: (⚑ սևագիր, Հարց 12)", b: true },
          ] },
        },
      );
    },
  },
  {
    id: "2026-12-08-ereqsrbean",
    note: "Claude. Երեքսրբեանը՝ ըստ օրվա (տարբերակների նշում)",
    apply(rows) {
      const start = rows.findIndex((row) => row.k === "h" && text(row).includes("Երեքսրբեան"));
      if (start < 0) throw new Missing();
      const marks: Array<[string, DayKey]> = [
        ["Յարութեան Կիւրակէից", "harutyun"], ["որ յարեար ի մեռելոց", "harutyun"], ["որ յայտնեցար վասն մեր", "haytnutyun"],
        ["որ եկիր եւ գալոց ես", "galoc"], ["որ եկիր ի փոխումն", "pokhum"], ["որ խաչեցար վասն մեր", "khach"],
      ];
      const area = rows.slice(start + 1, start + 12);
      for (const [needle, key] of marks) {
        const row = area.find((item) => !item.day && text(item).includes(needle));
        if (!row) throw new Missing();
        row.day = key;
      }
    },
  },
  {
    id: "2026-12-10-grqouyk",
    note: "Claude. Սպիտակ գրքույկը՝ հիմնական տեսք («Գրքույկ»). քահանայի աղոթքներից՝ սկիզբը, օրից կախված տեղերի նշումներ, գրքույկի հավելումները",
    apply() { /* 2026-12-10-grqouyk-2-ը կիրառում է նորից՝ զգույշ որոնմամբ */ },
  },
  {
    id: "2026-12-10-grqouyk-2",
    note: "Claude. Գրքույկի տեսքը՝ կրկին կիրառված (առաջինը տիրոջ ջնջած տողերի պատճառով կիսատ էր մնացել)",
    apply(rows) { clearGrqouyk(rows); applyGrqouyk(rows); },
  },
  {
    id: "2026-12-10-grqouyk-text",
    note: "Claude. «Գրքույկ» տեսքի գրաբարը՝ բառ առ բառ սպիտակ գրքույկից (կետադրություն, բառեր, խոսողներ, ցուցումներ)",
    apply(rows) { applyGrqouykText(rows); },
  },
  {
    id: "2026-12-10-grqouyk-only",
    note: "Claude. Կայքում՝ միայն սպիտակ գրքույկը. ծածուկ աղոթքները, կապույտի նշաններն ու ավելորդը հանված են, նշանները՝ գրքույկից",
    apply(rows) { applyGrqouykOnly(rows); },
  },
  {
    id: "2026-12-10-grqouyk-3",
    note: "Claude. Կանգնել/նստել/ծնկել նշանները՝ ինչպես առաջ, ըստ օրվա փոխվող աղոթքներում՝ առանց «Ամբողջ աղոթքը»-ի",
    apply(rows) { clearGrqouyk(rows); applyGrqouyk(rows); applyGrqouykText(rows); applyGrqouykOnly(rows); },
  },
  {
    id: "2026-12-11-glxavor-nkarner",
    note: "Claude. Գլխավոր մասերը՝ 5 (մանր վերնագրերը՝ «Որտե՞ղ ենք»-ում), նկարները՝ իրենց պահի սկզբում",
    apply(rows) { mainParts(rows); movePictures(rows); },
  },
];

/** Կարդալու տեսքի 5 գլխավոր մասը. Պատրաստություն, Ճաշու Ժամ, Կանոն, Սուրբ Հաղորդություն, Արձակման Ավետարան։ */
function mainParts(rows: BookRow[]) {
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
function movePictures(rows: BookRow[]) {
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

/** Կիրառում է դեռ չկիրառված փոփոխությունները. changed՝ եթե ինչ-որ բան կիրառվեց։ */
export function applyPatches(book: PataragBook): { book: PataragBook; notes: string[] } {
  const done = new Set(book.patches ?? []);
  const pending = PATCHES.filter((patch) => !done.has(patch.id));
  if (!pending.length) return { book, notes: [] };
  const notes: string[] = [];
  let rows = book.rows;
  let music = book.music;
  for (const patch of pending) {
    const nextRows = structuredClone(rows);
    const nextMusic = structuredClone(music);
    try {
      patch.apply(nextRows, nextMusic);
      rows = nextRows;
      music = nextMusic;
      notes.push(patch.note);
    } catch (error) {
      if (!(error instanceof Missing)) throw error;
      notes.push(`${patch.note} (չկիրառվեց. տողերը փոխված են)`);
    }
    done.add(patch.id);
  }
  // Տողերը տեղաշարժվել են. «Որտե՞ղ ենք»-ի պահերը՝ նորից
  return { book: { ...book, rows, music, landmarks: computeLandmarks(rows), patches: [...done] }, notes };
}
