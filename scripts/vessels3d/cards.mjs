// Սպասքի կիսվելու քարտերը (հղման նախադիտումը). public/og/vessels/<id>.jpg, 1200×630.
// Առարկան՝ հենց կայքի 3D դիտիչից, ձախում՝ անունը։ Մոդելը փոխելուց հետո նորից աշխատեցնել.
//   node scripts/vessels3d/cards.mjs http://localhost:5189 [id …]
// THUMB=1՝ նաև ցանկի փոքր նկարը (public/vessels/thumbs/<id>.webp)։
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [site = "http://localhost:5173", ...only] = process.argv.slice(2);
const OUT = "public/og/vessels";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu"] });

/** Կայքի դիտիչը՝ մենակ, թափանցիկ ֆոնով, մեծ չափով։ */
const ALONE = `*::before, *::after { content: none !important; } html, body { background: none !important; } body * { visibility: hidden !important; background: none !important; }
  .vessel-stage { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; max-height: none !important; z-index: 9999; border: 0 !important; box-shadow: none !important; }
  .vessel-stage .vessel-canvas { visibility: visible !important; }`;

const card = ({ title, note, shot }) => `<style>
  html, body { margin: 0; overflow: hidden; background: #170e1c !important; }
  body::before, body::after { content: none !important; }
  .card { position: relative; box-sizing: border-box; width: 1200px; height: 630px; color: #f3e6cc; font-family: "Noto Serif Armenian", serif;
    background: radial-gradient(520px 480px at 76% 46%, #5a3c64 0%, rgb(74 49 82 / 60%) 40%, transparent 100%), linear-gradient(120deg, #1a1020, #2b1b33 60%, #1d1224); }
  .frame { position: absolute; inset: 30px; border: 2px solid rgb(217 181 111 / 50%); border-radius: 26px; }
  .text { position: absolute; left: 86px; top: 0; bottom: 0; width: 520px; display: flex; flex-direction: column; justify-content: center; }
  .text i { font: 400 25px/1.3 "Noto Serif Armenian", serif; color: #d9b56f; }
  .text b { margin-top: 16px; font-weight: 600; line-height: 1.2; color: #fff6e2; font-size: ${title.length > 24 ? 50 : title.length > 14 ? 58 : 70}px; }
  .text span { margin-top: 14px; font-size: 30px; color: #e8d5ae; }
  .text u { width: 200px; height: 2px; margin-top: 28px; background: linear-gradient(90deg, #d9b56f, transparent); }
  .site { position: absolute; left: 86px; bottom: 62px; font-size: 24px; color: rgb(243 230 204 / 75%); }
  .shot { position: absolute; right: 78px; top: 58px; width: 480px; height: 514px; object-fit: contain; object-position: center; filter: drop-shadow(0 18px 26px rgb(0 0 0 / 45%)); }
</style><div class="card"><div class="frame"></div>
  <div class="text"><i>Սրբություններ և սպասք</i><b>${title}</b>${note ? `<span>${note}</span>` : ""}<u></u></div>
  <div class="site">Apostolic.am</div><img class="shot" src="${shot}" alt=""></div>`;

/** Թափանցիկ եզրերը կտրել, որ առարկան քարտում մեծ լինի։ */
const trim = async (page, png) => page.evaluate(async (source) => {
  const image = new Image(); image.src = source; await image.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
  const context = canvas.getContext("2d"); context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height), { data } = pixels;
  // հազիվ երևացող ֆոնը՝ լրիվ թափանցիկ, որ քարտում ուղղանկյուն չմնա
  for (let i = 3; i < data.length; i += 4) if (data[i] < 14) data[i] = 0;
  context.putImageData(pixels, 0, 0);
  let [x0, y0, x1, y1] = [canvas.width, canvas.height, 0, 0];
  for (let y = 0; y < canvas.height; y += 1) for (let x = 0; x < canvas.width; x += 1) if (data[(y * canvas.width + x) * 4 + 3] > 90) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const out = Object.assign(document.createElement("canvas"), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  out.getContext("2d").drawImage(canvas, -x0, -y0);
  return out.toDataURL("image/png");
}, `data:image/png;base64,${png.toString("base64")}`);

async function draw(id) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
  await page.goto(`${site}/church/symbols?item=${id}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".vessel-loading", { state: "detached", timeout: 60_000 });
  await page.getByLabel("Կանգնեցնել պտույտը").click();
  await page.evaluate(() => document.fonts.ready);
  const [title, note] = await page.evaluate(() => [".vessel-name b", ".vessel-name span"].map((name) => document.querySelector(name)?.textContent ?? ""));
  const style = await page.addStyleTag({ content: ALONE });
  await page.waitForTimeout(900);
  const shot = await trim(page, await page.screenshot({ omitBackground: true }));
  if (process.env.THUMB) {
    const small = await page.evaluate(async (source) => {
      const image = new Image(); image.src = source; await image.decode();
      const k = 180 / Math.max(image.width, image.height), canvas = Object.assign(document.createElement("canvas"), { width: Math.round(image.width * k), height: Math.round(image.height * k) });
      const context = canvas.getContext("2d"); context.imageSmoothingQuality = "high"; context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.9);
    }, shot);
    writeFileSync(`public/vessels/thumbs/${id}.webp`, Buffer.from(small.split(",")[1], "base64"));
  }
  await style.evaluate((node) => node.remove());
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.evaluate((html) => { document.body.innerHTML = html; }, card({ title, note, shot }));
  await page.evaluate(async () => { await document.fonts.load('600 60px "Noto Serif Armenian"', "Սպասք"); await document.querySelector(".shot").decode(); scrollTo(0, 0); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${id}.jpg`, type: "jpeg", quality: 88 });
  await page.close();
  console.log(id, title, note);
}

const ids = only.length ? only : ["burvar", "geghard", "khach", "skih2", "masnatup2", "masnatup3", "aghavni", "maghzma", "kshots", "chachanch", "ashtanak", "khnkaman", "tapanak", "sapor", "nshkhar", "nshkhar-khachelutyun", "grakal",
  "khachvar-khachelutyun", "khachvar-astvatsatsin", "khachvar-narekatsi"];
// Երեքական միասին, որ համակարգիչը չծանրաբեռնվի
const queue = [...ids];
await Promise.all([1, 2, 3].map(async () => { for (let id = queue.shift(); id; id = queue.shift()) await draw(id); }));
await browser.close();

// Ինչ է անում այս ֆայլը. նկարում է 3D սպասքի հղման քարտերը (app/vessels3d/share.ts-ը դրանք դնում է էջի og:image-ում)։
