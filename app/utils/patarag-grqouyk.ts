// Սպիտակ գրքույկը («Խորհրդակատարութիւն Սբ. Պատարագի», էջ 3–44)՝ Պատարագամատույցի հիմնական («Գրքույկ») տեսքը (տիրոջ որոշում, 2026-12-10)։
// Կապույտ գիրքը մնում է ամբողջությամբ («Ամբողջական» տեսք). այստեղից միայն նշվում է, թե գրքույկում որ տողը չկա (only: "full"),
// որ աղոթքից է միայն սկիզբը (inc), և ավելացվում է գրքույկում եղած, բայց կապույտում չեղածը (only: "short")։
// Գրքույկի լուսանկարները՝ docs/pataragamatuyc/grqouyk/, տարբերությունները՝ hamematutyun-grqouyk.md։ Տողերը գտնվում են տեքստով, հերթականությամբ. չգտնվածը բաց է թողնվում։
import type { BookRow, Incipit, Para, Side, Who } from "./patarag-book";
import { incipitParas, WHO_LABEL } from "./patarag-book";
import { GRQOUYK_TEXT } from "./patarag-grqouyk-text";

const json = (row: BookRow) => JSON.stringify(row);
const lines = (...texts: string[]): Para[] => texts.map((t) => ({ t, b: true }));
const say = (who: Who, g: [string, string[]], a: [string, string[]], extra: Partial<BookRow> = {}): BookRow =>
  ({ k: "say", page: 0, who, only: "short", g: { label: g[0], paras: lines(...g[1]) }, a: { label: a[0], paras: lines(...a[1]) }, ...extra }) as BookRow;
const vary = (title: string, a: string): BookRow => ({ k: "vary", page: 0, title, a });

/** has՝ տողի տեքստի մաս, plain՝ առանց նոտայի, hide՝ միայն «Ամբողջական»-ում, inc՝ գրքույկում միայն սկիզբը, before/after՝ նոր տողեր։ */
export type Step = {
  has: string; k?: BookRow["k"]; plain?: boolean;
  hide?: true; inc?: Incipit; before?: BookRow[]; after?: BookRow[]; khorhurd?: true;
};

const HANDISADIR: [string, string] = ["Հանդիսադիր քահանայն", "Հանդիսադիր քահանան"];
const AMEN = say("choir", ["Դպիրքն", ["Ամէն:"]], ["Դպիրները", ["Ամեն:"]]);

