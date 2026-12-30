// Դռների արձանագրությունները եկեղեցիների մոդելների վրա՝ իսկական տառերով, որ մոտիկից կարդացվեն։
import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";

/** `x`, `y`՝ տախտակի մեջտեղը (մետր, դիմացից նայողի աջ և վեր), `z`՝ որքան է առաջ, `arch`՝ վերևը կամարաձև է։ */
type Plate = { text: string; x: number; y: number; z: number; wide: number; tall: number; arch?: true };

/** Երանիները բառացի՝ Մատթ. 5.3–12, գրաբար, Զոհրապյան Աստվածաշունչ (աղբյուրը՝ docs/content/church-types-2026-12-26.md)։ */
export const BEATITUDES = [
  "Երանի՛ աղքատաց հոգւով, զի նոցա է արքայութիւն երկնից։",
  "Երանի՛ սգաւորաց, զի նոքա մխիթարեսցին։",
  "Երանի՛ հեզոց, զի նոքա ժառանգեսցեն զերկիր։",
  "Երանի՛ որ քաղցեալ եւ ծարաւի իցեն արդարութեան, զի նոքա յագեսցին։",
  "Երանի՛ ողորմածաց, զի նոքա ողորմութիւն գտցեն։",
  "Երանի այնոցիկ՝ որ սուրբ են սրտիւք, զի նոքա զԱստուած տեսցեն։",
  "Երանի խաղաղարարաց, զի նոքա որդի՛ք Աստուծոյ կոչեսցին։",
  "Երանի որ հալածեալ իցեն վասն արդարութեան, զի նոցա՛ է արքայութիւն երկնից։",
  "Երանի՛ է ձեզ՝ յորժամ նախատիցեն զձեզ եւ հալածեսցեն, եւ ասիցեն զամենայն բա՛ն չա՛ր զձէնջ սուտ՝ վասն իմ.",
  "ցնծացէ՛ք եւ ուրա՛խ լերուք, զի վարձք ձեր բազո՛ւմ են յերկինս. զի ա՛յսպէս հալածեցին զմարգարէսն որ յառաջ քան զձեզ էին։",
] as const;

/** «Հայր մեր»-ը բառացի՝ կայքի «Աղոթքներ» բաժնից (/pray/69)։ */
export const LORDS_PRAYER = "Հա՛յր մեր, որ յերկինս ես, սուրբ եղիցի անուն Քո. եկեսցէ արքայութիւն Քո. եղիցին կամք Քո որպէս յերկինս եւ յերկրի։ Զհաց մեր հանապազորդ տո՛ւր մեզ այսօր. եւ թո՛ղ մեզ զպարտիս մեր, որպէս եւ մեք թողումք մերոց պարտապանաց։ Եւ մի՛ տանիր զմեզ ի փորձութիւն, այլ փրկեա՛ զմեզ ի չարէն. զի Քո է արքայութիւն եւ զօրութիւն եւ փառք յաւիտեանս. ամէն։";

/** Չափերը՝ scripts/church3d/narekatsi_portal.py-ի `door`-ից։ */
const PLATES: Record<string, Plate[]> = {
  narekatsi: [
    ...BEATITUDES.map((text, i) => ({ text, x: i < 5 ? -0.683 : 0.683, y: 0.9 + 0.535 * (4 - (i % 5)), z: 11.592, wide: 0.306, tall: 0.414 })),
    { text: LORDS_PRAYER, x: 0, y: 1.973, z: 11.582, wide: 0.73, tall: 2.165, arch: true },
  ],
};

const FONT = '"Noto Serif Armenian"';
/** Մեկ մետրի վրա քանի կետ է նկարվում. փոքր տախտակին՝ ավելի խիտ։ */
const dense = (plate: Plate) => plate.arch ? 700 : 1500;

