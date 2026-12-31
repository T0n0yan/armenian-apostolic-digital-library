// Հեռախոսի կապը նույն Wi-Fi-ով։ Մինչև «Հեռախոսով» կոճակը սեղմելը դրսից ոչինչ բաց չէ։
// Հղման մեջ գաղտնի բանալի կա. առանց դրա նույն Wi-Fi-ի ուրիշ մարդը չի մտնի։
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { DATA, native, run } from "./paths.mjs";
import { site } from "./site.mjs";

const PORT = Number(process.env.WORKSHOP_PHONE_PORT || 5291);
let server = null, key = "";

// Mac-ի իրական ցանցը en0, en1… է. bridge-ը վիրտուալ մեքենաներինն է, հեռախոսն այնտեղ չի հասնի
const address = () => Object.entries(networkInterfaces()).flatMap(([name, list]) => (list ?? []).map((item) => ({ name, ...item })))
  .filter((item) => /^en\d/u.test(item.name) && item.family === "IPv4" && !item.internal && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./u.test(item.address)).sort((a, b) => a.name.localeCompare(b.name))[0]?.address;
const same = (given) => { const a = Buffer.from(String(given ?? "")), b = Buffer.from(key); return a.length === b.length && timingSafeEqual(a, b); };

/** Բանալին պահվում է, որ հեռախոսում էջանիշը հաջորդ օրն էլ աշխատի։ */
async function secret() {
  const file = join(DATA, ".phone-key");
  if (existsSync(file)) return (await readFile(file, "utf8")).trim();
  const fresh = randomBytes(18).toString("base64url");
  await mkdir(DATA, { recursive: true });
  await writeFile(file, fresh, { mode: 0o600 });
  return fresh;
}

export const phoneState = () => ({ open: Boolean(server) });

export async function openPhone() {
  const ip = address();
  if (!ip) return { error: "Mac-ը Wi-Fi-ի մեջ չէ։ Միացրու Wi-Fi-ն և նորից սեղմիր։" };
  key ||= await secret();
  server ??= await new Promise((resolve, reject) => {
    const next = createServer((req, res) => {
      const url = new URL(req.url, "http://workshop");
      if (url.pathname === "/" && same(url.searchParams.get("k"))) {
        // Բանալին հասցեից հանվում է և մնում cookie-ում
        res.writeHead(302, { location: "/", "set-cookie": `workshop=${key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000`, "referrer-policy": "no-referrer" });
        return res.end();
      }
      if (!same(/(?:^|; )workshop=([^;]+)/u.exec(req.headers.cookie ?? "")?.[1])) { res.writeHead(403, { "content-type": "text/html; charset=utf-8" }); return res.end("<meta name=viewport content='width=device-width'><p style='font:20px sans-serif;padding:24px'>Բացիր արհեստանոցը Mac-ում, սեղմիր «Հեռախոսով» և նկարիր QR կոդը։</p>"); }
      return void site(req, res, false);
    });
    next.requestTimeout = 0; // հեռախոսից երկար վիդեոն դանդաղ է գալիս
    next.once("error", reject);
    next.listen(PORT, "0.0.0.0", () => resolve(next));
  });
  const link = `http://${ip}:${PORT}/?k=${key}`;
  const { stdout } = await run(await native("qr"), [link], { encoding: "buffer" });
  return { link: `http://${ip}:${PORT}`, qr: `data:image/png;base64,${stdout.toString("base64")}` };
}

// Ինչ է անում այս ֆայլը. միացնում է հեռախոսը QR կոդով. կանչում է api.mjs-ը։
