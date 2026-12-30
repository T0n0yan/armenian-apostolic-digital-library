// Նարեկացու (Արմավիր) դռան խոսքերը և դրանց նկարը՝ դռան վրա դնելու համար։
import { CanvasTexture, SRGBColorSpace } from "three";
import { CAPITALS, LETTERS, linePath, lineWidth } from "./notrgir";

/**
 * Երանիները՝ Մատթ. 5.3–12, տողերը դռան լուսանկարներով (առաջին հինգը՝ ձախից, մյուսները՝ աջից)։
 * Բառերի աղբյուրը՝ docs/content/church-types-2026-12-26.md. թեստը համեմատում է։
 */
export const BEATITUDES = [
  ["Երանի՛ հոգով", "աղքատներին,", "որովհետեւ նրանցն", "է երկնքի", "արքայութիւնը։"],
  ["Երանի՛", "սգաւորներին,", "որովհետեւ նրանք", "պիտի", "մխիթարուեն։"],
  ["Երանի՛", "հեզերին,", "որովհետեւ նրանք", "երկիրը պիտի", "ժառանգեն։"],
  ["Երանի՛ նրանց,", "որ քաղցն ու ծարաւն", "ունեն արդարութեան,", "որովհետեւ նրանք", "պիտի յագենան։"],
  ["Երանի՛", "ողորմածներին,", "որովհետեւ նրանք", "ողորմութիւն", "պիտի գտնեն։"],
  ["Երանի՛ նրանց,", "որ սրտով մաքուր են,", "որովհետեւ նրանք", "Աստծուն", "պիտի տեսնեն։"],
  ["Երանի՛", "խաղաղարարներին,", "որովհետեւ նրանք", "Աստծու որդիներ", "պիտի կոչուեն։"],
  ["Երանի՛ նրանց,", "որ հալածւում են", "արդարութեան համար,", "որովհետեւ", "նրանցն է", "երկնքի", "արքայութիւնը։"],
  ["Երանի՛ է ձեզ,", "երբ ձեզ", "նախատեն ու հալածեն", "եւ իմ պատճառով", "ձեր մասին", "ամէն տեսակ չար խօսք՝", "սուտ ասեն։"],
  ["Ցնծացէ՛ք եւ ուրախացէ՛ք,", "որովհետեւ երկնքում", "ձեր վարձը շատ է,", "քանի որ այսպէս", "հալածեցին", "մարգարէներին,", "որոնք ձեզնից առաջ", "են եղել։"],
] as const;

/** «Հայր մեր»-ը դռան տողերով. առաջինը և վերջինը՝ երկաթագիր։ Բառերը նույնն են, ինչ կայքի /pray/69-ում։ */
export const LORDS_PRAYER = [
  "ՀԱՅՐ ՄԵՐ",
  "Հայր մեր, որ յերկինս ես, սուրբ",
  "եղիցի անուն քո, եկեսցէ",
  "արքայութիւն քո, եղիցին կամք",
  "քո որպէս յերկինս եւ յերկրի։",
  "Զհաց մեր հանապազորդ տուր",
  "մեզ այսօր. եւ թո՛ղ մեզ զպարտիս",
  "մեր, որպէս եւ մեք թողումք մերոց",
  "պարտապանաց։ Եւ մի՛ տանիր զմեզ ի",
  "փորձութիւն, այլ փրկեա՛ զմեզ ի չարէն,",
  "զի քո է արքայութիւն եւ զօրութիւն",
  "եւ փառք յաւիտեանս.",
  "ԱՄԷՆ։",
] as const;

const INK = "#1f0f06";

/** Թափանցիկ նկար՝ միայն փորագրված տառերը. տակի փայտը մոդելինն է։ */
function sheet(wide: number, tall: number, dense: number, sharp: number, draw: (write: (path: Path2D, unit: number) => void, full: [number, number]) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(wide * dense);
  canvas.height = Math.round(tall * dense);
  const ctx = canvas.getContext("2d")!;
  ctx.lineJoin = "round";
  draw((path, unit) => {
    // Փորվածքի ներքևի եզրին լույս է ընկնում, խորքը մուգ է
    ctx.lineWidth = unit;
    ctx.translate(unit * 0.5, unit * 0.8);
    ctx.fillStyle = ctx.strokeStyle = "rgb(255 226 180 / 45%)";
    ctx.fill(path);
    ctx.translate(-unit * 0.5, -unit * 0.8);
    ctx.fillStyle = ctx.strokeStyle = INK;
    ctx.fill(path);
    ctx.stroke(path);
  }, [canvas.width, canvas.height]);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = sharp;
  return map;
}

/** Մեկ երանին՝ տողերը մեջտեղում։ */
export const drawBeatitude = (rows: readonly string[], wide: number, tall: number, sharp: number) => sheet(wide, tall, 2000, sharp, (write, [w, h]) => {
  const unit = Math.min(w * 0.88 / Math.max(235, ...rows.map((row) => lineWidth(row))), h * 0.9 / (rows.length * 40));
  const step = Math.min(54 * unit, h * 0.9 / rows.length);
  rows.forEach((row, i) => write(linePath(row, (w - lineWidth(row) * unit) / 2, h / 2 + (i - (rows.length - 1) / 2) * step + 3 * unit, unit), unit));
});

/** Մագաղաթի «Հայր մեր»-ը. երկար տողերը ձգվում են մինչև եզրերը, ինչպես դռան վրա։ */
export const drawPrayer = (wide: number, tall: number, sharp: number) => sheet(wide, tall, 3600, sharp, (write, [w, h]) => {
  const rows = LORDS_PRAYER.slice(1, -1), unit = w / Math.max(...rows.map((row) => lineWidth(row))), step = h / 13.6;
  const middle = (row: string, y: number, size: number) => write(linePath(row, (w - lineWidth(row, CAPITALS) * size) / 2, y, size, CAPITALS), size);
  middle(LORDS_PRAYER[0], step * 1.15, unit * 2.3);
  rows.forEach((row, i) => {
    const long = lineWidth(row) * unit, spaces = row.split(" ").length - 1;
    const gap = long > w * 0.8 && i < rows.length - 1 ? (w - long) / unit / spaces : 0;
    write(linePath(row, (w - long) / 2 - gap * spaces * unit / 2, step * (i + 2.35), unit, LETTERS, gap), unit);
  });
  middle(LORDS_PRAYER.at(-1)!, step * 13.35, unit * 1.05);
});

// Ինչ է անում այս ֆայլը. պահում է դռան խոսքերը և նկարում դրանք. կանչում է door.ts-ը։
