// Եկեղեցիների կիսվելու քարտերը (հղման նախադիտումը). public/og/churches/<id>-day.jpg և -night.jpg, 1200×630։
// Նույն դասավորությունն է, ինչ սպասքի քարտերինը (scripts/vessels3d/cards.mjs). ցերեկինը՝ բաց, գիշերինը՝ մուգ, լամպերով։
// Մոդելը, անունը կամ լույսը փոխելուց հետո նորից աշխատեցնել և app/church3d/share.ts-ում մեծացնել VERSION-ը.
//   node scripts/church3d/cards/cards.mjs [id …]
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";

const only = process.argv.slice(2), OUT = "public/og/churches", SITE = "http://127.0.0.1:4190/scripts/church3d/cards/stage.html";
mkdirSync(OUT, { recursive: true });

const LOOK = {
  day: {
    back: "radial-gradient(560px 460px at 73% 52%, #fffdf6 0%, rgb(255 250 236 / 70%) 45%, transparent 100%), linear-gradient(120deg, #f8efdc, #f1e2c4 60%, #e6d2a8)",
    frame: "rgb(166 118 44 / 55%)", small: "#96691f", title: "#33200f", note: "#6d4c1c", site: "rgb(80 54 20 / 80%)", line: "#b07d2e", shade: "drop-shadow(0 14px 16px rgb(90 60 20 / 22%))",
  },
  night: {
    back: "radial-gradient(560px 460px at 73% 52%, #4a3157 0%, rgb(62 40 74 / 60%) 42%, transparent 100%), linear-gradient(120deg, #150d1b, #251730 60%, #170e1f)",
    frame: "rgb(217 181 111 / 50%)", small: "#d9b56f", title: "#fff6e2", note: "#e8d5ae", site: "rgb(243 230 204 / 75%)", line: "#d9b56f", shade: "none",
  },
};

/** Անվան չափը՝ ըստ ամենաերկար բառի և ամբողջ երկարության, որ եկեղեցուն չկպնի։ */
const size = (name) => Math.max(...name.split(" ").map((word) => word.length)) > 10 ? 54 : name.length > 18 ? 52 : name.length > 14 ? 58 : 68;

const card = ({ name, where, shot }, look) => `<style>
  .card { position: relative; box-sizing: border-box; width: 1200px; height: 630px; font-family: "Noto Serif Armenian", serif; background: ${look.back}; }
  .frame { position: absolute; inset: 30px; border: 2px solid ${look.frame}; border-radius: 26px; }
  .text { position: absolute; left: 80px; top: 0; bottom: 0; width: 470px; display: flex; flex-direction: column; justify-content: center; }
  .text i { font: 400 25px/1.3 "Noto Serif Armenian", serif; color: ${look.small}; }
  .text b { margin-top: 16px; font-weight: 600; line-height: 1.2; color: ${look.title}; font-size: ${size(name)}px; }
  .text span { margin-top: 14px; font-size: 30px; color: ${look.note}; }
  .text u { width: 200px; height: 2px; margin-top: 28px; background: linear-gradient(90deg, ${look.line}, transparent); }
  .site { position: absolute; left: 80px; bottom: 62px; font-size: 24px; color: ${look.site}; }
  .shot { max-width: 600px; max-height: 540px;
    mask: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent), linear-gradient(#000 93%, transparent); mask-composite: intersect; }
  .side { position: absolute; right: 44px; top: 48px; width: 600px; height: 540px; display: grid; place-items: center; filter: ${look.shade}; }
</style><div class="card"><div class="frame"></div>
  <div class="text"><i>Եկեղեցու կառուցվածքը</i><b>${name}</b>${where ? `<span>${where}</span>` : ""}<u></u></div>
  <div class="site">Apostolic.am</div><div class="side"><img class="shot" src="${shot}" alt=""></div></div>`;

/** Կտրել դատարկ եզրերը, որ եկեղեցին քարտում մեծ լինի։ */
const trim = (page, png) => page.evaluate(async (source) => {
  const image = new Image(); image.src = source; await image.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
  const context = canvas.getContext("2d", { willReadFrequently: true }); context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let [x0, y0, x1, y1] = [canvas.width, canvas.height, 0, 0];
  for (let y = 0; y < canvas.height; y += 1) for (let x = 0; x < canvas.width; x += 1) if (data[(y * canvas.width + x) * 4 + 3] > 200) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  // Մի քիչ լայն. շողն ու ստվերը եզրերին մեղմ մարում են (.shot-ի mask)
  x0 = Math.max(0, x0 - 60); y0 = Math.max(0, y0 - 8); x1 = Math.min(canvas.width - 1, x1 + 60); y1 = Math.min(canvas.height - 1, y1 + 60);
  const out = Object.assign(document.createElement("canvas"), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  out.getContext("2d").drawImage(canvas, -x0, -y0);
  return out.toDataURL("image/png");
}, `data:image/png;base64,${png.toString("base64")}`);

const server = await createServer({ configFile: false, root: process.cwd(), publicDir: "public", server: { port: 4190, host: "127.0.0.1" } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const open = async (search) => {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1200 }, deviceScaleFactor: 1 });
  await page.goto(`${SITE}${search}`);
  await page.waitForFunction("window.ready", null, { timeout: 60_000 });
  return page;
};

async function draw({ id, name, where }, time) {
  const page = await open(`?id=${id}&t=${time}`);
  await page.waitForTimeout(700);
  const shot = await trim(page, await page.screenshot({ omitBackground: true }));
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.evaluate(async (html) => {
    document.body.innerHTML = html;
    await Promise.all([document.fonts.load('600 60px "Noto Serif Armenian"', "Սուրբ"), document.fonts.load('400 30px "Noto Serif Armenian"', "Սուրբ"), document.querySelector(".shot").decode()]);
  }, card({ name, where, shot }, LOOK[time]));
  await page.screenshot({ path: `${OUT}/${id}-${time}.jpg`, type: "jpeg", quality: 86 });
  await page.close();
  console.log(id, time);
}

const list = await open("");
const churches = (await list.evaluate("window.churches")).filter((item) => !only.length || only.includes(item.id));
await list.close();
const queue = churches.flatMap((item) => [[item, "day"], [item, "night"]]);
// Երեքական միասին, որ համակարգիչը չծանրաբեռնվի
await Promise.all([1, 2, 3].map(async () => { for (let next = queue.shift(); next; next = queue.shift()) await draw(...next); }));
await browser.close();
await server.close();

// Ինչ է անում այս ֆայլը. նկարում է եկեղեցիների հղման քարտերը (app/church3d/share.ts-ը դրանք դնում է էջի og:image-ում)։
