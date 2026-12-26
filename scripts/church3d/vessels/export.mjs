// Սպասքի ամբողջական մոդելները → work/<id>.glb (հետո՝ slim.mjs)։ Տես README.md-ը։
//   node scripts/church3d/vessels/export.mjs <work> [id …]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const [work, ...ids] = process.argv.slice(2);
mkdirSync(work, { recursive: true });
const server = await createServer({ configFile: false, root: process.cwd(), publicDir: "public", server: { port: 4189, host: "127.0.0.1" } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const id of ids.length ? ids : ["skih2", "kshots", "ashtanak", "burvar", "grakal", "aghavni"]) {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4189/scripts/church3d/vessels/export.html");
  await page.waitForFunction("window.make");
  writeFileSync(join(work, `${id}.glb`), Buffer.from(await page.evaluate((name) => window.make(name), id), "base64"));
  await page.close();
  console.log(id);
}
await browser.close();
await server.close();

// Ինչ է անում այս ֆայլը. սպասքի 3D-ն հանում է ֆայլերի մեջ, որ slim.mjs-ը թեթևացնի եկեղեցու ներսի համար։
