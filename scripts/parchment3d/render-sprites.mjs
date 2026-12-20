// Մագաղաթի նկարների գեներատոր. 3D մոդելից (sprites-page.ts) նկարում է մասերը և գրում
// public/parchment/{h,v}-*.webp և app/data/parchment-sprites.ts (դիրքերը)։ Աշխատեցնել՝ node scripts/parchment3d/render-sprites.mjs
// Կայքը 3D չի բեռնում. այս նկարները շարժվում են միայն CSS-ով։
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

// Playwright-ը նախագծի կախվածություն չէ (տեղադրված է համակարգում), ուստի՝ require-ով
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// esbuild-ը՝ vite-ի միջոցով (pnpm-ը ուղիղ չի տալիս)
const { build } = createRequire(require.resolve("vite"))("esbuild");
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const bundle = await build({ entryPoints: [join(here, "sprites-page.ts")], bundle: true, write: false, format: "iife", target: "es2022" });
const js = bundle.outputFiles[0].text;
const server = createServer((req, res) => {
  const url = req.url ?? "/";
  if (url === "/") { res.setHeader("content-type", "text/html"); res.end('<!doctype html><script src="/bundle.js"></script>'); return; }
  if (url === "/bundle.js") { res.setHeader("content-type", "text/javascript"); res.end(js); return; }
  if (url.startsWith("/assets/")) { res.end(readFileSync(join(here, url))); return; }
  res.statusCode = 404; res.end();
}).listen(0);
const port = server.address().port;

// Chromium-ը. CHROME_PATH կամ համակարգի պատրաստին (եթե կա), այլապես Playwright-ի սեփականը
const executablePath = process.env.CHROME_PATH ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const browser = await chromium.launch({ executablePath, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
page.on("pageerror", (error) => console.error(error));
await page.goto(`http://localhost:${port}/`);
const out = join(root, "public/parchment");
mkdirSync(out, { recursive: true });
const manifest = {};
for (const orientation of ["h", "v"]) {
  const result = await page.evaluate((o) => window.renderSprites(o), orientation);
  // ամեն ինչ՝ կադրի լայնության տոկոսով (CSS-ում՝ cqw), որ ցանկացած լայնությամբ նույնը լինի
  const unit = (px) => +((px / result.width) * 100).toFixed(3);
  const sprites = {};
  for (const sprite of result.sprites) {
    const file = `${orientation}-${sprite.name}.webp`;
    writeFileSync(join(out, file), Buffer.from(sprite.data.split(",")[1], "base64"));
    sprites[sprite.name] = { src: `/parchment/${file}`, x: unit(sprite.x), y: unit(sprite.y), w: unit(sprite.w), h: unit(sprite.h) };
  }
  const p = result.paper;
  manifest[orientation] = { height: unit(result.height), travel: unit(result.travel), paper: { x: unit(p.x), y: unit(p.y), w: unit(p.w), h: unit(p.h) }, sprites };
  console.log(orientation, result.width, "x", result.height, result.sprites.map((s) => `${s.name} ${Math.round(s.data.length * 0.75 / 1024)}KB`).join(", "));
}
await browser.close();
server.close();
writeFileSync(join(root, "app/data/parchment-sprites.ts"), `// Գեներացված է scripts/parchment3d/render-sprites.mjs-ով. ձեռքով չփոխել։
// Մագաղաթի նկարների դիրքերը՝ կադրի լայնության տոկոսով (cqw). h՝ համակարգիչ, v՝ հեռախոս։
export const PARCHMENT_SPRITES = ${JSON.stringify(manifest, null, 2)} as const;

// Ինչ է անում այս ֆայլը. մագաղաթի նկարների չափերն ու դիրքերը. կարդում է parchment-situations.tsx-ը։
`);

// Ինչ է անում այս ֆայլը. 3D մոդելից ստանում է մագաղաթի նկարները կայքի համար (միայն ձեռքով, մոդելը փոխելիս)։