/** Ամենասկզբից մինչև վերջ, գրքի հերթականությամբ։ */
export const GRQOUYK_STEPS: Step[] = [
  // էջ 3
  { k: "say", has: "Հայր մեր, որ յերկինս ես", before: [say("label", [HANDISADIR[0], ["Օրհնեալ Տէր մեր Յիսուս Քրիստոս. ամէն:"]], [HANDISADIR[1], ["Օրհնյալ է մեր Տերը՝ Հիսուս Քրիստոս. ամեն:"]])], after: [say("label", [HANDISADIR[0], ["Զսաղմոսերգութիւնս եւ զաղաչանս ընկալցի մարդասէրն Աստուած …"]], [HANDISADIR[1], ["Թող մարդասեր Աստված ընդունի մեր սաղմոսերգությունն ու աղաչանքները …"]], { check: true })] },
  { k: "rubric", has: "Քահանայն, սարկաւագունքն եւ այլ սպասաւորք", hide: true },
  // էջ 4. «Խորհուրդ խորին»-ի միջին տունը՝ առանձին պատճենով (երկրորդ տունը կապույտում չկա)
  { k: "say", has: "Խորհուրդ խորին", khorhurd: true },
  { k: "image", has: "\"004-2\"" },
  { k: "say", has: "\"secret\":true", hide: true, after: [
    say("priest", ["Քահանայն", ["Ալէլուիա, ալէլուիա: Լուացից սրբութեամբ զձեռս իմ եւ շուրջ եկեց զսեղանով Քով, Տէր:"]], ["Քահանան", ["Ալելուիա, ալելուիա: Սրբությամբ կլվանամ ձեռքերս եւ կշրջեմ Քո սեղանի շուրջը, Տեր:"]], { check: true }),
    say("deacon", ["Սարկաւագն", ["Դատ արա ինձ, Տէր, զի ես յամբծութեան իմում գնացի, ի Տէր յուսացայ, զի մի՛ եղէց հիւանդ:"]], ["Սարկավագը", ["Դատիր ինձ, Տեր, որովհետեւ ես իմ անմեղությամբ ընթացա, Տիրոջն ապավինեցի, որ չտատանվեմ:"]], { check: true }),
    say("priest", ["Քահանայն", ["Փառք Հօր եւ Որդւոյ եւ Հոգւոյն Սրբոյ:"]], ["Քահանան", ["Փառք Հորը եւ Որդուն եւ Սուրբ Հոգուն:"]]),
    say("deacon", ["Սարկաւագն", ["Այժմ եւ միշտ եւ յաւիտեանս յաւիտենից· ամէն:"]], ["Սարկավագը", ["Այժմ եւ միշտ եւ հավիտյանս հավիտենից· ամեն:"]]),
  ] },
  // էջ 5
  { k: "say", has: "Վասն սրբուհւոյ Աստուածածնին բարեխօսութեանն", inc: [0, 4] },
  { k: "say", has: "Ընկալ, Տէր, զաղաչանս մեր բարեխօսութեամբ", inc: [0, 6] },
  { k: "say", has: "Խոստովանիմ առաջի Աստուծոյ", inc: [0, 4] },
  { k: "say", has: "Ողորմեսցի քեզ Աստուած հզօրն", inc: [0, 4] },
  { k: "say", has: "Ազատեսցէ եւ զձեզ", inc: [0, 5] },
  // էջ 7–8
  { k: "say", has: "Ի մէջ տաճարիս", inc: [0, 3] },
  { k: "rubric", has: "Քահանայն եւ սպասաւորք սեղանոյն ելցեն", hide: true },
  { k: "say", has: "Ի յարկի սրբութեան", inc: [0, 6] },
  // էջ 9. վարագույրի հետևում՝ օրվա մեղեդին («Նոր ծաղիկ»՝ օրինակ). եպիսկոպոսի դեպքը գրքույկում չկա
  { k: "say", has: "\"nor-tsaghik\"", before: [vary("Օրվա մեղեդին", "Վարագույրի հետևում կատարվող արարողության ընթացքում դպիրները երգում են օրվան համապատասխան մեղեդի։ Ստորև՝ օրինակ. «Նոր ծաղիկ»։")] },
  { k: "explain", has: "Եթե պատարագիչը եպիսկոպոս է", hide: true },
  { k: "say", has: "Ընտրեալդ յԱստուծոյ", hide: true },
  { k: "say", has: "Օրհնեա, տէր", hide: true },
  { k: "say", has: "Զի Քո է գթութիւն", hide: true },
  // էջ 10–11
  { k: "rubric", has: "Քահանայն խնկարկելով իջանէ", hide: true },
  { k: "say", has: "Օրհնեալ թագաւորութիւնն", inc: [0, 2] },
  { k: "rubric", has: "Եւ ասասցեն Ժամամուտ", hide: true, after: [vary("Ժամամուտ", "Ժամամուտը փոխվում է ըստ օրվա։ Ստորև՝ օրինակ. Հարության ժամամուտը (կիրակի օրերին)։")] },
  { k: "say", has: "Օրհնութիւն եւ փառք Հօր", inc: [0, 8] },
  { k: "say", has: "Տէր Աստուած մեր, որոյ կարողութիւնդ", inc: [0, 3] },
  { k: "rubric", has: "զՃաշու սաղմոսն եւ զշարականն", hide: true },
  { k: "explain", has: "Ճաշու սաղմոսն ու շարականը փոխվում են ըստ օրվա", before: [vary("Ճաշու սաղմոս և շարական", "Փոխվում են ըստ օրվա։ Ստորև՝ օրինակ. Հարության կիրակիների սաղմոսն ու շարականը։")], hide: true },
  // էջ 12–14
  { k: "rubric", has: "✣ Խաղաղութիւն ամենեցուն", hide: true },
  { k: "say", has: "Զի Քո է կարողութիւն եւ զօրութիւն", inc: [1, 6] },
  { k: "rubric", has: "բարձրացուցեալ զԱւետարանն", hide: true },
  { k: "say", has: "Վասն հոգւոցն հանգուցելոց" },
  { k: "say", has: "Յիշեա Տէր, եւ ողորմեա:", plain: true, hide: true },
  { k: "say", has: "Տէր ողորմեա:", plain: true, hide: true },
  { k: "say", has: "Քեզ Տեառնդ յանձն եղիցուք", plain: true, hide: true },
  { k: "say", has: "Տէր ողորմեա· Տէր ողորմեա· Տէր ողորմեա:", plain: true, hide: true },
  { k: "say", has: "Զի ողորմած եւ մարդասէր ես", inc: [1, 6] },
  // էջ 14–15. ընթերցումներ և Ավետարան
  { k: "explain", has: "Ս. Պատարագի ընթացքում հատվածներ են կարդացվում", after: [vary("Ընթերցումներ", "Մարգարեական և առաքելական գրքերից կարդացվող հատվածները փոխվում են ըստ օրվա։")] },
  { k: "rubric", has: "զԱւետարանն Ճաշու", hide: true, after: [vary("Օրվա Ավետարանը", "Սարկավագը կարդում է օրվա Ավետարանը. հատվածը փոխվում է ըստ օրվա։")] },
  // էջ 18–19
  { k: "say", has: "Իսկ մեք փառաւորեսցուք", inc: [0, 6] },
  { k: "say", has: "Տէր ողորմեա:", plain: true, hide: true },
  { k: "say", has: "Քեզ Տեառնդ յանձն եղիցուք", plain: true, hide: true },
  { k: "say", has: "Տէր ողորմեա· Տէր ողորմեա· Տէր ողորմեա:", plain: true, hide: true },
  { k: "say", has: "Որպէսզի արժանաւորք եղիցուք", inc: [1, 5] },
  // էջ 20–23
  { k: "say", has: "Խաղաղութեամբ Քով Քրիստոս", inc: [0, 5] },
  { k: "say", has: "Հրեշտակային կարգաւորութեամբ", before: [vary("Սրբասացություն", "Փոխվում է ըստ օրվա։ Ստորև՝ օրինակ. երգվում է կիրակի օրերին, Ծաղկազարդին, եկեղեցու և հրեշտակների տոներին։")] },
  { k: "rubric", has: "ի սարկաւագացն վերաբերիցի", hide: true },
  { k: "say", has: "Ո՞վ է սա թագաւոր փառաց, Տէր հզօր", inc: [0, 5] },
  { k: "say", has: "Ո՞վ է սա թագաւոր փառաց, Տէր զօրութեանց", inc: [0, 5] },
  { k: "rubric", has: "պատարագողն առնու ի ձեռաց", hide: true },
  { k: "say", has: "Օրհնեալ եկեալ անուամբ Տեառն", inc: [0, 2] },
  { k: "say", has: "Շնորհօք եւ մարդասիրութեամբ", inc: [1, 3] },
  // էջ 24–27
  { k: "say", has: "✣ Շնորհք, սէր", inc: [0, 4] },
  { k: "say", has: "Եւ ընդ սերովբէսն", inc: [1, 5] },
  { k: "say", has: "Առէք կերէք", inc: [0, 6] },
  { k: "say", has: "Արբէք ի սմանէ", inc: [1, 10] },
  { k: "say", has: "Եւ զՔոյս ի Քոյոց", inc: [0, 6] },
  { k: "say", has: "Որպէս զի եղիցի սա ամենեցուն", inc: [0, 7] },
  { k: "say", has: "Ընդ որս եւ մեզ այց", inc: [0, 6] },
  { k: "say", has: "Աստուածածնին Սրբոյ Կուսին Մարիամու", inc: [0, 4] },
  { k: "say", has: "Ի Յարութեան կիւրակէս", before: [vary("«Յարութեանն» կամ «Տէրութեանն»", "Կիրակի օրերին ասվում է «Յարութեանն», Տերունի տոներին՝ «Տէրութեանն»։")] },
  // էջ 31–32. Հանրապետության համար աղոթքը
  { k: "say", has: "Եւս առաւել զեպիսկոպոսապետն", after: [
    AMEN,
    say("priest", ["Քահանայն", ["Նաեւ զՀանրապետութիւն Հայաստան աշխարհիս եւ զժողովուրդն Հայոց զօրացուսցես եւ պահպանեսցես յամայր ամս ընդ հովանեաւ ամենազօր Աջոյ Քո ի շինութեան, ի խաղաղութեան եւ յանսասանութեան:"]],
      ["Քահանան", ["Նաեւ Հայաստանի Հանրապետությունը եւ հայ ժողովրդին զորացրու եւ պահպանիր երկար տարիներ Քո ամենազոր Աջի հովանու ներքո՝ շենության, խաղաղության եւ անսասանության մեջ:"]], { check: true }),
    AMEN,
  ] },
  // էջ 34–37
  { k: "say", has: "✣ Եւ եղիցի ողորմութիւն մեծին", inc: [0, 6] },
  { k: "say", has: "Եւ տուր մեզ համարձակաձայն", before: [vary("Քարոզ", "Այստեղ պատարագիչը օրվան համապատասխան քարոզ է խոսում, որի ավարտին ասում է «Եւ տուր մեզ…»։")], inc: [0, 8] },
  { k: "say", has: "Տէր տէրանց, Աստուած աստուծոց", inc: [1, 99] },
  { k: "say", has: "Քրիստոսիւ Յիսուսիւ Տերամբ մերով", inc: [1, 3] },
  { k: "say", has: "Օրհնութիւն եւ փառք Հօր եւ Որդւոյ եւ Սրբոյ Հոգւոյն", inc: [0, 9] },
  { k: "say", has: "Ի սուրբ, ի սուրբ, պատուական", inc: [0, 10] },
  // էջ 40–44
  { k: "explain", has: "Ս. Հաղորդություն ստանալ ցանկացողները", after: [
    { k: "rubric", page: 0, only: "short", g: ["Ս. Հաղորդության ժամանակ դպիրները երգում են «Որ կազմեցեր» շարականը:"], a: ["Ս. Հաղորդության ժամանակ դպիրները երգում են «Որ կազմեցեր» շարականը:"] },
    say("choir", ["Դպիրքն", ["Որ կազմեցեր սեղան խորհրդոյ եւ արբուցեր յանմահական բաժակէն սրբոց Քոց առաքելոց այսօր ի սուրբ վերնատունն: Աղաչեմք, Փրկիչ, ողորմեա:"]],
      ["Դպիրները", ["Դու, որ պատրաստեցիր խորհրդի սեղանը եւ այսօր սուրբ վերնատանը անմահական բաժակից խմեցրիր Քո սուրբ առաքյալներին: Աղաչում ենք, Փրկիչ, ողորմիր:"]], { check: true }),
  ] },
  { k: "say", has: "Կեցո, Տէր, զժողովուրդս Քո", inc: [0, 4] },
  { k: "say", has: "Որ օրհնես զայնոսիկ", before: [say("deacon", ["Սարկաւագն", ["Օրհնեա, տէր:"]], ["Սարկավագը", ["Օրհնիր, տեր:"]])], inc: [0, 3] },
  { k: "say", has: "Կեցո զժողովուրդս Քո եւ օրհնեա զժառանգութիւնս Քո, զլրումն", inc: [0, 3] },
  { k: "say", has: "Սրբեա զսոսա", inc: [0, 2] },
  { k: "say", has: "Զխաղաղութիւն պարգեւեա", inc: [0, 4] },
  { k: "say", has: "Զի ամենայն տուրք բարիք", inc: [0, 8] },
  { k: "say", has: "Կատարումն օրինաց", before: [say("priest", ["Քահանայն", ["Եղիցի, եղիցի եւ եղիցի:"]], ["Քահանան", ["Թող լինի, թող լինի եւ թող լինի:"]])], inc: [0, 4] },
  { k: "say", has: "Ի Հօրէ լուսոյ", inc: [1, 6] },
  { k: "say", has: "Պահպանեա զմեզ, Քրիստոս", inc: [0, 5] },
  { k: "say", has: "✣ Օրհնեալք եղերուք", inc: [0, 99] },
];

