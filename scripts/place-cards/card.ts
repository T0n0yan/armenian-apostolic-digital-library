// Սրբավայրի հղման քարտի HTML-ը (1200×630). ձախից՝ քարտեզը, աջից՝ եկեղեցու 3D մոդելը կամ լուսանկարը ամբողջ քարտով։
import { mapSvg, type Spot } from "./map";

export type CardPlace = Spot & { name: string; region: string };
/** `box`՝ լուսանկարի տեղը և չափը քարտի վրա. չկա՝ նկարը 3D մոդել է թափանցիկ ֆոնին։ */
export type Picture = { src: string; box?: { left: number; top: number; width: number; height: number } };

const layer = (css: string, inner = "") => `<div style="position:absolute;${css}">${inner}</div>`;

/** 3D մոդելը՝ մեղմ լույսով և ստվերով տակից։ */
const model = (src: string, night: boolean) => [
  layer(`left:550px;top:-38px;width:680px;height:560px;background:radial-gradient(closest-side,${night ? "rgb(255 196 110/30%),rgb(150 96 150/20%) 48%" : "rgb(255 253 244/96%),rgb(255 246 220/70%) 50%"},transparent)`),
  layer(`left:660px;top:360px;width:470px;height:84px;background:radial-gradient(closest-side,${night ? "rgb(255 170 80/26%)" : "rgb(92 56 18/34%)"},transparent)`),
  `<img src="${src}" alt="" style="position:absolute;left:628px;top:20px;width:524px;height:424px;object-fit:contain">`,
].join("");

/** Լուսանկարը ամբողջ քարտով. ձախում նույն նկարի մշուշոտ շարունակությունն է, որ քարտեզն ու անունը հստակ երևան։ */
function photo({ src, box }: Required<Picture>, night: boolean) {
  const image = (left: number, top: number, css = "") => `<img src="${src}" alt="" style="position:absolute;left:${left}px;top:${top}px;width:${box.width}px;height:${box.height}px;${css}">`;
  const tone = night ? "24 12 38" : "44 24 10";
  return [
    layer("inset:-60px;filter:blur(26px)", image(62 + box.left - box.width, 60 + box.top, "transform:scaleX(-1)") + image(60 + box.left, 60 + box.top)),
    image(box.left, box.top, "mask:linear-gradient(90deg,transparent,rgb(0 0 0/50%) 9%,#000 20%)"),
    night ? layer("inset:0;background:#6a4c9a;mix-blend-mode:multiply;opacity:.62") : "",
    layer(`inset:0;background:linear-gradient(90deg,rgb(${tone}/${night ? 86 : 74}%) 0,rgb(${tone}/${night ? 72 : 60}%) 34%,rgb(${tone}/18%) 56%,rgb(${tone}/0%) 70%),linear-gradient(0deg,rgb(${tone}/92%) 0,rgb(${tone}/80%) 20%,rgb(${tone}/30%) 38%,rgb(${tone}/0%) 52%)`),
  ].join("");
}

/** Անվան չափը՝ ըստ երկարության. երկարը բաժանվում է երկու տողի։ */
const nameSize = (name: string) => name.length > 44 ? 29 : name.length > 24 ? 38 : Math.min(64, Math.floor(575 / (name.length * 0.7)));
const escape = (text: string) => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;");

export function cardHtml(place: CardPlace, all: readonly Spot[], picture: Picture, night: boolean, grain: string) {
  const { box } = picture, light = night || box;
  const ink = light ? { title: "#fff8e8", note: "#f3dfb4", site: "#ead6ad" } : { title: "#2e1c0d", note: "#6d4c1c", site: "#7a5a2a" };
  const back = night ? "radial-gradient(760px 560px at 74% 36%,#432a55,transparent),linear-gradient(115deg,#170d20,#241530)" : "radial-gradient(760px 560px at 74% 36%,#fffcf2,transparent),linear-gradient(115deg,#f8edd5,#ecd9b3)";
  // Հասցեից՝ միայն մարզն ու բնակավայրը, որ մեկ տողում տեղավորվի
  const where = place.region.split(", ").slice(0, 2).join(", ");
  return `<div style="position:relative;overflow:hidden;width:1200px;height:630px;font-family:'Noto Serif Armenian',serif;background:${back}">
    ${layer(`inset:0;background:url(${grain});opacity:${night ? 0.1 : 0.35};mix-blend-mode:${night ? "screen" : "multiply"}`)}
    ${box ? photo({ src: picture.src, box }, night) : ""}${mapSvg(place, all, night)}${box ? "" : model(picture.src, night)}
    <div style="position:absolute;left:600px;width:580px;top:${place.name.length > 24 ? 462 : 458}px;text-align:center;${box ? "text-shadow:0 2px 10px rgb(0 0 0/45%)" : ""}">
      <b style="display:block;font-weight:600;font-size:${nameSize(place.name)}px;line-height:1.18;color:${ink.title}">${escape(place.name)}</b>
      <span style="display:block;margin-top:7px;font-size:${where.length > 34 ? 24 : 30}px;line-height:1.35;color:${ink.note}">${escape(where)}</span></div>
    <span style="position:absolute;left:60px;bottom:40px;font-size:24px;color:${ink.site}">Apostolic.am</span></div>`;
}

// Ինչ է անում այս ֆայլը. կազմում է մեկ քարտի HTML-ը. կանչում է cards.ts-ը, որը այն դարձնում է JPEG։
