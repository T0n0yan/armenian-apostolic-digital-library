// Արհեստանոցի մեկնարկը՝ node tools/workshop/start.mjs (կամ «Բացել արհեստանոցը» ֆայլը Documents-ում)։
import { execFile } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { chmod, cp, mkdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { DATA, HOME } from "./server/paths.mjs";
import { DIST, site } from "./server/site.mjs";

const PORT = Number(process.env.WORKSHOP_PORT || process.env.PORT || 5290), URL_ = `http://localhost:${PORT}`;
const newest = (dir) => Math.max(...readdirSync(dir, { recursive: true }).map((name) => statSync(join(dir, name)).mtimeMs));

// Documents-ի պատճենում կոդ չկա, էջն արդեն հավաքված է։ Կոդի թղթապանակում այն հավաքվում է միայն, երբ փոխվել է
const source = existsSync(join(HOME, "web")), page = join(DIST, "index.html");
if (source && (!existsSync(page) || statSync(page).mtimeMs < Math.max(newest(join(HOME, "web")), ...["workshop", "church3d"].map((name) => newest(join(HOME, "..", "..", "app", name)))))) {
  console.log("Պատրաստում եմ էջը…");
  const { build } = await import("vite");
  await build({ configFile: join(HOME, "vite.config.ts"), logLevel: "warn" });
}

/** Ծրագրի պատճենը Documents-ում, որ կոդի թղթապանակը ջնջելիս էլ աշխատի, և ֆայլ, որի վրա երկու անգամ սեղմելով այն բացվում է։ */
async function install() {
  const own = join(DATA, "Ծրագիր"), file = join(DATA, "Բացել արհեստանոցը.command");
  await mkdir(own, { recursive: true });
  for (const name of ["server", "native", "dist", "start.mjs"]) {
    await rm(join(own, name), { recursive: true, force: true });
    await cp(join(HOME, name), join(own, name), { recursive: true, preserveTimestamps: true });
  }
  await writeFile(file, `#!/bin/zsh -l\n# Երկու անգամ սեղմիր՝ արհեստանոցը կբացվի բրաուզերում։ Փակելու համար փակիր այս պատուհանը։\nexec "$(command -v node || echo "${process.execPath}")" "\${0:A:h}/Ծրագիր/start.mjs" --open\n`);
  await chmod(file, 0o755);
}
if (source && !process.env.WORKSHOP_DATA) await install();

const open = () => { if (process.argv.includes("--open")) execFile("/usr/bin/open", [URL_]); };
const server = createServer((req, res) => {
  // Միայն այս Mac-ի իր հասցեն. ուրիշ կայքը իր անունով այստեղ չի հասնի
  if (![`localhost:${PORT}`, `127.0.0.1:${PORT}`].includes(req.headers.host)) { res.writeHead(403); return res.end(); }
  return void site(req, res, true);
});
server.requestTimeout = 0; // երկար վիդեոն կարող է դանդաղ գալ
server.on("error", (error) => {
  if (error.code !== "EADDRINUSE") throw error;
  console.log(`Արհեստանոցն արդեն բաց է՝ ${URL_}`);
  open();
  process.exit(0);
});
server.listen(PORT, "127.0.0.1", () => { console.log(`Արհեստանոցը բաց է՝ ${URL_}`); open(); });

// Ինչ է անում այս ֆայլը. հավաքում է էջը, դնում ծրագրի պատճենը Documents-ում և բացում արհեստանոցը այս Mac-ում։