/** «Խորհուրդ խորին»-ի միջին տունը (գրքույկ, էջ 4)։ */
const KHORHURD_G = ["Անճառահրաշ զօրութեամբ ստեղծեր", "զԱդամ պատկեր տիրական, եւ նազելի փառօք", "զգեստաւորեցեր ի դրախտն Ադենի տեղի բերկրանաց:"];
const KHORHURD_A = ["Անճառելի հրաշալի զորությամբ ստեղծեցիր Ադամին՝ տիրական պատկեր,", "եւ նազելի փառքով զգեստավորեցիր", "Եդեմի դրախտում՝ բերկրանքի վայրում:"];
function withStanza(side: Side | undefined, stanza: string[]): Side | undefined {
  if (!side) return side;
  const at = side.paras.findIndex((para, index) => index > 0 && "t" in para && para.gap);
  if (at < 0) return side;
  const added: Para[] = stanza.map((t, index) => ({ t, b: true, ...(index === 0 ? { gap: true } : {}) }));
  return { ...side, paras: [...side.paras.slice(0, at), ...added, ...side.paras.slice(at)] };
}

/** Քանի տող առաջ է փնտրվում հաջորդ քայլը (տերը կարող էր տողեր ջնջել. հեռու չթռչելու համար)։ */
const WINDOW = 30;

