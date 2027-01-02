// Եկեղեցու 3D մոդելի նկարը՝ կայքի նույն դիտիչով, թափանցիկ ֆոնին (stage.html)։
import { chromium } from "playwright";
import { createServer } from "vite";

const SITE = "http://127.0.0.1:4190/scripts/church3d/cards/stage.html";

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
  // Մի քիչ լայն, որ շողն ու ստվերը տեղավորվեն
  x0 = Math.max(0, x0 - 60); y0 = Math.max(0, y0 - 8); x1 = Math.min(canvas.width - 1, x1 + 60); y1 = Math.min(canvas.height - 1, y1 + 60);
  const out = Object.assign(document.createElement("canvas"), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  const cut = out.getContext("2d"); cut.drawImage(canvas, -x0, -y0);
  // Կտրված եզրերին շողն ու ստվերը մարում են, որ քարտի վրա ուղիղ գիծ չերևա
  cut.globalCompositeOperation = "destination-in";
  for (const [toX, toY, size] of [[1, 0, out.width], [0, 1, out.height]]) {
    const fade = cut.createLinearGradient(0, 0, toX * size, toY * size), edge = 58 / size;
    fade.addColorStop(0, toX ? "transparent" : "#000"); fade.addColorStop(edge, "#000"); fade.addColorStop(1 - edge, "#000"); fade.addColorStop(1, "transparent");
    cut.fillStyle = fade; cut.fillRect(0, 0, out.width, out.height);
  }
  return out.toDataURL("image/png");
}, `data:image/png;base64,${png.toString("base64")}`);

/** Բացում է տեղական սերվերը և դիտարկիչը։ `shoot`-ը տալիս է մոդելի նկարը (data URL) և բաց էջը, որի վրա կարելի է քարտը նկարել։ */
export async function openStage() {
  const server = await createServer({ configFile: false, root: process.cwd(), publicDir: "public", server: { port: 4190, strictPort: true, host: "127.0.0.1" } });
  await server.listen();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const open = async (search) => {
    const page = await browser.newPage({ viewport: { width: 1500, height: 1200 }, deviceScaleFactor: 1 });
    await page.goto(`${SITE}${search}`);
    await page.waitForFunction("window.ready", null, { timeout: 60_000 });
    return page;
  };
  return {
    browser, open,
    async shoot(id, time) {
      const page = await open(`?id=${id}&t=${time}`);
      await page.waitForTimeout(700);
      return { page, shot: await trim(page, await page.screenshot({ omitBackground: true })) };
    },
    async close() { await browser.close(); await server.close(); },
  };
}

// Ինչ է անում այս ֆայլը. լուսանկարում է 3D եկեղեցին հղման քարտերի համար. կանչում են cards.mjs-ը և scripts/place-cards/cards.ts-ը։