/** Տողերի է բաժանում. `room(i)`՝ i-րդ տողի լայնությունը։ */
function lines(ctx: CanvasRenderingContext2D, text: string, room: (line: number) => number) {
  const out = [""];
  for (const word of text.split(" ")) {
    const longer = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (ctx.measureText(longer).width <= room(out.length - 1)) out[out.length - 1] = longer;
    else if (out.at(-1)) out.push(word); else return null; // բառը չի տեղավորվում
    if (ctx.measureText(out.at(-1)!).width > room(out.length - 1)) return null;
  }
  return out;
}

function drawPlate(plate: Plate) {
  const canvas = document.createElement("canvas"), k = dense(plate);
  const wide = canvas.width = Math.round(plate.wide * k), tall = canvas.height = Math.round(plate.tall * k);
  const ctx = canvas.getContext("2d")!;
  if (plate.arch) {
    ctx.beginPath();
    ctx.arc(wide / 2, wide / 2, wide / 2, Math.PI, 0);
    ctx.lineTo(wide, tall);
    ctx.lineTo(0, tall);
    ctx.clip();
  }
  ctx.fillStyle = "#b18a62";
  ctx.fillRect(0, 0, wide, tall);
  // Փայտի երակները
  let seed = 11 + plate.text.length;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < wide / 5; i++) {
    ctx.fillStyle = next() > 0.5 ? "rgb(90 50 20 / 9%)" : "rgb(255 225 180 / 8%)";
    ctx.fillRect(next() * wide, 0, 1 + next() * 4, tall);
  }
  // Ամենամեծ տառը, որով ամբողջ խոսքը տեղավորվում է
  const pad = wide * 0.045, step = 1.42;
  let size = wide * 0.16, found: string[] | null = null, top = 0;
  for (; size > 8; size *= 0.97) {
    ctx.font = `600 ${size}px ${FONT}`;
    top = plate.arch ? wide * 0.16 : pad;
    const room = (line: number) => {
      const up = wide / 2 - (top + line * size * step); // տողի գագաթից մինչև կամարի սկիզբը
      return (plate.arch && up > 0 ? 2 * Math.sqrt(Math.max(0, (wide / 2) ** 2 - up ** 2)) : wide) - pad * 2;
    };
    found = lines(ctx, plate.text, room);
    if (found && top + found.length * size * step <= tall - pad) break;
  }
  const rows = found ?? [plate.text], free = tall - pad - top - rows.length * size * step;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  rows.forEach((row, i) => {
    const y = top + (plate.arch ? 0 : free / 2) + (i + 0.5) * size * step;
    // Փորագրված տառ՝ ներքևի եզրին լույս, խորքում մուգ
    ctx.fillStyle = "rgb(255 232 196 / 75%)";
    ctx.fillText(row, wide / 2 + size * 0.03, y + size * 0.05);
    ctx.fillStyle = "#2c1508";
    ctx.fillText(row, wide / 2, y);
  });
  return canvas;
}

/** Մոդելի արձանագրությունները մեկ խմբով, կամ null՝ եթե չունի։ `sharp`՝ հյուսվածքի սրությունը, `dress`՝ գիշերային լույսը։ */
export async function inscribe(id: string, sharp: number, dress: (material: MeshStandardMaterial) => void) {
  const plates = PLATES[id];
  if (!plates) return null;
  await document.fonts.load(`600 40px ${FONT}`, LORDS_PRAYER).catch(() => undefined); // տառատեսակը չեկավ՝ կգրվի համակարգայինով
  const group = new Group();
  for (const plate of plates) {
    const map = new CanvasTexture(drawPlate(plate));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = sharp;
    const material = new MeshStandardMaterial({ map, roughness: 0.9, alphaTest: plate.arch ? 0.5 : 0 });
    dress(material);
    const mesh = new Mesh(new PlaneGeometry(plate.wide, plate.tall), material);
    mesh.position.set(plate.x, plate.y, plate.z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

// Ինչ է անում այս ֆայլը. գրում է եկեղեցու դռան խոսքերը մոդելի վրա. կանչում է types-models.ts-ը։