/** Հանում է գրքույկի բոլոր նշումները (կրկին կիրառելուց առաջ)։ Տիրոջ տողերը այս դաշտերը չունեն։ */
export function clearGrqouyk(rows: BookRow[]) {
  const kept = rows.filter((row) => row.only !== "short" && row.k !== "vary").map((row) => {
    const copy = { ...row };
    delete copy.only;
    delete copy.inc;
    delete copy.bk;
    return copy;
  });
  rows.splice(0, rows.length, ...kept);
}

/** Գրքույկի նշումները կիրառում է տողերի վրա (տեղում)։ Վերադարձնում է չգտնված քայլերը (թեստի համար)։ */
export function applyGrqouyk(rows: BookRow[]): Step[] {
  const missing: Step[] = [];
  let cursor = 0;
  for (const step of GRQOUYK_STEPS) {
    let at = rows.findIndex((row, index) => index >= cursor && index < cursor + WINDOW && (!step.k || row.k === step.k)
      && (!step.plain || (row.k === "say" && !row.music)) && !row.only && json(row).includes(step.has));
    if (at < 0) { missing.push(step); continue; }
    const page = rows[at].page;
    const fresh = (items: BookRow[]) => items.map((item) => ({ ...item, page }));
    if (step.before) { rows.splice(at, 0, ...fresh(step.before)); at += step.before.length; }
    const row = rows[at];
    if (step.hide) rows[at] = { ...row, only: "full" };
    if (step.inc) rows[at] = { ...row, inc: step.inc };
    if (step.khorhurd && row.k === "say") {
      // «Խորհուրդ խորին». կապույտինը՝ միայն «Ամբողջական»-ում, գրքույկինը՝ երեք տնով
      rows[at] = { ...row, only: "full" };
      rows.splice(at + 1, 0, { ...row, only: "short", check: true, g: withStanza(row.g, KHORHURD_G), a: withStanza(row.a, KHORHURD_A) });
      at += 1;
    }
    if (step.after) { rows.splice(at + 1, 0, ...fresh(step.after)); at += step.after.length; }
    cursor = at + 1;
  }
  return missing;
}

/** Գրքույկի տեքստի քայլ (տվյալները՝ patarag-grqouyk-text.ts)։ */
export type GrqouykText = {
  has: string; k: BookRow["k"]; t?: string; l?: string; w?: Who; hide?: true; note?: string;
  split?: { t: string; p: number[]; l?: string; w: Who }[];
};

/** «Դպիրք 1» → «Դպիրներ 1» (աշխարհաբարի անունը)։ */
const ashkharhabarLabel = (label: string | undefined, who: Who) =>
  label ? label.replace(/^Դպիրք/u, "Դպիրներ") : WHO_LABEL.ashkharhabar[who] ?? "";

/** Գրքույկի գրաբարը՝ բառ առ բառ (2026-12-10). կապույտի տողերը մնում են «Ամբողջական»-ի համար։ Վերադարձնում է չգտնվածները։ */
export function applyGrqouykText(rows: BookRow[], steps: GrqouykText[] = GRQOUYK_TEXT): GrqouykText[] {
  const missing: GrqouykText[] = [];
  let cursor = 0;
  for (const step of steps) {
    const at = rows.findIndex((row, index) => index >= cursor && index < cursor + WINDOW && row.k === step.k
      && row.only !== "full" && json(row).includes(step.has));
    if (at < 0) { missing.push(step); continue; }
    const row = rows[at];
    const added: BookRow[] = [];
    if (step.t !== undefined && row.k === "say") {
      rows[at] = { ...row, bk: { t: step.t, ...(step.l !== undefined ? { l: step.l } : {}), ...(step.w ? { w: step.w } : {}) } };
    }
    if (step.split && row.k === "say") {
      step.split.forEach((part, index) => {
        const paras = part.p.flatMap((p) => row.a?.paras[p] ? [row.a.paras[p]] : []);
        added.push({ k: "say", page: row.page, who: part.w, only: "short", ...(index === 0 && row.music ? { music: row.music } : {}),
          g: { label: part.l ?? WHO_LABEL.grabar[part.w] ?? "", paras: [{ t: part.t }] },
          ...(paras.length ? { a: { label: ashkharhabarLabel(part.l, part.w), paras } } : {}) });
      });
    }
    if (step.note) added.push({ k: "rubric", page: row.page, only: "short", g: [step.note], a: [step.note] });
    let next = at + 1;
    if (step.hide || step.split) {
      // գրքույկում չկա. Claude-ի ավելացրածը (only: short) ջնջվում է, կապույտինը մնում է «Ամբողջական»-ում
      if (row.only === "short") { rows.splice(at, 1); next = at; } else rows[at] = { ...rows[at], only: "full" };
    }
    rows.splice(next, 0, ...added);
    cursor = next + added.length;
  }
  return missing;
}

/** Գրքույկի «օրինակ» վերնագրերը՝ այն տողից առաջ, որի մեջ կա has (կանգնել/նստել/ծնկել նշանները՝ կապույտից, տիրոջ որոշում)։ */
const GRQOUYK_MARKS: { has: string; caption: string[] }[] = [
  { has: "Միածին Որդի եւ Բանդ", caption: ["Ժամամուտ", "Ժամամուտի օրինակ (Հարության ժամամուտ)"] },
  { has: "Հրեշտակային կարգաւորութեամբ", caption: ["Սրբասացության օրինակ (երգվում է Կիրակի օրերին, Ծաղկազարդին, Եկեղեցու և Հրեշտակների տոներին)"] },
];

/** Կայքում՝ միայն սպիտակ գրքույկը (տիրոջ որոշում, 2026-12-10). կապույտից մնում են միայն թարգմանությունը, բացատրությունները,
 *  նկարները, բաժինների վերնագրերը և կանգնել/նստել/ծնկել նշանները։ Ծածուկ աղոթքները, «Փոխվում է ըստ օրվա» տուփերը և գրքույկում չեղածը՝ թաքցված։
 *  Վերադարձնում է չգտնված նշանները։ */
export function applyGrqouykOnly(rows: BookRow[]): string[] {
  const hide = (row: BookRow) => {
    if (row.k === "secret" || row.k === "vary") return true;
    if (row.k === "h") return /Ոսկեբերան|^Նոր ծաղիկ$/u.test(row.g ?? "");
    if (row.k !== "say" || row.bk) return false;
    const text = row.g?.paras.filter((para) => "t" in para && para.t.trim()) ?? [];
    return text.length === 0 || row.music === "nor-tsaghik" || json(row).includes("Խոստովանիմ առաջի Աստուծոյ");
  };
  for (let index = rows.length - 1; index >= 0; index -= 1) {
    const row = rows[index];
    if (row.only === "full" || !hide(row)) continue;
    if (row.only === "short") rows.splice(index, 1); else rows[index] = { ...row, only: "full" };
  }
  // Գրքույկում դպիրների պատասխանը միշտ «Տէ՛ր, ողորմեա՛:» է
  rows.forEach((row, index) => {
    if (row.k !== "say" || row.bk || row.only === "full") return;
    const text = row.g?.paras.flatMap((para) => "t" in para && para.t.trim() ? [para.t.trim()] : []) ?? [];
    if (text.length === 1 && /^Տէր,? ողորմեա:$/u.test(text[0])) rows[index] = { ...row, bk: { t: "Տէ՛ր, ողորմեա՛:" } };
  });
  // Ըստ օրվա փոխվող աղոթք (օր.՝ «(զյարութիւնդ)»)՝ միայն գրքույկի սկիզբը, առանց «Ամբողջ աղոթքը»-ի
  rows.forEach((row, index) => {
    if (row.k !== "say" || !row.inc || !row.g || row.only === "full") return;
    if (!/\(զ[^)]+\)/u.test(json({ ...row, bk: undefined }))) return;
    const t = row.bk?.t ?? incipitParas(row.g, row.inc).paras.flatMap((para) => "t" in para ? [para.t] : []).join("\n");
    rows[index] = { ...row, bk: { ...row.bk, t, v: true } };
  });
  // Իրար հաջորդող նույն նշանը (թաքցված տողերից հետո)՝ մեկ անգամ
  let sign = "";
  rows.forEach((row, index) => {
    if (row.only === "full") return;
    if (row.k !== "sign") return;
    if (row.sign === sign) rows[index] = { ...row, only: "full" };
    sign = row.sign;
  });
  const missing: string[] = [];
  let cursor = 0;
  for (const mark of GRQOUYK_MARKS) {
    const at = rows.findIndex((row, index) => index >= cursor && index < cursor + 150 && row.only !== "full" && json(row).includes(mark.has));
    if (at < 0) { missing.push(mark.has); continue; }
    const page = rows[at].page;
    const item: BookRow = { k: "rubric", page, only: "short", g: mark.caption, a: mark.caption };
    rows.splice(at, 0, item);
    cursor = at + 2;
  }
  return missing;
}
